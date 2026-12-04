# Proposal

## Why

项目准备给大屏编辑器增加 AI 助手，但在接入后端与真实业务之前，需要先把 UI 形态和 SDK 分发方式定下来。先做一个空壳项目和可被 playground 引用的 SDK，可以在不写业务逻辑的前提下验证三态 UI、父容器定位和调用方接入成本。

## What Changes

- 新增 `apps/ai-assistant` 空白项目：
  - 本地调试入口 `src/main.tsx`。
  - SDK 入口 `src/export/index.tsx`。
  - 构建命令与 `@rbs-ai/editor` 一致：`build:lib`（等价别名 `build:esm`，`build` 指向 `build:lib`），产出 `es/index.mjs`、`es/style.css` 与 `types/`。
  - 包先保持 `private: true`，仅在 workspace 内使用。
- 实现 AI 助手的三态空 UI：
  - 圆形 AI 图标（父容器右下角 12px）。
  - 横向输入条（宽度 = 父容器宽度 - 24px，高 126px）。
  - 竖向聊天框（默认 420×520，fixed，可拖标题移动、八向缩放）。
- 交互壳：横向/竖向切换、收起、拖拽、缩放、空态示例、消息区与输入卡视觉；全部不接业务逻辑。
- `apps/playground` 增加 `@rbs-ai/ai-assistant` workspace 依赖，并加一个最小挂载验证：能渲染 AI 助手 UI 即可，不接发送、会话或画布动作。
- 根级脚本、`typecheck`、构建顺序与文档补齐；不修改 `@rbs-ai/editor`。

## Capabilities

### New Capabilities

- `ai-assistant`: AI 助手的空 UI 形态、交互壳、视觉规范、SDK 入口与 `build:lib` 构建产物。

### Modified Capabilities

- `playground`: 增加通过 workspace 依赖挂载 AI 助手 SDK 的最小验证，明确不接业务逻辑。

## Impact

- 新增 `apps/ai-assistant`（包、调试页、SDK、样式、README）。
- 修改 `apps/playground` 的依赖与挂载入口。
- 修改根 `package.json`、`turbo.json`、`typecheck` 等脚本。
- 不涉及 `@rbs-ai/editor` 的运行时行为，不新增后端、网络请求或画布操作。
