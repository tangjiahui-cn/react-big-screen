# Design

## Context

`server/` 只有 README 与空的 `user/`，没有可运行的服务。表结构已在 `docs/design/conversation-schema.md` 定稿，本文档只决定服务如何落地。动机见 `proposal.md`。

## Goals / Non-Goals

**Goals:**

- `server/agent` 能独立启动、连接 MySQL、执行迁移
- 实体与迁移与文档中的 DDL 逐列一致
- 本地开发只需一份 `.env` 即可运行

**Non-Goals:**

- mock agent、业务接口、SSE、鉴权、多租户
- 接入 turbo、根 scripts、发布流程
- 容器化与部署

## Decisions

### 1. 包与构建

`server/agent` 作为私有 workspace 包（`@rbs-ai/agent`），使用 NestJS CLI 构建，CommonJS + 装饰器。不接入 turbo；根 scripts 只加 `dev:agent` 一条用于启动开发服务，其余命令用 `pnpm --filter @rbs-ai/agent ...`。

替代方案：放进根 scripts。放弃原因是根 scripts 已承载编辑器与助手，再加服务端命令会让 `pnpm dev` 语义变复杂。

### 2. 用迁移建表，关闭 synchronize

`synchronize: false`，`migrationsRun: false`，迁移由 CLI 显式执行。迁移由 agent 编写：初始迁移与后续每次表结构变更都新增一份迁移文件，可用 `migration:generate` 起草后校对字符集、collation 与索引名；已执行的迁移不再修改。初始迁移的 DDL 与 `docs/design/conversation-schema.md` 逐字一致。

替代方案：`synchronize: true`。放弃原因是它生成的 DDL 会丢失 `CHARACTER SET ascii COLLATE ascii_bin`、索引名与文档不一致，且启动时可能改表。

### 3. 配置来自 .env

`@nestjs/config` 读取根 `.env`（包内），`src/config/env.ts` 校验必需键，缺失即抛错退出。提交 `.env.example`，`.env` 不进库（根 `.gitignore` 已覆盖）。

替代方案：直接读 `process.env` 并靠默认值兜底。放弃原因是缺密码时服务看似正常，直到第一次查询才失败。

### 4. 时间统一 UTC

连接配置 `timezone: 'Z'`，写入与读出都用 UTC，展示层自行转本地时区。

替代方案：存本地时间。放弃原因是跨时区调试时无法判断。

### 5. 实体映射逐列对齐

| DDL | entity |
|---|---|
| `CHAR(26) ascii_bin` | `@Column({ type: 'char', length: 26, charset: 'ascii', collation: 'ascii_bin' })` |
| `DATETIME(3)` | `@Column({ type: 'datetime', precision: 3 })` |
| `MEDIUMTEXT` | `@Column({ type: 'mediumtext' })` |
| `ENUM(...)` | `@Column({ type: 'enum', enum: [...] })` |
| `ON DELETE CASCADE` | `@ManyToOne(..., { onDelete: 'CASCADE' })` + `@JoinColumn` |

子表保留全链上级 id 列；外键只建直接父级，其余列建普通索引。

### 6. 自检接口

`GET /test` 返回 `{ ok: true }`；`GET /test/db` 执行 `SELECT 1` 验证连接，失败返回 5xx。用于确认服务启动与数据库连通，不承载业务。

### 7. 仓库同步

新增包必须同时补齐 `README.md` 与 `README.en.md`；`AGENTS.md` 仓库结构、`server/README.md`、`server/README.en.md` 在同一次变更中更新。

## Risks / Trade-offs

- [目标库不存在，迁移直接失败] → README 写明先执行 `CREATE DATABASE rbs_ai`，并在迁移前做连接检查
- [实体与迁移漂移] → 迁移手写并逐列对照文档；表结构变更时新增迁移并同步文档（AGENTS.md 硬性规则）
- [外键列字符集不一致导致建表失败] → 所有 id 列显式 `ascii_bin`，与引用列一致
- [`.env` 被误提交] → 根 `.gitignore` 已忽略，且只提交 `.env.example`
- [TypeORM 与 Nest 版本不匹配] → 使用 `@nestjs/typeorm` 与 `typeorm` 同代版本，锁在 `package.json`

## Migration Plan

1. 创建数据库 `rbs_ai`（utf8mb4）
2. 复制 `.env.example` 为 `.env` 并填写连接信息
3. `pnpm --filter @rbs-ai/agent migration:run`
4. `pnpm --filter @rbs-ai/agent dev`，访问 `/test` 与 `/test/db`
5. 回滚：在空库或测试库执行 `migration:revert`；真实数据回滚依赖备份

## Open Questions

无
