# 架构设计

本项目是一个「自然语言搭建可编辑器大屏」的 Agent 助手。核心思想是 `“前端薄 UI 入口 + 后端核心状态处理 + 逐步骤写库”`。

> 改 `packages/editor/src` 前，先读 [编辑器架构](./design/editor-architecture.md)。

## 核心设计

前端助手负责对话展示、与后端之间的 SSE 连接和任务通信，不持有持久业务状态，刷新后从后端同步历史对话记录。后端 task 服务负责受理任务、管理任务生命周期并运行 agent 逻辑；agent 是独立的通用逻辑包，不接触 HTTP、SSE、channel 或数据库。入库数据作为唯一事实源。

- 前端：编辑器、对话助手（SSE 接收 + 展示消息 + 创建/停止对话任务）
- 后端：task 服务（受理任务、运行 agent、逐步骤落库）；agent 逻辑后续抽为独立包，当前 v0 由 task 内 MOCK 代替
- 数据库：按 LangChain Message 保存对话记录

当前后端代码位于 `server/api`，NestJS 应用内包含两个模块：

- `sse`：按 channel 维护浏览器 SSE 连接，向同一 channel 的所有连接广播事件
- `task`：提供 `/task/start`、`/task/stop`，当前负责运行内存 MOCK，并向 `sse` 模块发布事件

### 通信层

采用「SSE + HTTP」实现数据传输通道。每个前端页面只建立一条 SSE 连接，前端通过 HTTP POST 提交任务或工具处理结果给后端。当前最小链路为 `POST /task/start`（提交 `{ input, channel }`）启动 task 内 MOCK，经 `GET /sse/events?channel=<channel>` 推送 `agent_text` 事件；task 与 SSE 都在 `server/api` 进程内，不经过独立 SSE 服务或内部 NDJSON。前端固定传 `channel=0`，同一 channel 下的多个连接都会收到该任务的 `agent_text`，不同 channel 隔离；后端同时只运行一个 task。

当前 SSE 事件协议位于 `packages/agent-protocol`，唯一事件为 `{ type: "agent_text", payload: string }`，其中 `payload` 是新增文本片段。当前 task 与 SSE 链路只使用内存任务状态，不读写 conversation / turn / step / message。

### 对话数据

对话记录分四层结构，最小写入单元为 message。

- conversation：会话级
- turn：单轮回答级
- step：单次模型调用（一条 assistant message）
- message：一条 LangChain Message，保存 content、tool_calls、tool_call_id、返回元数据及起止时间

> 改对话表结构前，必须先读并同步更新 [对话存储结构](./design/conversation-schema.md)。

## 架构演进

- v0：实现一个最小 MVP（当前只验证输入任务后经 SSE 流式显示的 MOCK 链路，不写对话四表）。
- v1：状态一致性（重试/中止继续/刷新复现）
- （其余待定 ...）
