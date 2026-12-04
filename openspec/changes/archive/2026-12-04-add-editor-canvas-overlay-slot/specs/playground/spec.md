# Spec Delta

## MODIFIED Requirements

### Requirement: AI 助手 SDK 挂载

playground 必须（MUST）通过 workspace 依赖引入 `@rbs-ai/ai-assistant`，并通过编辑器的画布面板级浮层插槽 `pageCanvasOverlay` 挂载 AI 助手空 UI；该挂载只用于展示 SDK 可用性，不接发送、会话或画布动作。

#### Scenario: 打开 playground

- **WHEN** 访问 playground 页面
- **THEN** 页面在画布面板内渲染 AI 助手入口，并可通过 workspace 依赖使用该 SDK

#### Scenario: 不覆盖编辑器面板

- **WHEN** AI 助手渲染在画布面板插槽中
- **THEN** 助手入口位于画布面板内，不覆盖左侧菜单与右侧属性面板

#### Scenario: 编辑态可见、预览态不可见

- **WHEN** 用户切换到预览模式，或从预览返回编辑模式
- **THEN** 预览态不显示 AI 助手，编辑态恢复显示

#### Scenario: 交互仍为空壳

- **WHEN** 用户展开、切换、拖拽或缩放 AI 助手
- **THEN** UI 正常变化，但不发送消息、不读写会话状态、不修改大屏

#### Scenario: 构建顺序

- **WHEN** 构建 playground
- **THEN** 先构建 AI 助手 SDK，再构建 playground，且不新增网络请求
