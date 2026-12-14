# Tasks

## 1. 包骨架与仓库同步

- [x] 1.1 创建 `server/agent` 包文件（`package.json`、`tsconfig.json`、`tsconfig.build.json`、`nest-cli.json`），验证 `pnpm install` 成功且包出现在 workspace 列表
- [x] 1.2 提交 `.env.example`，在 `src/config/env.ts` 校验必需变量，验证缺少 `DB_PASSWORD` 时启动报错并指出变量名
- [x] 1.3 更新 `AGENTS.md` 仓库结构、`server/README.md`、`server/README.en.md`，验证三处目录清单都包含 `agent/`
- [x] 1.4 补齐 `server/agent/README.md` 与 `README.en.md`，验证两份都包含安装、迁移、启动命令

## 2. 实体与迁移

- [x] 2.1 创建四个实体（`conversation`、`turn`、`step`、`block`），验证 `typecheck` 通过且列类型、`charset`、`collation` 与文档一致
- [x] 2.2 由 agent 编写初始迁移（可用 `migration:generate` 起草后校对），验证 `up` 中的 DDL 与 `docs/design/conversation-schema.md` 逐列一致（字段、类型、唯一键、外键、级联）
- [x] 2.3 在空库执行 `migration:run`，验证四张表存在且 `SHOW CREATE TABLE` 与文档一致
- [x] 2.4 执行 `migration:revert`，验证四张表被删除；再次 `migration:run` 能恢复

## 3. 服务与自检

- [x] 3.1 创建 `main.ts` 与 `app.module.ts` 接入 TypeORM，验证 `pnpm --filter @rbs-ai/agent dev` 启动无报错
- [x] 3.2 实现 `GET /test`，验证返回 200 与 `{ "ok": true }`
- [x] 3.3 实现 `GET /test/db` 执行 `SELECT 1`，验证数据库可用时返回 200、停库后返回 5xx
- [x] 3.4 在包 README 写入迁移与启动命令，验证按文档命令可完整跑通
- [x] 3.5 在根 `package.json` 增加 `dev:agent`，验证 `pnpm dev:agent` 能启动服务并响应 `/test`

## 4. 集成验证

- [x] 4.1 从零走一遍：建库 `rbs_ai` → 复制 `.env.example` 为 `.env` → `pnpm install` → `migration:run` → `dev` → `/test` 与 `/test/db`，验证全部通过
- [x] 4.2 核对 `docs/design/conversation-schema.md` 与迁移文件一致；本变更不修改表结构，验证文档无需改动

## Workflow follow-up

- 评审通过后归档变更。
