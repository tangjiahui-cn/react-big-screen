# Design

## Context

当前仓库已有 `packages/editor`（编辑器 SDK）与 `apps/playground`（SDK 演示宿主）的双入口先例：一个包同时提供本地调试应用和 `es/` + `types/` 的 ESM 产物。新的 AI 助手需要复用同样的分发方式，但 UI 是独立的薄壳，不依赖编辑器包。

本轮只做 UI 空壳与 SDK 接入，不引入后端、会话状态或画布操作。参考 `proposal.md` 与 `specs/ai-assistant/spec.md`。

## Goals / Non-Goals

**Goals:**

- 在 `apps/ai-assistant` 内同时跑通本地调试页和可被 playground 引用的 ESM SDK。
- 三个 UI 形态与全部交互壳（切换、收起、拖拽、八向缩放）可独立运行。
- 构建命令与 `@rbs-ai/editor` 一致，便于后续发布和复用。
- 不依赖 `@rbs-ai/editor`，宿主只需提供一个 `position: relative` 的父容器。

**Non-Goals:**

- 不接后端 agent、不发送消息、不生成组件、不修改画布。
- 不做 iframe、鉴权、持久化、真实会话状态机。
- 不做多组件库对比；只实现一套 UI 的三种形态。

## Decisions

### 1. 单包双入口，放在 `apps/ai-assistant`

沿用 editor 的模式：`src/main.tsx` 作为本地调试入口，`src/export/index.tsx` 作为 SDK 入口，`config/vite.buildESM.ts` 产出 `es/` 与 `types/`。相比拆成 `apps/` + `packages/` 两个包，先单包可以少一套依赖和脚本；包保持 `private: true`，暂不进入发布范围，后续需要 npm 发布时再拆出 `packages/ai-assistant`。

### 2. 构建命令与 editor 对齐

`package.json` 提供：

- `build`: `pnpm build:lib`
- `build:lib`: `pnpm build:esm`
- `build:esm`: `tsc -b && cross-env LIB_MODE=1 vite build -c ./config/vite.buildESM.ts`

Vite lib 模式输出 `es/index.mjs` 与 `es/style.css`，`vite-plugin-dts` 输出 `types/`。React 与 ReactDOM 作为 external，避免宿主出现第二份 React。UI 壳使用普通 CSS + 内联 SVG 图标，不引入 antd，避免 antd 4 的全局样式污染宿主；技术栈仍是 React 18 + TS + Vite 5。

### 3. UI 只保留本地视图状态

组件内部只有 `mode: "closed" | "horizontal" | "vertical"`、竖向位置/宽/高这三组 UI 状态，不持有消息、会话或业务状态。竖向位置/尺寸通过 CSS 变量写入根节点，拖动/缩放只更新变量；父容器变化时用 `ResizeObserver` 重算横向宽度并约束竖向位置。状态只在当前页面生命周期内保留，刷新后重置。

### 4. SDK 出口：React 组件 + 命令式 mount

`src/export/index.tsx` 同时导出：

- `AiAssistant` React 组件：接收宿主父容器、可选初始形态。
- `mountAssistant(el, options)`：在父容器内创建根节点并渲染，返回 `{ destroy }`。

组件根使用 `position: absolute; inset: 0; pointer-events: none`，圆形入口与横向输入条相对父容器定位；竖向聊天框使用 `position: fixed`。宿主需要保证父容器为 `position: relative`，playground 的宿主容器满足该条件。

### 5. playground 侧只做最小挂载验证

`apps/playground` 增加 `@rbs-ai/ai-assistant` 的 workspace 依赖，在编辑器宿主外层加一个相对定位容器，并挂载助手。挂载只验证 UI 与服务端无关的交互，不接发送、会话或画布动作。

构建顺序：

- `dev:playground`：先构建 editor SDK，再构建 assistant SDK，最后启动 playground。
- `build:playground`：通过 turbo 的 `^build` 依赖，playground 构建前先构建 assistant 的 `build`。

### 6. 根级接入

增加 `dev:ai` 与统一的 `build:lib`（editor + assistant）；`typecheck` 覆盖 assistant SDK；`turbo` 的 build 输出包含 `es/`、`types/`、`dist/`。新增包的 README / README.en.md 按仓库约定补齐。

## Risks / Trade-offs

- [宿主父容器没有 `position: relative`] → 在 README 中明确要求；playground 示例提供正确容器，必要时在开发态给出提示。
- [竖向 `fixed` 与编辑器浮层/z-index 冲突] → 助手使用独立高层级；竖向默认出现在父容器右下角，用户可拖动。
- [不引入 antd 与现有视觉体系略有差异] → UI 壳以设计稿为准，保持低饱和、纯白卡片；若后续需要表单控件再按需引入 antd。
- [playground 公开演示里出现无法发送的空壳] → 这是本轮的明确范围；在 README 与演示文案中标注“UI 空壳，未接逻辑”。
- [构建顺序遗漏导致 playground 引用旧 SDK] → 在根脚本与 turbo 依赖中固定顺序，并在 CI/typecheck 中先构建 assistant SDK。

## Migration Plan

1. 新增 `apps/ai-assistant` 包与构建配置。
2. 在 `apps/playground` 增加依赖和挂载入口。
3. 更新根脚本、typecheck、turbo 与文档。
4. 回滚时移除 playground 依赖/挂载与根脚本，包目录可整体删除，不影响 editor。

## Open Questions

- 无。
