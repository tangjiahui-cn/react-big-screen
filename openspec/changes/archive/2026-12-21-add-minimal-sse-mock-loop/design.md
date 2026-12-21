# Design

## Context

当前 `server/agent` 是带 MySQL、对话四表和自检接口的 NestJS 应用；`apps/ai-assistant` 负责助手 UI，`apps/playground` 负责宿主组合。仓库尚无共享协议包，助手也没有消息展示、发送或 SSE 连接。本轮把助手与后端的通信也收进 `ai-assistant`，playground 只保留挂载和视图状态管理。

本次不引入 `conversation / turn / step / block` 的运行时状态，不接入真实模型、数据库写入或独立 SSE 服务。实现范围见 `proposal.md` 与 `specs/assistant-streaming/spec.md`。

## Goals / Non-Goals

**Goals:**

- 一个 Nest 应用内提供 task 与 SSE 两个边界清晰的模块。
- 用一个共享协议包约束浏览器与后端的事件。
- 以进程内发布、内存任务状态和单页面连接跑通真实流式展示。

**Non-Goals:**

- 不把 SSE 或 task 拆成独立进程，不支持多实例广播。
- 不增加任务队列、重试、断线续传、事件序列号或历史记录。
- 不创建 agent 包，不接入模型或工具执行。
- 不修改现有对话表、迁移和数据库访问规则。

## Decisions

### 1. 单个 `server/api` 应用承载 task 与 SSE

把 `server/agent` 整体更名为 `server/api`，包名改为 `@rbs-ai/api`，内部为 `TaskModule` 与 `SseModule`。SSE 只负责连接与广播，task 只负责任务生命周期与 MOCK 输出；task 通过进程内 `SseHub.publish(event)` 发布。

替代方案是拆成两个 Nest 服务或独立 `server/sse`。本轮没有独立扩缩容、多语言生产者或跨团队复用需求，拆进程会额外引入端口、服务发现、内部鉴权与传输协议，因此不采用。模块边界保留，将来需要拆进程时只替换发布实现。

### 2. 共享协议包只放事件类型

新增 `packages/agent-protocol`，包名 `@rbs-ai/agent-protocol`，仅导出：

```ts
export type AgentEvent = {
  type: "agent_text";
  payload: string;
};
```

当前没有运行时常量或校验逻辑，消费方只用 `import type`。因此包只提供 TypeScript 类型入口，不引入 Vite/ESM 构建产物；`server/api` 与 `apps/ai-assistant` 通过 workspace 依赖引用。以后出现运行时导出时再补构建产物。

协议只描述业务事件。浏览器 SSE 的帧装配、端点路径、channel 路由和 HTTP `ApiResponse` 不属于协议包。

### 3. task 模块使用内存中的单任务

- `TaskService` 维护一个运行中任务：`taskId`、`channel`、MOCK 定时器和当前输入。
- `start(input, channel)` 在已有任务时返回业务失败；否则记录该任务所属 channel，生成 `taskId`、启动 MOCK 循环并立即返回。
- MOCK 用定时器持续向任务所属 channel 发布文本片段，`stop(taskId)` 校验当前任务并清除定时器；停止不触发浏览器连接关闭。
- 任务状态不写入数据库，不做跨进程共享。服务重启后所有任务消失。

同一时间整个后端仍只允许一个运行中任务；channel 只决定这份输出的接收方，不提供任务并发或任务隔离。

任务状态与 SSE 连接分开：任务生命周期决定是否继续产生事件，连接生命周期由浏览器 SSE 订阅决定。

### 4. SSE 以进程内广播中心实现

`SseHub` 维护 `channel -> 该 channel 的订阅集合`，每个 channel 有独立的事件广播源（RxJS `Subject`）。`SseController` 用 Nest 的 `@Sse()` 暴露 `GET /sse/events?channel=<channel>`，请求按 query 中的 channel 订阅对应广播源，断开时取消订阅。task 调用 `publish(channel, event)` 后，只有该 channel 下的当前订阅者收到事件；同一 channel 下的多个连接都会收到。

`channel` 只做接收方路由：不进入 `AgentEvent`，不是连接 ID、任务 ID 或鉴权依据。本轮前端固定传 `channel=0`，因此所有页面仍共享同一份实时流；后端支持其他 channel 用于隔离，前端配置多个 channel 不在此次范围。

SSE 控制器只把事件包装成 SSE 的数据帧，不套 `ApiResponse`。不实现心跳、重放或 `Last-Event-ID`。

### 5. HTTP 接口统一使用 `ApiResponse<T>`

在 `server/api` 放置通用 `ApiResponse<T = any>`：包含 `success`、`errorMsg`、`data`，提供成功/失败工厂。`/task/start` 与 `/task/stop` 的业务结果都走 HTTP 200 和该结构；`success` 表示业务成功，失败时 `errorMsg` 非空、`data` 为 `null`。

这样前端只需判断 `success`，不需要同时解释不同的业务状态码。未捕获异常仍由 Nest 默认异常处理返回 5xx，HTTP 层错误不伪装成普通业务失败。

### 6. 前端连接与任务状态由 AI 助手 SDK 持有

SSE 连接、HTTP 请求、`taskId`、展示消息与当前回复文本放在 `apps/ai-assistant` 的 `useAgentStream` hook，由 `AiAssistant` 内部调用。助手 SDK 自己创建唯一 `EventSource`、调用 task 接口；`apps/playground` 只挂载 `<AiAssistant>` 并保存视图状态，不再传消息或发送/停止回调，也不再负责 SSE 连接。

助手 SDK 固定 `channel="0"`，并把这个值同时用于 `EventSource` 的 `/sse/events?channel=0` 与 `/task/start` 请求体。后续需要按页面隔离时，只需改变这个值的来源，后端协议和事件结构不需要改动。

助手用简单的展示列表保存用户文本和助手文本（例如 `{ role, text }`），不是对话数据模型；assistant 文本收到 `agent_text.payload` 就追加。发送期间禁用再次启动；停止按钮使用保存的 `taskId` 调用 `/task/stop`。SSE 连接随助手挂载建立、卸载关闭。

本地联调仍由宿主页面的 Vite dev proxy 转发 `/sse` 和 `/task` 到 `server/api`：`playground` 和 `ai-assistant` 的开发配置都提供该代理；代理属于开发服务器配置，不改变通信逻辑归助手 SDK 所有的事实。外部宿主接入时需要提供同样的同源代理或后续增加可配置的服务地址。

### 7. 更名范围

同步修改后端目录/包名、根 `dev` 脚本、锁文件、README 与架构文档中的路径和命名。`@rbs-ai/agent` 这个名字释放给未来的通用 agent 包，但本轮不创建该包。现有数据库代码、迁移与 `/test` 接口仅随目录迁移，不改行为。

`AGENTS.md` 的仓库结构必须同步，但按仓库规则，写入前单独取得用户确认。

## Risks / Trade-offs

- [本轮前端固定 `channel=0`，所有页面仍会收到同一份输出] → 这是本轮明确行为；后端已按 channel 路由，后续需要页面隔离时改为传不同 channel 即可。
- [channel 只做路由，不是鉴权] → 不把 channel 当作安全边界；接入登录体系后再校验连接与任务对 channel 的归属。
- [没有结束事件，前端无法得知自然结束] → MOCK 设计为启动后持续输出，直到显式停止；停止由前端自己发起。后续需要有限任务时补结束事件。
- [没有事件 ID 或重放，断线会丢文本，重连可能看到后续片段] → 本轮只验证在线流式展示，不承诺完整性；刷新或重连后的恢复留给后续。
- [助手 SDK 现在自带网络副作用] → 宿主页面必须能通过同源代理访问 `/sse`、`/task`；本轮只在 playground 和 ai-assistant 的开发配置中提供代理，真实部署地址后续再配置。
- [现有 Nest 应用启动时仍连接 MySQL] → 本次不改数据库启动路径；运行 SSE 演示仍须满足现有数据库配置。若后续要求演示不依赖数据库，再单独调整启动方式。
- [更名影响 scripts、文档与锁文件] → 用目录重命名保留历史，全局搜索旧名称并运行安装、类型检查与构建。

## Migration Plan

1. 新增 `packages/agent-protocol`，补中英文 README 与 workspace 依赖。
2. 将 `server/agent` 重命名为 `server/api` 并修改包名、根脚本与相关引用。
3. 在 `server/api` 增加 `SseModule`、`TaskModule`、`ApiResponse`。
4. 在 AI 助手 SDK 内接管 SSE 连接、task 请求和消息状态，并固定传递 `channel=0`；playground 只挂载 `<AiAssistant>` 并保留开发代理。
5. 更新架构与包文档，验证 `/sse/events?channel=0`、`/task/start`、`/task/stop`、同 channel 广播与不同 channel 隔离。

回滚本轮变更时移除协议包、task/SSE 模块及前端接入，并把 `server/api`、包名和命令改回 `server/agent`、`@rbs-ai/agent`、`dev:agent`；数据库未改动，无需数据回滚。

## Open Questions

无
