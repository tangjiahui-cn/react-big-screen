# Design

## Context

见 `proposal.md`。当前编辑态渲染链是 `RbsEngine` → `RenderEditor` → `page_body_main` → `Editor`。`Editor` 在 `.editor` 上注册了原生 `contextmenu` 监听（画布右键菜单），根节点 `onMouseDown` 会取消全部选中；画布内容由 `InfiniteContainer` 缩放/平移，组件节点渲染在其中的 `PageContainer` 白板上。

AI 助手目前在 playground 的 `.playground__stage` 下作为编辑器宿主的兄弟节点渲染，定位基准是整个 stage，因此会覆盖左侧菜单、右侧属性面板和调试面板。

## Goals / Non-Goals

**Goals:**

- 在编辑态提供画布面板级浮层插槽，内容不随画布缩放/平移。
- 宿主 UI 与画布交互隔离，不继承画布的右键菜单和取消选中行为。
- 宿主 UI 异常不拖垮编辑器主体。
- playground 通过该插槽挂载 AI 助手，替换 stage 级挂载。

**Non-Goals:**

- 不做运行时插槽注册/更新，不新增 engine 级注册表。
- 不做画布坐标内（随缩放平移）的内容插槽。
- 不改 `apps/ai-assistant` 的 UI、定位策略和 SDK 契约。
- 不给预览态提供 AI 助手挂载点。
- 不把竖向聊天框限制在画布面板内。

## Decisions

### 1. 插槽放在 `RenderEditor` 的画布面板容器，而不是 `Editor` 内部

`pageCanvasOverlay` 在 `page_body_main` 内、作为 `<Editor />` 的兄弟节点渲染，并给 `page_body_main` 增加 `position: relative` 作为定位上下文。

理由：`Editor` 的 `.editor` 上有原生 `contextmenu` 监听；React 18 合成事件在 root container 上派发，slot 内容里的 `e.stopPropagation()` 无法阻止更早触发的 `.editor` 原生监听。放在 `.editor` 外面可以天然避免右键菜单、取消选中、拖动等画布行为被宿主 UI 继承，也不需要跨组件加原生事件守卫。

同时把 `page_body_main` 现有的 `z-index: 0` 改为 `auto`（或移除）：该声明在 `position: static` 下本来无效，加上 `position: relative` 后会激活并创建层叠上下文，可能把 AI 助手的 `position: fixed` 竖向聊天框关进面板级层叠上下文，也改变它与左右面板的绘制顺序。

备选方案：

- 放进 `Editor` 内部，用原生监听守卫右键：需要把画布交互知识泄漏给插槽层，后续新增画布监听还要同步维护，放弃。
- 用 portal 把宿主已有的 React 树渲染进插槽：需要额外的运行时插槽目标引用，API 变重，放弃。

### 2. API 形态与现有 slot 保持一致

`RbsEditorProps` 新增 `pageCanvasOverlay?: React.FC | React.ReactNode`，`RbsEngineOptions` 通过 `Pick` 暴露同名选项，`RbsEngine` 构造时保存、`importJSON` 渲染 `RenderEditor` 时透传。内容在创建时静态传入，不提供挂载后更新能力。

理由：与 `pageLogo`、`pageToolBar`、`pageFooter` 的既有模式一致，宿主心智和实现成本最低。AI 助手自带内部状态，静态传入已满足需求。

备选方案：

- engine 级注册表 `engine.slot.register(...)`：支持动态增删，但增加一层概念和生命周期，当前没有第二个使用方，放弃。
- 只接受 `ReactNode`：函数组件无法以组件身份传入，和现有 slot 类型不一致，放弃。

### 3. 覆盖层默认 `pointer-events: none`，内容自行启用

插槽层铺满画布面板，`position: absolute; inset: 0; pointer-events: none`，不设 `z-index`，靠 DOM 顺序位于 `<Editor />` 之上。交互内容必须自己设置 `pointer-events: auto`。

理由：保证默认情况下画布点击、框选、滚轮缩放仍然穿透；AI 助手现有的 `.rbs-ai-root` 本身就是 `pointer-events: none` + 局部 `auto`，可以直接复用。覆盖层不设 `z-index` 也能避免创建局部层叠上下文，让竖向 `fixed` 聊天框继续参与外层层叠。

备选方案：

- 覆盖层 `pointer-events: auto` 再按区域放开：会挡住画布，放弃。
- 给覆盖层设高 `z-index`：会让 AI 助手的 `fixed` 聊天框被限制在该层叠上下文内，放弃。

### 4. 仅编辑态渲染

插槽只在 `RenderEditor` 渲染，`RenderPreview` 不增加对应 prop。playground 传入的 AI 助手在预览态自然不出现。

理由：AI 助手是编辑工具；预览应保持纯净，避免宿主 UI 进入预览画面。用户在探索阶段确认「只在编辑态显示」。

### 5. 独立错误边界

插槽内容外包一层 `ErrorBoundary`，`fallback` 返回 `null`，`onError` 输出 `console.error`。

理由：`RenderEditor` 已有一个包住整个 `page_body` 的错误边界；如果宿主 UI 抛错被外层接住，会替换整个编辑器 body，用户丢失画布。独立边界把故障限制在插槽内。

### 6. playground 接入方式

`new RbsEngine({ pageCanvasOverlay: <AiAssistant /> })`，移除 `.playground__stage` 下的 `<AiAssistant />`。

AI 助手从 playground 的 React 树搬进 engine 的 React root，`mode` / `example` 切换重建 `RbsEngine` 时助手会重新挂载，内部展开状态、竖向位置等会重置。空壳阶段接受该行为；等助手承载会话状态时再评估是否要把状态提升到宿主。

## Risks / Trade-offs

- [竖向聊天框是 `position: fixed`] → 它可以拖出画布面板、覆盖其他区域；这是 AI 助手既有的交互设计，本次不改。若后续要求限制在面板内，需要单独改助手定位策略。
- [覆盖层默认不接收指针事件] → 宿主内容忘记设置 `pointer-events: auto` 时点击无效；在 editor README 的插槽说明里明确该契约。
- [AI 助手状态随引擎重建重置] → 空壳阶段可接受；若后续需要跨模式保留，需要把状态提升到 playground 或提供外部 store。
- [`page_body_main` 的 `overflow: auto` + 绝对定位覆盖层] → 理论上可能出现滚动条或覆盖层位移；实现后用 playground 验证编辑器面板无滚动、覆盖层与面板同尺寸。
- [插槽层不设 `z-index` 时，画布定位线等带 `z-index` 的元素可能盖住浮层局部] → 定位线只有 8px 文字且 `pointer-events: none`，不影响交互；实现后目视确认，必要时再调整层级。
- [独立错误边界吞掉异常] → `onError` 输出 console，保留排查线索。

## Migration Plan

1. 先加 editor 侧插槽（纯增量 API，不传时行为不变）。
2. 再把 playground 的 AI 助手从 stage 挂载切换到插槽。
3. 回滚时移除 playground 的 `pageCanvasOverlay` 传参并恢复 stage 挂载即可；editor 侧新增 prop 可保留。

## Open Questions

无。
