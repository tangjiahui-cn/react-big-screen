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

### Requirement: 画布面板级浮层插槽

`@rbs-ai/editor` 必须（MUST）允许宿主通过 `RbsEngine` 构造选项 `pageCanvasOverlay` 传入画布面板级浮层；浮层只在编辑态渲染在画布面板内，不进入预览、不写入 JSON、不随画布缩放或平移。

#### Scenario: 传入浮层

- **WHEN** 宿主使用 `new RbsEngine({ pageCanvasOverlay: <MyOverlay /> })` 并完成 `mount` 与 `importJSON`
- **THEN** `<MyOverlay />` 渲染在画布面板内，并覆盖该面板区域

#### Scenario: 不传浮层

- **WHEN** 宿主未提供 `pageCanvasOverlay`
- **THEN** 编辑器渲染结果与改动前一致，画布交互不受影响

#### Scenario: 缩放与平移画布

- **WHEN** 用户缩放或平移画布
- **THEN** 浮层保持相对画布面板固定，不随画布缩放或平移

#### Scenario: 预览与 JSON

- **WHEN** 引擎以预览模式渲染，或宿主导出、导入大屏 JSON
- **THEN** 浮层不出现在预览画面中，也不写入大屏 JSON

### Requirement: 浮层插槽的交互与故障隔离

浮层插槽必须（MUST）默认不拦截画布交互，浮层内的点击与右键不得触发画布的取消选中、拖动或右键菜单；浮层渲染异常不得影响编辑器主体。

#### Scenario: 画布交互穿透

- **WHEN** 用户点击或右键浮层覆盖范围内没有交互内容的区域
- **THEN** 事件透传到画布，画布保持原有的点击、框选与右键菜单行为

#### Scenario: 浮层内容交互

- **WHEN** 用户点击或右键浮层内实际可交互的内容
- **THEN** 只触发浮层自身行为，不取消画布选中、不触发画布拖动或画布右键菜单

#### Scenario: 浮层异常隔离

- **WHEN** 浮层内容在渲染时抛出异常
- **THEN** 编辑器画布、菜单与属性面板仍可正常使用，异常不会替换整个编辑器界面
