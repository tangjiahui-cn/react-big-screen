# Tasks

## 1. 共享协议包

- [x] 1.1 新增 `packages/agent-protocol` 的 `package.json`、`tsconfig.json` 与 `src/index.ts`，只导出最小 `AgentEvent` 类型并配置仅类型入口；执行 `pnpm install` 后确认 workspace 识别该包，且 `pnpm --filter @rbs-ai/agent-protocol typecheck` 通过
- [x] 1.2 为协议包补齐 `README.md` 与 `README.en.md`，说明事件结构、增量 `payload` 语义和当前无其他事件；检查两份文档与导出类型一致

## 2. 后端更名为 api

- [x] 2.1 将 `server/agent` 重命名为 `server/api`，修改后端包名为 `@rbs-ai/api`、依赖共享协议包，并把根命令 `dev:agent` 改为 `dev:api`；执行 `pnpm install` 与 `pnpm --filter @rbs-ai/api typecheck`，确认旧包名不再参与 workspace
- [x] 2.2 更新 `server/api` 的中英文 README 以及 `docs/architecture.md` 中的服务名、目录和命令；经用户确认后同步 `AGENTS.md` 仓库结构，并检查非归档文件不再引用 `server/agent`、`@rbs-ai/agent` 或 `dev:agent`

## 3. 后端 task 与 SSE 模块

- [x] 3.1 在 `server/api` 新增通用 `ApiResponse<T = any>` 和成功/失败工厂，校验字段固定为 `success / errorMsg / data`；执行 `pnpm --filter @rbs-ai/api typecheck`
- [x] 3.2 新增 SSE 模块与 `GET /sse/events`：维护进程内广播源，按当前全部 SSE 订阅广播 `AgentEvent`，SSE 帧不套 `ApiResponse`；执行 `pnpm --filter @rbs-ai/api typecheck`，启动后用 `curl -N` 确认连接保持打开和响应类型为 `text/event-stream`
- [x] 3.3 新增 task 模块与 `POST /task/start`、`POST /task/stop`：同一时间只允许一个运行中任务，mock 用定时器持续产生 `agent_text`，停止时清理定时器且不关闭 SSE；手工检查重复启动返回 `success: false`、错误 `taskId` 停止返回 `stopped: false`
- [x] 3.4 注册 task、SSE 模块并确认现有 TypeORM、迁移与 `/test` 路径未被改动；执行 `pnpm --filter @rbs-ai/api build`，使用现有环境配置启动后确认 `/test` 仍正常

## 4. 前端接入

- [x] 4.1 在 `apps/playground` 增加对 `@rbs-ai/agent-protocol` 的依赖和宿主级 hook：只创建一个 `EventSource` 订阅 `/sse/events`，立即展示输入并调用 `/task/start`，按 `agent_text` 追加助手文本，保存 `taskId` 并调用 `/task/stop`；执行 `pnpm --filter @rbs-ai/playground typecheck`
- [x] 4.2 为 `apps/ai-assistant` 的助手组件增加受控的展示文本、运行状态与发送/停止回调，渲染消息区、回车发送以及运行时的停止入口，同时保持 UI SDK 不直接发起网络请求；执行 `pnpm --filter @rbs-ai/ai-assistant typecheck` 与 `pnpm --filter @rbs-ai/ai-assistant build:lib`
- [x] 4.3 在 playground 的助手挂载处接入宿主 hook，并在 Vite 开发配置中把 `/sse`、`/task` 代理到 `server/api`；更新相关 README，执行 `pnpm --filter @rbs-ai/playground typecheck`

## 5. 联调验证

- [x] 5.1 执行 `pnpm --filter @rbs-ai/agent-protocol typecheck`、`pnpm --filter @rbs-ai/api typecheck`、`pnpm --filter @rbs-ai/ai-assistant typecheck`、`pnpm --filter @rbs-ai/playground typecheck` 和 `pnpm --filter @rbs-ai/api build`，确认全部通过
- [x] 5.2 在现有 MySQL 环境配置可用的前提下分别启动 api 与 playground，验证：输入回车后用户文本立即显示、助手文本随 `agent_text` 分段增长、停止后不再增长且 SSE 连接仍在、停止后可再次启动新任务
- [x] 5.3 用 `curl` 额外验证重复 `POST /task/start` 返回 `success: false`，并向当前 SSE 连接确认停止后没有新的 `agent_text`

## 6. SSE channel 路由

本节补充并取代前述 3.2、3.3、4.1 中关于无 channel 广播的说明。已完成任务是改造前的基线，本轮不改变“整个后端同时只运行一个 task”的限制。

- [x] 6.1 后端 SSE 改造：`SseHub` 按 `channel` 维护订阅集合并只向指定 channel 广播，`GET /sse/events` 从 query 读取 channel；同一 channel 多连接均收到，不同 channel 不互收；执行 `pnpm --filter @rbs-ai/api typecheck`
- [x] 6.2 后端 task 改造：`POST /task/start` 接收并保存 `{ input, channel }`，mock 只向该 channel 发布，仍保持全后端单任务并以 `taskId` 停止；执行 `pnpm --filter @rbs-ai/api typecheck` 并确认重复启动返回 `success: false`
- [x] 6.3 前端 host hook 改造：固定 `channel="0"`，同时用于 `EventSource("/sse/events?channel=0")` 和 `/task/start` 请求体，`AgentEvent` 不变；执行 `pnpm --filter @rbs-ai/playground typecheck`
- [x] 6.4 更新 `server/api`、playground 的 README 与 `docs/architecture.md`，记录 channel 的路由语义、当前前端固定 `channel=0` 以及后端仍为全局单任务；检查文档与实现一致
- [x] 6.5 用 `curl -N` 并行打开两个 `channel=0` 连接和一个 `channel=1` 连接：启动 `channel=0` 任务后两个 `channel=0` 连接收到相同事件、`channel=1` 收不到；重复启动被拒绝；停掉后启动 `channel=1` 任务，验证只有 `channel=1` 收到
- [x] 6.6 重新执行四个包的 typecheck、`pnpm --filter @rbs-ai/api build`、`pnpm --filter @rbs-ai/playground build`，并在浏览器验证 `/sse/events?channel=0`、`/task/start` 携带 `channel: "0"`，流式显示与停止仍正常

## 7. 通信归属迁入 AI 助手 SDK

本节取代 4.1、4.3 及 6.3 中把 SSE hook 放在 playground 的说明；已有项是迁移前基线。

- [x] 7.1 将 `useAgentStream` 移入 `apps/ai-assistant/src/ui`，由 `AiAssistant` 内部调用并持有消息、`taskId`、流式状态和连接；移除 `messages / isStreaming / onSend / onStop` 公开 props；执行 `pnpm --filter @rbs-ai/ai-assistant typecheck`
- [x] 7.2 删除 playground 的 `AssistantHost` 与本地 hook，直接挂载 `<AiAssistant>`；把 `@rbs-ai/agent-protocol` 依赖从 playground 移到 ai-assistant，并为 ai-assistant 开发服务器添加 `/sse`、`/task` 代理；执行两个包 typecheck
- [x] 7.3 更新 ai-assistant、playground 的中英文 README 与 `docs/architecture.md`，把“宿主连接 / 宿主回调”改为“助手 SDK 自己通信”；同步 OpenSpec 的 proposal、design 与 specs
- [x] 7.4 构建 ai-assistant 与 playground，并分别用浏览器验证：playground 只挂载 `<AiAssistant>` 就能发起任务、接收流、停止；请求仍为 `/sse/events?channel=0` 且 `/task/start` 携带 `channel: "0"`；验证 `pnpm --filter @rbs-ai/ai-assistant dev` 页面同样可流式展示

## Workflow follow-up

- 所有任务验证通过后，按 OpenSpec 流程审核并归档本次变更。
