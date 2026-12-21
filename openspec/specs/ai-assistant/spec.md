# ai-assistant Specification

## Purpose
定义 AI 助手空 UI 的三种形态、交互壳、视觉规范与 SDK 构建约束；不包含任何业务逻辑。

## Requirements

### Requirement: 三态 UI 与父容器定位

AI 助手必须（MUST）提供圆形入口、横向输入条、竖向聊天框三种形态，并且全部相对宿主父容器定位，不依赖视口宽度。

#### Scenario: 圆形入口

- **WHEN** 助手处于收起状态
- **THEN** 在父容器右下角显示圆形 AI 入口，距右、下各 12px

#### Scenario: 展开横向输入条

- **WHEN** 用户点击圆形入口
- **THEN** 展开横向输入条，宽度为父容器宽度减 24px，高度 126px

#### Scenario: 展开竖向聊天框

- **WHEN** 用户点击横向输入条上的形态切换图标
- **THEN** 切换为竖向聊天框，默认 420×520，使用 fixed 定位

### Requirement: 形态切换、收起与关闭

形态切换图标必须（MUST）表示“点击后将切换到的形态”；收起只能通过下划线图标触发，点击外部或按 ESC 不得收起。

#### Scenario: 横向时的切换图标

- **WHEN** 当前为横向输入条
- **THEN** 切换图标显示为垂直矩形，点击后进入竖向聊天框

#### Scenario: 竖向时的切换图标

- **WHEN** 当前为竖向聊天框
- **THEN** 切换图标显示为水平矩形，点击后回到横向输入条

#### Scenario: 下划线收起

- **WHEN** 用户点击下划线图标
- **THEN** 助手收起为圆形入口，并保留当前横/竖形态与竖向位置尺寸

#### Scenario: 不响应外部关闭

- **WHEN** 用户点击助手外部或按 ESC
- **THEN** 助手保持展开，不收起

### Requirement: 竖向聊天框拖拽与缩放

竖向聊天框必须（MUST）支持拖标题栏全局移动和八向缩放；缩放时对边/对角固定，并受最小尺寸与视口约束。

#### Scenario: 拖标题移动

- **WHEN** 用户按住标题栏拖动
- **THEN** 聊天框在视口内全局移动，鼠标样式为拖拽状态

#### Scenario: 八向缩放

- **WHEN** 用户拖拽任一边或任一角
- **THEN** 对应方向的尺寸变化，最小 320×320，且不超出视口

#### Scenario: 状态保留

- **WHEN** 用户切换横/竖或收起再展开
- **THEN** 竖向聊天框回到上次的位置、宽度与高度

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

### Requirement: 视觉规范

UI 必须（MUST）使用雪白消息区、纯白标题栏/输入卡/示例卡，并通过边框、阴影和分隔线分层，不使用渐变。

#### Scenario: 消息区与卡片

- **WHEN** 竖向聊天框展开
- **THEN** 消息区背景为 `#FAFBFC`，输入卡与示例卡为纯白并带边框/阴影

#### Scenario: 标题栏

- **WHEN** 标题栏渲染
- **THEN** 标题为 `Assistant`，右上角两个图标与标题垂直居中

#### Scenario: 输入卡

- **WHEN** 输入框获得焦点
- **THEN** 输入卡显示蓝色边框与柔和外发光

### Requirement: SDK 构建与宿主接入

SDK 必须（MUST）使用与 `@rbs-ai/editor` 一致的 `build:lib` 命令，产出 ESM 入口、样式和类型声明，并且不依赖编辑器包；助手 SDK 自身负责 SSE 连接与 task API 调用，宿主不需要提供传输回调。

#### Scenario: 构建 SDK

- **WHEN** 执行 `build:lib`
- **THEN** 产出 `es/index.mjs`、`es/style.css` 与 `types/`

#### Scenario: 宿主引用

- **WHEN** 宿主（如 playground）通过 workspace 依赖引入 SDK
- **THEN** 可以把助手 UI 挂载到任意 `position: relative` 父容器，无需引入 `@rbs-ai/editor`

#### Scenario: 不做业务逻辑

- **WHEN** 助手 UI 挂载并交互
- **THEN** 不修改宿主页面或宿主的大屏数据；与后端的通信由助手 SDK 自己负责
