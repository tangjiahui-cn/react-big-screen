# Tasks

## 1. Editor SDK 画布插槽

- [x] 1.1 在 `RbsEditorProps` 新增 `pageCanvasOverlay?: React.FC | React.ReactNode`，并把该字段加入 `RbsEngineOptions` 的 `Pick`；运行 `pnpm typecheck` 确认类型通过。
- [x] 1.2 在 `RbsEngine` 构造时保存 `pageCanvasOverlay`，在 `importJSON` 渲染 `RenderEditor` 时透传；验证：`pnpm typecheck` 通过，并在代码中确认选项从 `RbsEngineOptions` 流到 `RenderEditor`。
- [x] 1.3 在 `RenderEditor` 的 `page_body_main` 内渲染插槽覆盖层，内容外包独立 `ErrorBoundary`（fallback 为空、`onError` 输出 console），未传时渲染 null；验证：`pnpm typecheck` 通过，未传插槽时 playground 行为与改动前一致。
- [x] 1.4 在 `RenderEditor/index.module.less` 给 `page_body_main` 增加 `position: relative`，处理原有无效的 `z-index: 0`，并新增覆盖层样式（`position: absolute; inset: 0; pointer-events: none`）；验证：playground 中覆盖层与画布面板同尺寸、编辑器面板不出现滚动条。
- [x] 1.5 在 `packages/editor/README.md` 与 `README.en.md` 补充 `pageCanvasOverlay` 的用法和「交互内容需自行 `pointer-events: auto`」约定；验证：README 示例与最终 API 签名一致。

## 2. Playground 接入 AI 助手

- [x] 2.1 在 `apps/playground/src/App.tsx` 改为 `new RbsEngine({ pageCanvasOverlay: <AiAssistant /> })`，移除 `.playground__stage` 下直接渲染的 `<AiAssistant />`；验证：`pnpm typecheck` 通过。
- [x] 2.2 更新 `apps/playground/README.md` 与 `README.en.md`，说明 AI 助手通过画布插槽挂载、编辑态可见、预览态不可见；验证：文档描述与代码行为一致。
- [x] 2.3 运行 `pnpm build:lib` 与 `pnpm --filter @rbs-ai/playground build`，确认 editor SDK 与 playground 构建通过。

## 3. 集成验证

- [x] 3.1 运行 `pnpm dev:playground`，确认编辑态 AI 助手圆形入口位于画布面板右下角、横向输入条宽度跟随画布面板，且不覆盖左侧菜单与右侧属性面板。
- [x] 3.2 在 playground 中确认画布点击、框选、右键菜单、滚轮缩放正常；点击或右键 AI 助手内容时不触发画布取消选中、拖动或画布右键菜单。
- [x] 3.3 切换编辑/预览模式与示例，确认预览态不显示 AI 助手、返回编辑态后恢复显示，引擎销毁重建无报错。
- [x] 3.4 临时让插槽内容抛出异常，确认编辑器菜单、画布与属性面板仍可用且 console 有错误记录；验证后移除临时改动。
- [x] 3.5 运行 `openspec validate "add-editor-canvas-overlay-slot"`，确认变更通过 OpenSpec 校验。

## Workflow follow-up

- 归档前按项目 review 要求检查最终 diff 与构建结果。
- 归档后确认 `editor-sdk` 与 `playground` 的主 specs 已合并。
