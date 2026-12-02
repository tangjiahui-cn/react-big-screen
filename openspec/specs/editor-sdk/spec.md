# editor-sdk Specification

## Purpose
定义可发布编辑器包的身份、SDK 构建产物、嵌入 API 契约与发布范围，确保 monorepo 迁移不改变使用方的运行时能力。

## Requirements

### Requirement: 包身份与导入契约

`packages/editor` 必须（MUST）以 `@rbs-ai/editor` 作为 npm 包名发布，使用方通过该 specifier 导入 `RbsEngine`、`EXAMPLE` 与类型，并通过 `@rbs-ai/editor/es/style.css` 引入 SDK 样式。

#### Scenario: 使用方导入 SDK

- **WHEN** 使用方安装 `@rbs-ai/editor` 并从该包导入 `RbsEngine`
- **THEN** 能够创建引擎并挂载编辑器，无需改动原有 SDK 调用方式

#### Scenario: 使用方引入样式

- **WHEN** 使用方导入 `@rbs-ai/editor/es/style.css`
- **THEN** 编辑器界面样式生效，且不要求使用方直接引用编辑器源码路径

### Requirement: SDK 构建产物

`packages/editor` 的 SDK 构建必须（MUST）在包根目录产出 ESM 入口 `es/index.mjs`、样式 `es/style.css` 与类型声明 `types/src/export/index.d.ts`，并将声明在 `dependencies` 中的运行时依赖保持为 external。

#### Scenario: 构建 SDK

- **WHEN** 执行 editor 的 `build:lib`
- **THEN** `es/index.mjs`、`es/style.css` 与类型声明文件均生成在 `packages/editor` 下

#### Scenario: 运行时依赖不重复打包

- **WHEN** 检查 SDK 的 ESM 产物
- **THEN** React、ReactDOM、antd、echarts 等运行时依赖由使用方提供，而不是被打进 SDK bundle

### Requirement: 嵌入 API 兼容

迁移后 `RbsEngine` 必须（MUST）保留既有公开能力：构造函数选项、`mount`、`unmount`、`importJSON`、`importJSONString`、`exportJSON`、`enableEdit`、`enablePreview`、`destroy`，以及 `startPreview` 事件。

#### Scenario: 编辑模式挂载

- **WHEN** 使用方 `mount` 后调用 `importJSON`
- **THEN** 编辑器渲染指定 JSON，并在加载完成后触发加载回调

#### Scenario: 预览模式挂载

- **WHEN** 使用方在 `importJSON` 前调用 `enablePreview`
- **THEN** 只渲染只读预览画面，不显示编辑工具

#### Scenario: 销毁引擎

- **WHEN** 使用方调用 `destroy`
- **THEN** 编辑器从宿主 DOM 卸载，并清理引擎与全局引用

### Requirement: 独立开发应用

`packages/editor` 必须（MUST）保留编辑器独立开发应用，支持本地 `dev`、`build` 与 `preview`，但该独立应用的构建产物不再作为线上部署产物。

#### Scenario: 本地启动编辑器

- **WHEN** 在根目录执行编辑器开发命令
- **THEN** 默认在 `http://localhost:11000` 启动完整编辑器，可用于本地调试

#### Scenario: 独立应用不参与部署

- **WHEN** 查看部署工作流
- **THEN** 部署产物来自 `apps/playground`，而不是编辑器独立应用的 `dist`

### Requirement: 发布范围

发布流程必须（MUST）在 `packages/editor` 内执行，只发布 `@rbs-ai/editor` 的包内容，不发布根包、`apps/playground` 或 `server/`。

#### Scenario: 发布到 npm

- **WHEN** 在根目录执行发布脚本
- **THEN** 仅 `@rbs-ai/editor` 被发布，且包内包含 README、`es/` 与 `types/`
