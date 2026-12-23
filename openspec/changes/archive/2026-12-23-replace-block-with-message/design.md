# Design

## Context

当前 `server/api` 使用 TypeORM + MySQL（需要 8.0.16+ 以生效 CHECK 约束），`synchronize` 关闭，迁移是表结构的唯一来源。初始迁移创建 `conversation`、`turn`、`step`、`block`，主键采用 `CHAR(26)` ASCII ULID，时间采用 `DATETIME(3)`。现有 task/SSE 仅运行内存 MOCK，不读写对话表。

本变更只替换对话记录的持久化结构：保留 `conversation`、`turn`、`step` 的字段和职责，删除 Block 表与 Block 实体，建立 Message 表与 Message 实体，并为 `conversation.created_at` 增加查询索引。现有 `1797206400000-init.ts` 可能已在数据库中执行，因此不直接改写它。

## Goals / Non-Goals

**Goals:**

- 一行 `message` 对应一条 LangChain Message，字段可无损保存工具调用、工具结果、用量和响应元数据。
- 保持现有 ID 类型、时间精度、MySQL 与 TypeORM 迁移方式。
- 新迁移可执行、可回退，回退恢复迁移前的表结构。
- 同步更新对话存储相关文档。

**Non-Goals:**

- 不新增对话读写接口、消息写入服务或模型调用。
- 不改 task/SSE 行为，不改前端。
- 不迁移旧 `block` 数据。
- 不引入 LangChain 运行时依赖；本变更只定义持久化结构。

## Decisions

### 单张 message 表，不拆详情表

`message` 保存所有消息类型，类型专属字段允许为空。当前读取场景是整段恢复消息，不需要按 AI/Tool 消息分别查询，也不存在需要独立生命周期或关系的详情实体；拆表会增加 JOIN、事务与还原代码。代价是数据库不能仅凭表结构约束“字段与 type 的组合”，由后续写入方按 LangChain 消息类型校验。

### 消息主键与关系

`message.id` 与三个外键字段均遵循现有 `CHAR(26)` ASCII ULID 约定。`conversation_id` 必填；`turn_id`、`step_id` 可空，用户或系统消息没有 Step 归属时 `step_id` 为空。消息通过 `(conversation_id, message_index)` 唯一键确定顺序，并建立 `turn_id`、`step_id` 查询索引。外键指向 `conversation`、`turn`、`step`，删除父记录时级联删除消息。

### 字段映射

字段顺序按“身份与定位 → 内容 → 工具 → 时间 → 返回元数据”排列：

- `type` 用 `VARCHAR(32)` 保存 LangChain 消息类型，不用 ENUM，避免新增消息类型时改表。
- `content`、`tool_calls`、`invalid_tool_calls`、`additional_kwargs`、`response_metadata`、`artifact`、`usage_metadata` 用 MySQL `JSON`，保存 LangChain 返回值的原始结构；不把文本块、工具调用数组或元数据拼成展示字符串。
- `tool_call_id`、`name` 用 `VARCHAR(128)`，`status` 用 `VARCHAR(16)`。
- 不建 `tool_call`、`tool_result` 表；工具调用属于 AI 消息，工具结果是一条 `type = tool` 的消息。
- 不保存 `created_at`，只使用由写入方提供的 `started_at`、`finished_at`；两者为 `DATETIME(3) NOT NULL`，并增加 `CHECK (finished_at >= started_at)`。
- 为 `message_index` 增加 `CHECK (message_index >= 1)`；连续递增由写入方保证。

目标表结构：

```sql
CREATE TABLE message (
  id                 CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  conversation_id    CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  turn_id            CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NULL,
  step_id            CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NULL,
  message_index      INT UNSIGNED NOT NULL,
  type               VARCHAR(32) NOT NULL,
  content            JSON NULL,
  tool_calls         JSON NULL,
  tool_call_id       VARCHAR(128) NULL,
  name               VARCHAR(128) NULL,
  status             VARCHAR(16) NULL,
  started_at         DATETIME(3) NOT NULL,
  finished_at        DATETIME(3) NOT NULL,
  invalid_tool_calls JSON NULL,
  additional_kwargs  JSON NULL,
  response_metadata  JSON NULL,
  artifact           JSON NULL,
  usage_metadata     JSON NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_message_conversation_index (conversation_id, message_index),
  KEY idx_message_turn (turn_id),
  KEY idx_message_step (step_id),
  CONSTRAINT fk_message_conversation FOREIGN KEY (conversation_id)
    REFERENCES conversation (id) ON DELETE CASCADE,
  CONSTRAINT fk_message_turn FOREIGN KEY (turn_id)
    REFERENCES turn (id) ON DELETE CASCADE,
  CONSTRAINT fk_message_step FOREIGN KEY (step_id)
    REFERENCES step (id) ON DELETE CASCADE,
  CONSTRAINT chk_message_index CHECK (message_index >= 1),
  CONSTRAINT chk_message_time CHECK (finished_at >= started_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='LangChain 消息表';

ALTER TABLE conversation ADD KEY idx_conversation_created_at (created_at);
```

### 会话创建时间索引

`conversation.created_at` 增加普通索引 `idx_conversation_created_at`，用于按创建时间查询会话。该索引由替换迁移的 `up` 添加，`down` 删除，不改变 `conversation` 的字段和关系。

### 迁移方式

新增两个时间戳晚于 `1797206400000` 的迁移：`1798000000000-replace-block-with-message.ts` 负责替换结构，`1798000000001-add-conversation-created-at-index.ts` 负责补充会话创建时间索引；初始迁移和已经执行过的替换迁移保持不变。

- 替换迁移的 `up`：删除 `block` 表，创建 `message` 表、唯一键、查询索引、外键与检查约束；`down`：删除 `message` 表，并按初始迁移中的定义重建 `block` 表。回退恢复的是表结构，不恢复已经丢弃的 Block 数据。
- 索引迁移的 `up`：为 `conversation.created_at` 增加 `idx_conversation_created_at`；`down`：删除该索引。
- 删除 `server/api/src/entities/block.entity.ts`，增加 `server/api/src/entities/message.entity.ts`。

### 文档同步

更新以下位置，统一描述 Message 表：

- `docs/design/conversation-schema.md`：表结构、字段、键、写入规则、不存内容。
- `docs/architecture.md`：对话数据的层次和数据库描述。
- `server/api/README.md` 与 `server/api/README.en.md`：功能列表和表结构说明。

`AGENTS.md` 中仍有一处 Block 字段规则，但仓库规则要求修改该文件前先获得用户确认；本次实施不自动修改它。

## Risks / Trade-offs

- **旧 Block 数据不可恢复** → `up` 直接删除 `block`；执行前确认目标库可丢弃该表数据，必要时先备份。
- **JSON 列无法校验内部字段形状** → 保留 LangChain 原值并在应用层按消息类型校验；不把 JSON 当作关系约束的替代品。
- **单表可写入类型与字段不匹配的组合** → 本变更不新增写入代码；后续写入方必须保证例如只有 AI 消息填写 `tool_calls`、只有 Tool 消息填写 `tool_call_id`。
- **`artifact` 可能不是 JSON 可序列化的值** → 本变更约定其进入 JSON 列；含二进制或外部对象的返回值应改为引用，不在当前范围内。
- **文档之外仍有 Block 措辞** → 实施时搜索仓库中的 Block 引用，除需要用户确认的 `AGENTS.md` 外全部同步处理。

## Migration Plan

1. 在已有迁移之后新增替换迁移和索引迁移，保留初始迁移和已执行的替换迁移。
2. 在空库上运行全部迁移，验证最终只有 `conversation`、`turn`、`step`、`message`，无 `block`，并验证 `conversation` 的 `created_at` 索引存在。
3. 在已执行初始迁移的测试库上运行新迁移，验证数据写入、唯一键、时间检查与工具字段可保存；执行一次 `migration:revert` 验证恢复 Block 结构。
4. 对可能含旧 Block 数据的库，先确认数据可丢弃或备份，再执行迁移。
5. 回滚时执行迁移回退与代码回滚；旧 Block 数据不会恢复。
