# Proposal

## Why

AI 助手目前只有空 UI，后端只有对话存储与自检接口，尚未验证“输入任务 → 后端生成内容 → SSE 流式显示”的链路。先用固定任务、固定事件和内存状态跑通这条链路，可以在不引入对话数据结构、真实模型和跨进程通信的前提下确认传输与展示方式。

## What Changes

- 新增共享协议包 `@rbs-ai/agent-protocol`，本轮只导出 `AgentEvent = { type: "agent_text"; payload: string }`，`payload` 表示新增文本片段。
- 将现有后端 `server/agent` 更名为 `server/api`，包名由 `@rbs-ai/agent` 改为 `@rbs-ai/api`，根命令 `dev:agent` 改为 `dev:api`；现有 MySQL 配置、对话表迁移与自检接口保留。
- 在 `server/api` 中新增 SSE 模块：`GET /sse/events?channel=<channel>` 按 `channel` 分组连接；同一 `channel` 的所有连接都收到该任务的 `agent_text`，不同 `channel` 相互隔离；本轮前端固定传 `channel=0`，不保存、不重放。
- 在 `server/api` 中新增 task 模块：`POST /task/start` 接收 `{ input, channel }`，记录任务所属 channel 并立即返回 `taskId`，`POST /task/stop` 按 `taskId` 停止 mock；同一时间整个后端只允许一个运行中的任务。
- 新增通用 HTTP 响应类 `ApiResponse<T> { success, errorMsg, data }`，`/task/start` 与 `/task/stop` 均使用它；SSE 事件不使用该外壳。
- 前端 AI 助手 SDK 自己持有 `EventSource` 和任务状态：连接和任务请求都固定带 `channel=0`；用户按回车后立即展示输入并调用 `/task/start`，收到 `agent_text` 后追加显示，支持调用 `/task/stop`。playground 只负责挂载助手和保存视图状态。
- 本轮不新增 agent 包；mock 直接位于 task 模块。前端只保存展示文本和 `taskId`，不建立 `conversation / turn / step / block` 状态。
- 同步更新协议包以及更名后的后端包的中英文 README、相关仓库说明和文档；修改 `AGENTS.md` 前按仓库规则取得用户确认。

## Capabilities

### New Capabilities

- `assistant-streaming`: 从用户提交任务到 SSE 流式显示的完整最小链路，包括共享事件结构、任务启停、通用响应、SSE 广播和前端显示行为。

### Modified Capabilities

- `ai-assistant`: 助手 SDK 自身负责 SSE 连接、HTTP 任务请求、流式展示和停止；宿主只挂载组件与保存视图状态。
- `workspace-layout`: 后端服务位置由 `server/agent` 改为 `server/api`，并新增共享协议包。

## Impact

- 新增 `packages/agent-protocol`。
- 更名 `server/agent` 为 `server/api`，并调整包名、根命令、锁文件与相关文档。
- 新增 `server/api` 的 task、SSE 模块及通用响应类。
- 修改 AI 助手的发送、停止和回复展示行为；本轮仍复用现有 UI 形态与视觉结构。
- 不修改现有对话表结构、迁移和数据库读写规则。
