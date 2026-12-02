# workspace-layout Specification

## Purpose
定义仓库按可部署前端应用、可部署后端服务、公共包三类组织的目录边界，以及各包通过 pnpm workspace 协作、由根命令统一编排的方式。

## Requirements

### Requirement: 三类目录边界

仓库必须（MUST）按 `apps/*`（可部署前端应用）、`server/*`（可部署后端服务）、`packages/*`（可发布或共享包）组织；编辑器源码位于 `packages/editor`，SDK 演示应用位于 `apps/playground`，`server/` 当前只保留占位说明与空的 `server/user/` 目录。

#### Scenario: workspace 识别三类目录

- **WHEN** 在仓库根目录执行 `pnpm install`
- **THEN** `packages/editor` 与 `apps/playground` 均被识别为 workspace 包，`server/` 不包含可运行包

#### Scenario: server 占位不参与构建

- **WHEN** 在根目录执行构建命令
- **THEN** 不会尝试构建 `server/` 下的服务

#### Scenario: server/user 为空占位

- **WHEN** 查看 `server/user`
- **THEN** 目录中没有 `package.json` 或服务实现，只有占位说明文件

### Requirement: workspace 内部依赖

`apps/playground` 必须（MUST）通过 `workspace:*` 依赖 `@rbs-ai/editor`，解析到本仓库的编辑器包，不得指向 npm 已发布版本或源码相对路径。

#### Scenario: playground 使用本地 editor

- **WHEN** 执行 `pnpm install`
- **THEN** playground 的 `@rbs-ai/editor` 解析为 `packages/editor` 的本地包

#### Scenario: 本地 editor 变更生效

- **WHEN** 修改 `packages/editor` 并重新构建后再构建 playground
- **THEN** playground 使用最新的本地 SDK 构建产物，而不是注册表中的已发布版本

### Requirement: 根命令编排

根 `package.json` 必须（MUST）为 private，并提供编辑器开发、playground 开发、SDK 构建、playground 构建、类型检查、lint 与测试的统一脚本；`build:playground` 必须先完成 editor SDK 构建，再构建 playground。

#### Scenario: 首次构建 playground

- **WHEN** 在干净检出后执行 `pnpm build:playground`
- **THEN** 先产出 editor 的 `es/` 与 `types/`，再产出 playground 的静态站点

#### Scenario: 根命令覆盖全部包

- **WHEN** 执行 `pnpm lint`、`pnpm typecheck` 或 `pnpm test`
- **THEN** 对应命令覆盖 `packages/editor` 与 `apps/playground` 中适用的部分

### Requirement: 依赖归属

每个 workspace 包必须（MUST）声明自身运行与构建所需的依赖；根只保留跨包共享的 lint、格式化、git hook 与测试工具，不得让子包依赖未声明的根依赖完成构建。

#### Scenario: 子包独立构建

- **WHEN** 单独执行某个包的构建脚本
- **THEN** 其所需依赖均由该包或 workspace 解析获得，而不是偶然读取根 `node_modules`

#### Scenario: 根包不发布

- **WHEN** 执行发布流程
- **THEN** 根包与 `apps/playground` 都不进入 npm 发布范围
