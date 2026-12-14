# 对话存储结构

对话数据按四层存储，最小单元为 block，全部原文以字符串写入 MySQL。

## 四层模型

| 层 | 代表 | 存什么 |
|---|---|---|
| conversation | 一次会话 | 会话 id、创建时间 |
| turn | 一次用户输入 | 轮次序号、开始/结束时间 |
| step | 一次模型调用 | 步骤序号、开始/结束时间 |
| block | 一个内容块 | 块类型、原始字符串、开始/结束时间 |

只有 `block` 存放原始文本。用户输入也作为 `block(type=input)` 存，挂在该轮第一个 `step` 下。

## 表结构

```sql
CREATE TABLE conversation (
  id         CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '会话 id，ULID',
  created_at DATETIME(3) NOT NULL COMMENT '创建时间',
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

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

CREATE TABLE block (
  id              CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '内容块 id，ULID',
  step_id         CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属步骤',
  turn_id         CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属轮次',
  conversation_id CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属会话',
  block_index     INT UNSIGNED NOT NULL COMMENT '步骤内块序号，从 1 起',
  type            ENUM('input','text','thinking','tool_use','tool_result') NOT NULL
                  COMMENT '块类型：input 用户输入、text 正文、thinking 思考、tool_use 工具调用、tool_result 工具结果',
  content         MEDIUMTEXT NOT NULL COMMENT '原始字符串',
  created_at      DATETIME(3) NOT NULL COMMENT '块开始时间',
  finished_at     DATETIME(3) NOT NULL COMMENT '块结束时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_block_step (step_id, block_index),
  KEY idx_block_turn (turn_id),
  KEY idx_block_conversation (conversation_id),
  CONSTRAINT fk_block_step FOREIGN KEY (step_id)
    REFERENCES step (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## 键与索引

| 表 | 键 | 作用 |
|---|---|---|
| conversation | `PRIMARY KEY (id)` | 会话唯一 |
| turn | `UNIQUE (conversation_id, turn_index)` | 会话内轮次序号唯一 |
| turn | `FK conversation_id` | 删除会话时级联删除轮次 |
| step | `UNIQUE (turn_id, step_index)` | 轮次内步骤序号唯一 |
| step | `FK turn_id` | 删除轮次时级联删除步骤 |
| step | `KEY conversation_id` | 按会话查步骤 |
| block | `UNIQUE (step_id, block_index)` | 步骤内块序号唯一 |
| block | `FK step_id` | 删除步骤时级联删除块 |
| block | `KEY turn_id` | 按轮次查块 |
| block | `KEY conversation_id` | 按会话查块 |

子表持有全链上级 id，外键只建直接父级。

## 写入规则

- 所有行只 INSERT 一次；仅 `turn.finished_at` 与 `step.finished_at` 各 UPDATE 一次，其余列不再修改
- `block` 在内容完整后写入，流式过程中的块在库中不存在
- 时间由写入层显式提供，不使用数据库默认值
- `content` 原样写入、原样返回，后端不解析、不改写
- 层级顺序由 `turn_index` / `step_index` / `block_index` 表达，由写入层保证从 1 连续递增

## 不存的内容

- 模型输入：system prompt、上下文、屏幕 JSON
- 失败态：无 status / error 字段，失败与未结束在库中不可区分
- 模型名、token 用量、提示词版本
- 屏幕数据
