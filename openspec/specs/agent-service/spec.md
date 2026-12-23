# agent-service Specification

## Purpose
为 AI 大屏提供后端对话存储服务：启动时读取环境变量并连接 MySQL，按 conversation、turn、step、message 组织对话数据，以 LangChain Message 为最小持久化单位，支持迁移执行与回退，并提供最小自检接口用于确认服务进程与数据库连通。

## Requirements

### Requirement: 服务启动与数据库配置

服务必须（MUST）从环境变量读取 MySQL 连接参数；缺少任一必需参数时，服务必须拒绝启动并指出缺失项。

#### Scenario: 配置齐全启动成功

- **WHEN** 环境变量包含数据库地址、端口、用户名、密码、库名与服务端口
- **THEN** 服务启动成功并监听指定端口

#### Scenario: 缺少配置启动失败

- **WHEN** 环境变量缺少数据库密码
- **THEN** 服务拒绝启动，错误信息包含缺失的变量名

### Requirement: LangChain Message 对话存储结构

对话记录必须（MUST）使用单张 `message` 表保存，一行对应一条 LangChain Message；`conversation`、`turn`、`step` 表的字段和职责保持不变。不得拆分消息详情表，也不得保留 `block`、`tool_call`、`tool_result` 表。`id` 为主键，`(conversation_id, message_index)` 唯一。

#### Scenario: 迁移后存在 Message 表

- **WHEN** 在空库上执行全部迁移
- **THEN** 存在 `message` 表，且不存在 `block` 表；`conversation`、`turn`、`step` 表仍然存在

#### Scenario: Message 表包含消息字段

- **WHEN** 检查 `message` 表结构
- **THEN** 包含 `id`、`conversation_id`、`turn_id`、`step_id`、`message_index`、`type`、`content`、`tool_calls`、`tool_call_id`、`name`、`status`、`invalid_tool_calls`、`additional_kwargs`、`response_metadata`、`artifact`、`usage_metadata`、`started_at`、`finished_at` 字段

#### Scenario: 一条记录对应一条消息

- **WHEN** 保存一条 LangChain Message
- **THEN** `message` 表中只有一条对应记录

### Requirement: 会话创建时间索引

`conversation` 表必须（MUST）在 `created_at` 上建立普通索引 `idx_conversation_created_at`，用于按创建时间查询会话；迁移回退时必须（MUST）移除该索引。

#### Scenario: 迁移后存在会话时间索引

- **WHEN** 执行迁移并检查 `conversation` 表
- **THEN** 存在以 `created_at` 为列的 `idx_conversation_created_at` 索引

#### Scenario: 回退移除会话时间索引

- **WHEN** 执行一次迁移回退
- **THEN** `conversation` 表上不存在 `idx_conversation_created_at` 索引

### Requirement: LangChain 字段原义保存

`type` 必须（MUST）保存 LangChain 返回的消息类型，`content` 必须（MUST）保存 LangChain 的原始内容结构，不能替换为展示文本。LangChain 返回的 `tool_calls`、`tool_call_id`、`name`、`status`、`invalid_tool_calls`、`additional_kwargs`、`response_metadata`、`artifact`、`usage_metadata` 必须（MUST）原样保存；字段不适用于当前消息类型时可为空。

#### Scenario: 使用量等信息不丢失

- **WHEN** 一条 AI 消息带有 `usage_metadata`，被保存后再读取
- **THEN** 读出的 `usage_metadata` 与写入内容一致

#### Scenario: 内容块不被展平

- **WHEN** 一条 AI 消息的 `content` 是内容块数组并被保存后再读取
- **THEN** 读出的 `content` 仍保持内容块数组结构

### Requirement: 消息顺序与归属

每条消息必须（MUST）属于一个 `conversation`，同一对话内 `message_index` 唯一且从 1 起递增。`turn_id` 标识消息所属的用户请求，`step_id` 标识产生该消息的 agent 执行轮次；不由 Step 产生的消息，其 `step_id` 必须（MUST）为空。

#### Scenario: 同一对话顺序唯一

- **WHEN** 在同一对话中写入两条 `message_index` 相同的消息
- **THEN** 写入被拒绝

#### Scenario: 用户消息不属于执行步骤

- **WHEN** 用户发送一条输入消息
- **THEN** 该消息保存 `conversation_id` 和 `turn_id`，`step_id` 为空

### Requirement: 工具调用与工具结果

工具调用必须（MUST）保存在对应 AI 消息自己的 `tool_calls` 中；一条 AI 消息可以同时保存正文和多个调用，不得为每个调用新建消息。工具结果必须（MUST）保存为一条 `type = tool` 的独立消息：`content` 保存结果，`tool_call_id` 关联对应调用，`name` 为工具名，`status` 表示成功或失败。结果不得写回 AI 消息的 `tool_calls`，调用与结果只能通过 `tool_call_id` 配对。

#### Scenario: 一条 AI 消息包含多个工具调用

- **WHEN** 模型一次返回正文和两个 `tool_calls`
- **THEN** 只写入一条 `ai` 消息，该消息的 `content` 保存正文，`tool_calls` 保存两个调用

#### Scenario: 工具结果对应调用

- **WHEN** 两个工具调用执行完成并保存结果
- **THEN** 写入两条 `tool` 消息，分别携带各自调用的 `tool_call_id`

#### Scenario: 工具执行失败

- **WHEN** 工具执行返回失败结果
- **THEN** 写入一条 `status = error` 的 `tool` 消息，其 `content` 包含可读取的失败原因

### Requirement: 消息开始与结束时间

每条消息必须（MUST）保存 `started_at` 和 `finished_at`，由写入方在写入时一并提供，均不可为空，也不得使用数据库默认值代替。`finished_at` 不得早于 `started_at`，时间必须（MUST）精确到毫秒。

#### Scenario: 时间原样保存

- **WHEN** 写入一条带有毫秒级 `started_at` 和 `finished_at` 的消息
- **THEN** 读出的两个时间与写入完全一致

#### Scenario: 结束时间早于开始时间

- **WHEN** 写入的 `finished_at` 早于 `started_at`
- **THEN** 写入被拒绝

### Requirement: 流式消息只保存完整消息

流式输出不得（MUST NOT）为每个增量片段创建一条消息；只在该消息完成时写入一条完整消息，并带上整次生成过程的起止时间。

#### Scenario: 流式片段合并为一条消息

- **WHEN** 助手通过多个流式片段生成一条消息后完成
- **THEN** `message` 表中该消息只有一条记录，`content` 为完整内容

### Requirement: 消息可恢复为模型上下文

系统必须（MUST）能够按 `conversation_id` 读取消息并按 `message_index` 排序，还原为 LangChain Message 序列；`content`、`tool_calls`、`tool_call_id` 等必须保持可继续调用模型的原义，工具结果与调用的关联在恢复后不得丢失。

#### Scenario: 恢复含工具调用的历史对话

- **WHEN** 读取一段包含用户输入、AI 正文、工具调用、工具结果和 AI 最终回复的历史消息
- **THEN** 还原出的 LangChain Message 顺序及工具调用与结果的关联关系与保存前一致

### Requirement: 对话存储结构文档同步

`docs/design/conversation-schema.md` 与 `docs/architecture.md` 中关于对话存储的描述必须（MUST）随本变更更新，并与 `message` 表保持一致；文档必须说明字段含义、顺序与归属、工具调用与结果关联、起止时间及与 `conversation`、`turn`、`step` 的关系，且不得（MUST NOT）继续保留 `block` 四层结构或基于 Block 的写入规则。

#### Scenario: 文档与表结构一致

- **WHEN** 阅读对话存储结构文档
- **THEN** 文档描述的表结构、字段和写入规则与 `message` 表一致，且不再包含 `block` 结构

### Requirement: 迁移可执行与可回退

迁移必须（MUST）能通过命令执行；执行后表结构必须符合本规范定义的 `message` 表结构。迁移必须（MUST）可以回退，回退后恢复为迁移前的表结构，并移除本次迁移记录。

#### Scenario: 执行迁移

- **WHEN** 在已创建的空库上执行迁移命令
- **THEN** `message` 表创建成功，迁移被记录为已执行

#### Scenario: 回退迁移

- **WHEN** 执行一次迁移回退
- **THEN** 恢复到迁移前的表结构，本次迁移记录被移除

### Requirement: 自检接口

服务必须（MUST）提供 `GET /test` 返回服务可用状态，并提供 `GET /test/db` 验证数据库连通。

#### Scenario: 服务自检

- **WHEN** 请求 `GET /test`
- **THEN** 返回 200 与 `{ "ok": true }`

#### Scenario: 数据库自检

- **WHEN** 数据库可连接时请求 `GET /test/db`
- **THEN** 返回 200 与 `{ "ok": true }`

#### Scenario: 数据库不可用

- **WHEN** 数据库不可连接时请求 `GET /test/db`
- **THEN** 返回 5xx 与错误信息
