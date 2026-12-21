# assistant-streaming Specification

## Purpose

定义 AI 助手最小端到端流式链路：用户提交任务后，由后端 MOCK 持续产出文本，通过唯一浏览器 SSE 连接增量显示，并可停止当前任务。

## Requirements

### Requirement: 流式事件协议

系统必须（MUST）用 `AgentEvent` 表示通过 SSE 推送的事件；本轮唯一事件类型为 `agent_text`，其 `payload` 是本次新增的文本片段，而不是完整文本。

#### Scenario: 推送文本增量

- **WHEN** 后端产生一组文本片段 `"销售"`、`"额"`
- **THEN** SSE 依次推送 `{ "type": "agent_text", "payload": "销售" }` 与 `{ "type": "agent_text", "payload": "额" }`

#### Scenario: SSE 事件不套 HTTP 响应外壳

- **WHEN** 浏览器收到 `agent_text` 事件
- **THEN** 该事件的顶层字段只有 `type` 与 `payload`，不包含 `success`、`errorMsg` 或 `data`

### Requirement: 浏览器 SSE 信道

系统必须（MUST）提供 `GET /sse/events?channel=<channel>`；服务端按 channel 分组 SSE 连接，只向任务所属 channel 的当前连接广播该任务的 `agent_text`。同一 channel 的多个连接都收到相同事件，不同 channel 的连接互不接收；本轮前端固定传 `channel=0`。SSE 连接生命周期与任务生命周期分别管理。

#### Scenario: 浏览器建立连接

- **WHEN** 页面打开并请求 `GET /sse/events?channel=0`
- **THEN** 服务端把该连接登记到 channel `0` 下并保持打开，供后续任务输出使用

#### Scenario: 同一 channel 广播

- **WHEN** 同一 channel `0` 下有两个 SSE 连接，后端产生一条属于 channel `0` 的 `agent_text`
- **THEN** 两个连接都收到相同事件

#### Scenario: 不同 channel 隔离

- **WHEN** channel `0` 与 channel `1` 各有一个 SSE 连接，后端产生一条属于 channel `0` 的 `agent_text`
- **THEN** channel `0` 的连接收到该事件，channel `1` 的连接收不到

#### Scenario: 停止任务不关闭 SSE

- **WHEN** 属于 channel `0` 的运行中任务被停止
- **THEN** channel `0` 不再收到该任务的新事件，但该连接保持打开，可接收后续任务输出

### Requirement: 任务启停

系统必须（MUST）提供 `POST /task/start` 与 `POST /task/stop`；启动请求接收 `{ input, channel }`，创建并运行一个归属于该 channel 的 MOCK 任务并立即返回任务标识，MOCK 只向该 channel 输出直到被停止；同一时间整个后端只允许一个运行中的任务。

#### Scenario: 启动任务

- **WHEN** 前端向 `POST /task/start` 提交 `{ "input": "生成销售大屏", "channel": "0" }`
- **THEN** 接口立即返回 `success: true` 及 `data.taskId`，并在后台向 channel `0` 产生 `agent_text`

#### Scenario: 重复启动

- **WHEN** 已有一个运行中的任务时再次调用 `POST /task/start`
- **THEN** 新任务不启动，接口返回 `success: false`、非空 `errorMsg` 与 `data: null`

#### Scenario: 停止任务

- **WHEN** 前端用当前 `taskId` 调用 `POST /task/stop`
- **THEN** 对应 MOCK 停止，接口返回 `success: true` 与 `data.stopped: true`

#### Scenario: 重复停止

- **WHEN** 对已停止或不存在于当前任务中的 `taskId` 再次调用 `POST /task/stop`
- **THEN** 接口返回 `success: true` 与 `data.stopped: false`，不产生副作用

### Requirement: 通用 HTTP 响应

所有 task HTTP 接口必须（MUST）使用统一响应结构：`success: boolean`、`errorMsg: string`、`data`；成功时 `errorMsg` 为空字符串，失败时 `data` 为 `null`。

#### Scenario: 成功响应

- **WHEN** task 接口成功完成
- **THEN** 响应为 `{ "success": true, "errorMsg": "", "data": ... }`

#### Scenario: 失败响应

- **WHEN** task 接口因业务原因拒绝请求
- **THEN** 响应为 `{ "success": false, "errorMsg": "非空错误信息", "data": null }`

### Requirement: 前端流式展示

前端必须（MUST）在用户输入并回车时立即显示自己的输入并调用任务启动接口；本轮建立 SSE 连接与发起任务时固定传 `channel=0`；收到 `agent_text` 后把文本增量追加到助手展示文本，并能通过停止操作结束当前 MOCK 任务。上述连接与请求由 AI 助手 SDK 自身负责，不由 playground 宿主实现。

#### Scenario: 用户回车启动

- **WHEN** 用户在输入框输入非空文本并按回车
- **THEN** 该文本立即出现在对话区域，同时前端调用 `POST /task/start` 并提交 `channel: "0"`

#### Scenario: 连接与任务使用同一个 channel

- **WHEN** 前端建立 SSE 连接和发起任务
- **THEN** 连接 URL 与 `/task/start` 请求体都使用固定的 `channel=0`

#### Scenario: 通信由助手 SDK 负责

- **WHEN** 宿主只挂载 `AiAssistant` 且不提供连接或任务回调
- **THEN** 助手自行建立一条 `/sse/events?channel=0` 连接并发起、停止任务

#### Scenario: 增量显示

- **WHEN** 前端依次收到 `agent_text` 的 `payload` 为 `"销售"` 和 `"额"`
- **THEN** 助手展示文本依次变为 `"销售"` 和 `"销售额"`

#### Scenario: 停止后再次启动

- **WHEN** 用户调用停止操作后再次提交新的输入
- **THEN** 旧任务不再追加文本，新任务开始输出

#### Scenario: 不引入对话数据结构

- **WHEN** 前端展示本次任务
- **THEN** 只保存展示文本与当前 `taskId`，不创建 conversation、turn、step 或 block 状态
