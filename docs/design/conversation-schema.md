# 对话存储结构

对话数据按 conversation → turn → step → message 四层组织。message 表保存可重放的对话消息，配合按顺序读取的 human、ai、tool 消息，用于恢复对话历史；系统上下文在调用模型前另行组装。

## 对话示例

```text
Conversation 0:
├─ Turn 0：
│  ├─ Step 0：
│  │  ├─ Message[system]：“你是一个擅长搭建可视化大屏的助手。”
│  │  └─ Message[human]：“帮我做一个销售大屏，左侧放一个月度销售额柱状图。”
│  ├─ Step 1：
│  │  ├─ Message[ai]：“我先查看当前画布和可用组件。”，同时带两个 tool_calls
│  │  ├─ Message[tool]：getScreen 的返回结果
│  │  └─ Message[tool]：getComponentCatalog 的返回结果
│  ├─ Step 2：
│  │  ├─ Message[ai]：“当前画布为空，我来添加柱状图。”，同时带 addComponent 调用
│  │  └─ Message[tool]：addComponent 的返回结果
│  └─ Step 3：
│     └─ Message[ai]：“已在左侧添加月度销售额柱状图。”
└─ Turn 1：
   └─ ...
```

system 信息不存入 message 表，而是作为任务运行时可配置的系统上下文，在每次调用模型前组装到 messages 中。

## conversation

一次会话。

```sql
CREATE TABLE conversation (
  id         CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '会话 id，ULID',
  created_at DATETIME(3) NOT NULL COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_conversation_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

| 字段 | 说明 |
|---|---|
| `id` | 会话 id，ULID |
| `created_at` | 创建时间 |

`created_at` 上建有 `idx_conversation_created_at` 索引，用于按创建时间查询会话。

## turn

一次用户请求及其处理过程。

```sql
CREATE TABLE turn (
  id              CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '轮次 id，ULID',
  conversation_id CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属会话',
  turn_index      INT UNSIGNED NOT NULL COMMENT '会话内轮次序号，从 1 起',
  created_at      DATETIME(3) NOT NULL COMMENT '本轮开始时间',
  finished_at     DATETIME(3) DEFAULT NULL COMMENT '本轮结束时间，NULL 表示进行中',
  PRIMARY KEY (id),
  UNIQUE KEY uk_turn_conversation (conversation_id, turn_index),
  CONSTRAINT fk_turn_conversation FOREIGN KEY (conversation_id)
    REFERENCES conversation (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

| 字段 | 说明 |
|---|---|
| `id` | 轮次 id，ULID |
| `conversation_id` | 所属会话 |
| `turn_index` | 会话内轮次序号，从 1 起 |
| `created_at` | 本轮开始时间 |
| `finished_at` | 本轮结束时间，`NULL` 表示进行中 |

## step

一次 agent 执行轮次。

```sql
CREATE TABLE step (
  id              CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '步骤 id，ULID',
  turn_id         CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属轮次',
  conversation_id CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属会话',
  step_index      INT UNSIGNED NOT NULL COMMENT '轮次内步骤序号，从 1 起',
  created_at      DATETIME(3) NOT NULL COMMENT '本次模型调用开始时间',
  finished_at     DATETIME(3) DEFAULT NULL COMMENT '本次模型调用结束时间，NULL 表示进行中',
  PRIMARY KEY (id),
  UNIQUE KEY uk_step_turn (turn_id, step_index),
  KEY idx_step_conversation (conversation_id),
  CONSTRAINT fk_step_turn FOREIGN KEY (turn_id)
    REFERENCES turn (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

| 字段 | 说明 |
|---|---|
| `id` | 步骤 id，ULID |
| `turn_id` | 所属轮次 |
| `conversation_id` | 所属会话 |
| `step_index` | 轮次内步骤序号，从 1 起 |
| `created_at` | 本次模型调用开始时间 |
| `finished_at` | 本次模型调用结束时间，`NULL` 表示进行中 |

## message

一条 LangChain Message。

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
```

| 字段 | 说明 |
|---|---|
| `id` | 消息主键，ULID |
| `conversation_id` | 所属会话 |
| `turn_id` | 所属用户请求处理过程 |
| `step_id` | 产生该消息的 Step；不由 Step 产生的消息为空 |
| `message_index` | 对话内消息顺序，从 1 起递增 |
| `type` | LangChain 消息类型，例如 `human`、`ai`、`tool`、`system` |
| `content` | LangChain `content` 原始结构：字符串或内容块数组 |
| `tool_calls` | AI 消息的 `tool_calls` 数组 |
| `tool_call_id` | Tool 消息对应的工具调用标识 |
| `name` | LangChain 消息名称；Tool 消息中为工具名 |
| `status` | Tool 消息执行状态：`success` 或 `error` |
| `started_at` | 消息开始时间 |
| `finished_at` | 消息结束时间 |
| `invalid_tool_calls` | 模型返回但无法解析的工具调用 |
| `additional_kwargs` | 模型或厂商特有附加数据 |
| `response_metadata` | 响应元数据，例如 `finish_reason`、`model_name` |
| `artifact` | Tool 消息不发给模型的附加数据 |
| `usage_metadata` | LangChain 标准化的 token 使用量 |

消息类型决定哪些字段有值：

- `human`、`system`：使用 `content`；
- `ai`：使用 `content`、`tool_calls`、`invalid_tool_calls`、`usage_metadata`；
- `tool`：使用 `content`、`tool_call_id`、`name`、`status`、`artifact`。
