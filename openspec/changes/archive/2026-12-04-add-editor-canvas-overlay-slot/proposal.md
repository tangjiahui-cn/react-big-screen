# Proposal

## Why

编辑器目前没有「画布面板级」的扩展点，宿主想在画布区域内放自定义 UI（如 AI 助手入口、浮动工具条）只能挂在编辑器外层容器，结果会覆盖左侧菜单、右侧属性面板，也无法与画布面板的尺寸联动。playground 的 AI 助手正是这种情况：它挂在 `.playground__stage` 上，定位基准是整个 stage，而不是画布面板。

同时，把宿主 UI 直接塞进 `Editor` 组件内部也不安全：`Editor` 在 `.editor` 上注册了原生右键菜单监听，根节点还有「点击取消选中」的行为，第三方 UI 会继承这些画布交互。

## What Changes

- `@rbs-ai/editor` 新增画布面板级浮层插槽 `pageCanvasOverlay`：
  - 类型为 `React.FC | React.ReactNode`，通过 `new RbsEngine({ pageCanvasOverlay })` 在创建时静态传入。
  - 渲染在 `RenderEditor` 的画布面板容器内、`<Editor />` 的兄弟位置，不进入 `Editor` 内部。
  - 覆盖层铺满画布面板，默认 `pointer-events: none`，交互内容自行启用指针事件。
  - 只在编辑态存在，不进入预览、不写入 JSON、不随画布缩放/平移。
  - 用独立 `ErrorBoundary` 隔离插槽内容异常，避免宿主 UI 报错导致整个编辑器变成错误页。
- `apps/playground` 改为通过该插槽挂载 AI 助手：
  - `new RbsEngine({ pageCanvasOverlay: <AiAssistant /> })`。
  - 移除 `.playground__stage` 下直接渲染的 `<AiAssistant />`。
  - AI 助手只在编辑态显示；预览态不显示。
- 同步补充 editor / playground 的 README（中英双份）中的插槽说明。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `editor-sdk`: 新增「画布面板级浮层插槽」需求，扩展 `RbsEngine` 的嵌入 API 与编辑态渲染契约。
- `playground`: 修改「AI 助手 SDK 挂载」需求，改为通过编辑器画布插槽挂载，并明确编辑态可见、预览态不可见。

## Impact

- `packages/editor/src/export/index.tsx`：`RbsEngineOptions` 增加 `pageCanvasOverlay` 并在 `importJSON` 渲染时透传。
- `packages/editor/src/export/components/RenderEditor/index.tsx` 与 `index.module.less`：画布面板容器增加定位上下文，渲染插槽覆盖层与独立错误边界。
- `apps/playground/src/App.tsx`：改用插槽挂载 AI 助手，移除 stage 级挂载。
- 文档：`packages/editor/README.md`、`packages/editor/README.en.md`、`apps/playground/README.md`、`apps/playground/README.en.md`。
- 不修改 `apps/ai-assistant` 的 UI 与 SDK 契约；竖向聊天框仍为 `position: fixed`，可浮出画布面板。
- 无新增依赖、无网络请求、无后端改动。
