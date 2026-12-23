# Proposal

## Why

当前对话存储以自建的 `block` 类型拆分模型输出、工具调用和工具结果，后续恢复上下文时需要再把 Block 拼回 LangChain Message；新增消息类型或厂商返回字段时还要扩展这套自建语义。改为直接持久化 LangChain Message，可以让恢复出的消息直接用于下一次 `model.invoke`，并完整保留工具关联、用量和响应元数据。

## What Changes

- **BREAKING** 删除 `block` 表及其对应的 Block 实体与写入语义，新增 `message` 表。
- `message` 一行对应一条 LangChain Message，保存 `type`、`content`、`tool_calls`、`tool_call_id`、`name`、`status` 等消息字段。
- 保存 LangChain 返回的 `invalid_tool_calls`、`additional_kwargs`、`response_metadata`、`artifact`、`usage_metadata`，不再以“不存模型用量”为前提。
- 每条消息保存写入方提供的 `started_at` 和 `finished_at`，不依赖数据库默认时间。
- 工具结果作为 `tool` 消息保存，通过 `tool_call_id` 关联 AI 消息中的调用；不再使用 `tool_use`、`tool_result` 等 Block 类型。
- 为 `conversation.created_at` 增加索引 `idx_conversation_created_at`，支持按创建时间查询会话。
- 保留 `conversation`、`turn`、`step` 三张表的字段和职责及 task/SSE 行为不变。
- 同步更新对话存储结构文档；旧 `block` 数据不迁移。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `agent-service`: 对话表结构从 Block 四层模型改为 LangChain Message 模型，并同步调整迁移与文档要求。

## Impact

- `server/api/src/migrations/`（新增替换迁移；初始迁移保持不变）
- `server/api/src/entities/`（删除 Block 实体，新增 Message 实体）
- `server/api/README.md`、`server/api/README.en.md`
- `docs/design/conversation-schema.md`
- `docs/architecture.md`
- `openspec/specs/agent-service/spec.md`

不修改 task/SSE 运行时行为、模型调用、前端、对话 HTTP 接口或历史 Block 数据。
