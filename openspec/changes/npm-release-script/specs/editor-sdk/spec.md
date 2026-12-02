# Spec Delta

## MODIFIED Requirements

### Requirement: SDK 构建产物

`packages/editor` 的 `build` 必须（MUST）在包根目录产出 ESM 入口 `es/index.mjs`、样式 `es/style.css` 与类型声明 `types/src/export/index.d.ts`，并将声明在 `dependencies` 中的运行时依赖保持为 external；`build:lib` 保留为等价别名。

#### Scenario: 构建 SDK

- **WHEN** 执行 editor 的 `build`
- **THEN** `es/index.mjs`、`es/style.css` 与类型声明文件均生成在 `packages/editor` 下

#### Scenario: build:lib 等价

- **WHEN** 执行 editor 的 `build:lib`
- **THEN** 生成与 `build` 相同的 SDK 产物

#### Scenario: 运行时依赖不重复打包

- **WHEN** 检查 SDK 的 ESM 产物
- **THEN** React、ReactDOM、antd、echarts 等运行时依赖由使用方提供，而不是被打进 SDK bundle

### Requirement: 独立开发应用

`packages/editor` 必须（MUST）保留编辑器独立开发应用，支持本地 `dev`、`build:app` 与 `preview`；根 `pnpm build` 指向 `build:app`，独立应用的构建产物不再作为线上部署产物。

#### Scenario: 本地启动编辑器

- **WHEN** 在根目录执行编辑器开发命令
- **THEN** 默认在 `http://localhost:11000` 启动完整编辑器，可用于本地调试

#### Scenario: 构建独立应用

- **WHEN** 在根目录执行 `pnpm build`，或执行 editor 的 `build:app`
- **THEN** 生成编辑器独立应用的 `dist`，不影响 SDK 的 `es` 与 `types`

#### Scenario: 独立应用不参与部署

- **WHEN** 查看部署工作流
- **THEN** 部署产物来自 `apps/playground`，而不是编辑器独立应用的 `dist`

### Requirement: 发布范围

发布流程必须（MUST）在仓库根目录执行，发布所有 `private === false` 的 workspace 包；当前只有 `@rbs-ai/editor` 满足条件，根包、`apps/playground` 与 `server/` 不进入发布范围。

#### Scenario: 发布到 npm

- **WHEN** 在根目录执行 `pnpm release`
- **THEN** 仅 `private === false` 的包被发布，`@rbs-ai/editor` 的包内容包含 README、`es/` 与 `types/`

#### Scenario: private 包只同步版本

- **WHEN** `apps/playground` 保持 `private: true`
- **THEN** 它跟随锁步版本更新，但不进入 npm 发布清单
