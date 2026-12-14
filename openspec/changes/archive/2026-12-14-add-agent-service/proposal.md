# Proposal

## Why

对话数据要落进 MySQL，但仓库只有 `server/` 占位目录，没有可运行的后端服务，也没有表结构。先把服务骨架与四张表落地，后续的 mock agent、接口与前端才有可验证的存储层。

## What Changes

- 新增 `server/agent` 私有 workspace 包，技术栈 NestJS + TypeORM + mysql2
- 数据库连接信息从 `.env` 读取，提交 `.env.example`；缺少必需键时启动报错
- 为 `conversation`、`turn`、`step`、`block` 四张表创建 TypeORM 实体
- 初始迁移由 agent 编写，与 `docs/design/conversation-schema.md` 的 DDL 逐字一致；后续每次表结构变更新增一份迁移，已执行的迁移不再修改；`synchronize: false`
- 提供 `GET /test` 与 `GET /test/db`，用于确认服务启动与数据库连通
- 同步更新 `AGENTS.md` 仓库结构、`server/README.md` 与 `server/README.en.md`，并为新包补齐中英文 README

## Capabilities

### New Capabilities

- `agent-service`: 后端 Agent 服务的启动、数据库配置、四张对话表的实体与迁移、自检接口

### Modified Capabilities

无

## Impact

- 新增 `server/agent/` 目录与 NestJS、TypeORM、mysql2 依赖
- 修改 `AGENTS.md`、`server/README.md`、`server/README.en.md`
- 依赖本地 MySQL 8.0 数据库 `rbs_ai`
- 不含 mock agent、业务接口、SSE、鉴权、多租户与前端页面
