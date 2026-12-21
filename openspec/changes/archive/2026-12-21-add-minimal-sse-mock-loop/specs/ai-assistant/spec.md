# Spec Delta

## MODIFIED Requirements

### Requirement: 空态与输入区

竖向聊天框必须（MUST）展示空态欢迎区和底部输入卡；示例问题只填入输入框。输入区提供发送和停止操作入口；发送时助手自己立即展示用户输入、通过 HTTP 发起任务，并通过自身 SSE 连接接收流式文本；停止时助手自己提交停止请求。助手不得修改宿主页面。

#### Scenario: 空态展示

- **WHEN** 竖向聊天框首次展开
- **THEN** 显示欢迎语、说明文案和“试试这样问”示例

#### Scenario: 点击示例

- **WHEN** 用户点击任一示例问题
- **THEN** 示例文案填入输入框，不发送消息

#### Scenario: 点击发送

- **WHEN** 用户在输入框输入非空文本并提交
- **THEN** 用户输入立即出现在对话区域，助手调用 `POST /task/start` 并接收该任务的 `agent_text`

#### Scenario: 触发停止

- **WHEN** 当前任务运行中且用户触发停止操作
- **THEN** 助手使用当前 `taskId` 调用 `POST /task/stop`，不再追加该任务文本

### Requirement: SDK 构建与宿主接入

SDK 必须（MUST）使用与 `@rbs-ai/editor` 一致的 `build:lib` 命令，产出 ESM 入口、样式和类型声明，并且不依赖编辑器包；助手 SDK 自身负责 SSE 连接与 task API 调用，宿主不需要提供传输回调。

#### Scenario: 构建 SDK

- **WHEN** 执行 `build:lib`
- **THEN** 产出 `es/index.mjs`、`es/style.css` 与 `types/`

#### Scenario: 宿主引用

- **WHEN** 宿主（如 playground）通过 workspace 依赖引入 SDK
- **THEN** 可以把助手挂载到任意 `position: relative` 父容器，无需引入 `@rbs-ai/editor`

#### Scenario: 不做业务逻辑

- **WHEN** 助手 UI 挂载并交互
- **THEN** 不修改宿主页面或宿主的大屏数据；与后端的通信由助手 SDK 自己负责
