# Tasks

## 1. 替换实体与迁移

- [x] 1.1 删除 `server/api/src/entities/block.entity.ts`，新增 `server/api/src/entities/message.entity.ts`，按设计定义全部字段、类型和可空性；运行 `pnpm --filter @rbs-ai/api typecheck` 通过，且 `server/api/src` 中不再引用 `BlockEntity`
- [x] 1.2 新增 `1798000000000-replace-block-with-message.ts`：`up` 删除 `block` 并创建含唯一键、查询索引、外键和检查约束的 `message`；`down` 删除 `message` 并重建原 `block`；确认初始迁移未被改动且类型检查通过
- [x] 1.3 在可重置的 MySQL 测试库执行 `pnpm --filter @rbs-ai/api migration:run`，确认存在 `conversation`、`turn`、`step`、`message` 且不存在 `block`，并核对 `message` 字段、唯一键、外键与检查约束
- [x] 1.4 向测试库写入带正文、两个 `tool_calls` 和 `usage_metadata` 的 AI 消息，以及带 `tool_call_id`、`name`、`status = error` 的 Tool 消息，读回值与写入一致；验证重复的 `(conversation_id, message_index)` 和 `finished_at < started_at` 均被拒绝
- [x] 1.5 在测试库执行 `pnpm --filter @rbs-ai/api migration:revert`，确认 `message` 被删除且原 `block` 结构恢复；再次执行迁移后回到 Message 结构
- [x] 1.6 新增独立索引迁移 `1798000000001-add-conversation-created-at-index.ts`，在 `up` 中为 `conversation.created_at` 增加 `idx_conversation_created_at`，在 `down` 中移除；同步 schema 文档，并在测试库验证迁移后索引存在、回退后索引消失、再次迁移后索引恢复

## 2. 文档同步

- [x] 2.1 重写 `docs/design/conversation-schema.md`，描述 Message 表结构、字段、键、写入规则和不存内容；逐项核对文档中的 DDL 与新迁移一致，并确认不再包含 Block 四层结构或 Block 写入规则
- [x] 2.2 更新 `docs/architecture.md`、`server/api/README.md` 和 `server/api/README.en.md` 中关于对话表的功能列表与数据描述；在这三个文件中搜索 `block` 不再出现对话结构相关描述

## 3. 集成检查

- [x] 3.1 运行 `pnpm --filter @rbs-ai/api typecheck` 与 `pnpm --filter @rbs-ai/api build`，确认服务构建成功
- [x] 3.2 复核 `server/api/src`、`docs/` 与 API README 中的 Block 引用已清除（迁移文件内用于 DROP/回退重建的 SQL 除外）；`AGENTS.md` 未被修改，其 Block 规则如需同步须先获得用户确认
- [x] 3.3 运行 `openspec validate replace-block-with-message --strict`，确认规格变更校验通过
