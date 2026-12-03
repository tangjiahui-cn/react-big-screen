# Proposal

## Why

当前仓库是单包结构：可发布的 SDK、编辑器独立应用、构建脚本与发布配置全部混在同一个 package 中，新增 `playground` 应用后会进一步放大耦合，也无法区分“可部署应用”和“可发布包”。迁移到 pnpm monorepo，可以在新增 SDK 演示应用的同时，把编辑器源码、构建产物与部署产物的边界固定下来。

## What Changes

- 根目录改为 private pnpm workspace，工作区覆盖 `apps/*`、`server/*`、`packages/*`，根 `package.json` 只保留共享工具链与编排脚本。
- 现有编辑器项目整体迁入 `packages/editor`，包名由 `react-big-screen` 改为 `@rbs-ai/editor`（**BREAKING**，npm 包名与使用方 import 路径同步变更）。
- `packages/editor` 继续同时提供：编辑器独立开发应用（本地 `dev` / `build` / `preview`，产物不再上线）、ESM SDK（`es/`、`types/`、`es/style.css`）。
- 新增 `apps/playground`（private）：通过 workspace 依赖消费 `@rbs-ai/editor` 的构建产物，演示编辑/预览模式切换、示例 JSON 导入、SDK 挂载与销毁。
- 新增 `server/` 分类占位：保留 `server/README.md` 说明，并预留空的 `server/user/` 目录（`README.md` 占位），暂不引入后端服务实现。
- 根脚本统一编排各子包：安装、开发、构建、类型检查、lint、测试、SDK 发布；构建 playground 前先构建 editor SDK。
- GitHub Pages 部署改为只发布 `apps/playground` 的构建产物（**BREAKING**，线上编辑器独立应用由 playground 取代）；移除阿里云与日本服务器的 SSH 部署步骤。
- 同步修改构建配置路径、忽略清单、husky 钩子、README / README.en / AGENTS.md 中的目录结构与命令说明。

## Capabilities

### New Capabilities

- `workspace-layout`: monorepo 的目录分类、workspace 包解析、依赖归属与根命令编排。
- `editor-sdk`: `@rbs-ai/editor` 的包标识、SDK 构建产物与对外 API 契约。
- `playground`: 基于 SDK 的演示应用行为，以及仅通过 GitHub Pages 发布的部署方式。

### Modified Capabilities

无。当前 `openspec/specs/` 为空，本次不修改已有能力。

## Impact

- 代码位置：`src/`、`config/`、`public/`、`index.html`、`typings.d.ts`、`vite.config.ts`、`tsconfig.json` 迁入 `packages/editor`；根 `scripts/` 保留 git hook 与发布脚本；新增 `apps/playground` 与 `server/`（含空的 `server/user/`）占位。
- 配置：`pnpm-workspace.yaml`、根 `package.json`、`.gitignore`、`.eslintignore`、`.prettierignore`、husky 钩子、`vitest.config.mts`。
- 对外契约：npm 包名与 import specifier 变更；`RbsEngine`、`RenderEditor`、`RenderPreview` 等运行时 API 保持不变。
- 部署：`.github/workflows/docs.yml` 改为构建并发布 playground；删除两个 SSH 部署步骤及相关 secrets 引用。
- 文档：根 README、README.en、AGENTS.md 的安装方式、目录树、命令与 demo 说明。
- 依赖：editor 的运行时依赖迁入 `packages/editor`，playground 声明 React/antd 与 workspace 依赖，根保留共享 lint / format / test / git-hook 工具。
