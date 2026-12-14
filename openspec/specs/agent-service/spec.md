# agent-service Specification

## Purpose
为 AI 大屏提供后端对话存储服务：启动时读取环境变量并连接 MySQL，按 conversation、turn、step、block 四层结构建立数据表，支持迁移执行与回退，并提供最小自检接口用于确认服务进程与数据库连通。

## Requirements

### Requirement: 服务启动与数据库配置

服务必须（MUST）从环境变量读取 MySQL 连接参数；缺少任一必需参数时，服务必须拒绝启动并指出缺失项。

#### Scenario: 配置齐全启动成功

- **WHEN** 环境变量包含数据库地址、端口、用户名、密码、库名与服务端口
- **THEN** 服务启动成功并监听指定端口

#### Scenario: 缺少配置启动失败

- **WHEN** 环境变量缺少数据库密码
- **THEN** 服务拒绝启动，错误信息包含缺失的变量名

### Requirement: 四层对话表结构

迁移执行后必须（MUST）存在 `conversation`、`turn`、`step`、`block` 四张表，字段类型、唯一键与外键必须与 `docs/design/conversation-schema.md` 一致；子表必须持有全链上级 id，外键只指向直接父级。

#### Scenario: 迁移后表存在

- **WHEN** 在空库上执行初始迁移
- **THEN** 四张表存在，且唯一键、索引与外键与文档一致

#### Scenario: 删除会话级联

- **WHEN** 删除一条 `conversation` 记录
- **THEN** 其 `turn`、`step`、`block` 记录一并删除

#### Scenario: 中文与毫秒时间

- **WHEN** 写入包含中文的 `block.content` 与毫秒级时间
- **THEN** 读出的内容与时间与写入一致，不乱码、不丢精度

#### Scenario: 冗余上级 id 完整

- **WHEN** 写入一条 `block` 记录
- **THEN** 该行的 `step_id`、`turn_id`、`conversation_id` 均存在且属于同一条链

### Requirement: 迁移可执行与可回退

迁移必须（MUST）能通过命令执行；执行后四张表生效，回退后四张表被删除。

#### Scenario: 执行迁移

- **WHEN** 在已创建的空库上执行迁移命令
- **THEN** 四张表创建成功，迁移被记录为已执行

#### Scenario: 回退迁移

- **WHEN** 执行一次迁移回退
- **THEN** 四张表被删除，迁移记录被移除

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
