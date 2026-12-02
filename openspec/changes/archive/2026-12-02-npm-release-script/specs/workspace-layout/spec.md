# Spec Delta

## MODIFIED Requirements

### Requirement: 根命令编排

根 `package.json` 必须（MUST）为 private，并提供编辑器开发、playground 开发、构建、类型检查、lint、测试与 `release` 的统一脚本；构建任务由 Turborepo（`turbo run build`）编排，`build:playground` 必须先完成 editor SDK 构建，再构建 playground。

#### Scenario: 首次构建 playground

- **WHEN** 在干净检出后执行 `pnpm build:playground`
- **THEN** 先产出 editor 的 `es/` 与 `types/`，再产出 playground 的静态站点

#### Scenario: 根命令覆盖全部包

- **WHEN** 执行 `pnpm lint`、`pnpm typecheck` 或 `pnpm test`
- **THEN** 对应命令覆盖 `packages/editor` 与 `apps/playground` 中适用的部分

#### Scenario: 一键发布

- **WHEN** 在根目录执行 `pnpm release`
- **THEN** 根命令完成版本、构建、CHANGELOG、commit/tag 与发布，不依赖子包内的独立发布入口

#### Scenario: 构建由 Turborepo 编排

- **WHEN** 执行 `turbo run build`
- **THEN** editor 的 SDK 先于 playground 构建，且每个包输出独立的构建状态与缓存结果

### Requirement: 依赖归属

每个 workspace 包必须（MUST）声明自身运行与构建所需的依赖；根只保留跨包共享的 lint、格式化、git hook、测试与构建编排（Turborepo）工具，不得让子包依赖未声明的根依赖完成构建。

#### Scenario: 子包独立构建

- **WHEN** 单独执行某个包的构建脚本
- **THEN** 其所需依赖均由该包或 workspace 解析获得，而不是偶然读取根 `node_modules`

#### Scenario: 根包不发布

- **WHEN** 执行发布流程
- **THEN** 根包与 `apps/playground` 都不进入 npm 发布范围
