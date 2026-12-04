# Spec Delta

## ADDED Requirements

### Requirement: AI 助手 SDK 挂载

playground 必须（MUST）通过 workspace 依赖引入 `@rbs-ai/ai-assistant`，在页面中挂载 AI 助手空 UI；该挂载只用于展示 SDK 可用性，不接发送、会话或画布动作。

#### Scenario: 打开 playground

- **WHEN** 访问 playground 页面
- **THEN** 页面渲染 AI 助手入口，并可通过 workspace 依赖使用该 SDK

#### Scenario: 交互仍为空壳

- **WHEN** 用户展开、切换、拖拽或缩放 AI 助手
- **THEN** UI 正常变化，但不发送消息、不读写会话状态、不修改大屏

#### Scenario: 构建顺序

- **WHEN** 构建 playground
- **THEN** 先构建 AI 助手 SDK，再构建 playground，且不新增网络请求
