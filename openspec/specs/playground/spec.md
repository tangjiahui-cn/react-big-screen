# playground Specification

## Purpose
定义 `apps/playground` 作为 SDK 演示应用的挂载、模式切换与示例导入行为，以及它作为唯一线上部署产物的发布方式。

## Requirements

### Requirement: SDK 挂载与生命周期

playground 必须（MUST）通过 workspace 依赖使用 `@rbs-ai/editor`，在全屏宿主容器中挂载编辑器，并在组件卸载或重建时销毁旧引擎实例。

#### Scenario: 打开 playground

- **WHEN** 访问 playground 页面
- **THEN** 整页渲染编辑器界面并加载默认示例大屏

#### Scenario: 卸载清理

- **WHEN** playground 组件卸载或按新模式重建引擎
- **THEN** 旧引擎被 `destroy`，页面不残留旧编辑器 DOM 或全局引擎引用

### Requirement: 编辑与预览切换

playground 必须（MUST）提供界面在编辑模式与预览模式之间切换，切换时保留当前大屏 JSON；编辑器工具栏触发 `startPreview` 时也必须进入预览模式。

#### Scenario: 切换到预览

- **WHEN** 用户点击 playground 的预览入口
- **THEN** 以当前 JSON 渲染只读预览画面，不刷新页面

#### Scenario: 从预览返回编辑

- **WHEN** 用户在预览状态下点击编辑入口
- **THEN** 以同一份 JSON 重新挂载编辑模式，内容可继续编辑

#### Scenario: 编辑器触发预览

- **WHEN** 编辑器工具栏发出 `startPreview` 事件
- **THEN** playground 切换到预览模式并展示当前画布

### Requirement: 示例导入

playground 必须（MUST）允许用户从 SDK 导出的内置示例中选择并加载大屏 JSON。

#### Scenario: 加载内置示例

- **WHEN** 用户选择 `classic` 或 `multiple-components-interactive` 示例
- **THEN** 编辑器画布加载对应示例内容

#### Scenario: 切换示例

- **WHEN** 用户在当前示例基础上选择另一个示例
- **THEN** 当前画布被新示例替换，且无需刷新页面

### Requirement: GitHub Pages 部署

playground 必须（MUST）是仓库唯一的线上部署产物；GitHub Actions 在 `release` 分支推送时构建 editor SDK 与 playground，并将 `apps/playground/dist` 发布到 GitHub Pages，不得保留远程服务器 SSH 部署。

#### Scenario: 发布分支部署

- **WHEN** 向 `release` 分支推送
- **THEN** 工作流先构建 `@rbs-ai/editor` 的 SDK，再构建 playground 并部署其静态产物

#### Scenario: 子路径访问

- **WHEN** GitHub Pages 在仓库子路径下提供 playground
- **THEN** 页面资源使用相对路径加载，直接访问或刷新站点无需服务端路由回退

#### Scenario: 仅构建不部署

- **WHEN** 针对 `release` 分支发起 Pull Request
- **THEN** 工作流只验证构建，不执行 Pages 部署

#### Scenario: 不再支持远程服务器

- **WHEN** 查看部署工作流
- **THEN** 不存在阿里云或日本服务器的 SSH 部署步骤

### Requirement: 调试面板开关

playground 必须（MUST）在开发环境默认展示大屏状态 API 的调试面板，并在地址栏带 `debug=1` 时于生产构建中同样展示；面板固定在右侧、可展开收起，覆盖全部查询与增删改操作。面板按需懒加载，未启用时不加载其代码。

#### Scenario: 开发环境展示面板

- **WHEN** 以开发模式启动 playground
- **THEN** 右侧出现可展开收起的调试面板，可直接调用状态 API 查询当前大屏

#### Scenario: 面板内完成增删改查

- **WHEN** 在面板中选择已注册的组件模板新增组件，或选择当前页节点进行更新、删除
- **THEN** 画布即时反映改动，面板展示逐条结果与错误码

#### Scenario: 拖拽调整面板宽度

- **WHEN** 在面板左侧拖拽条上按住并水平拖动
- **THEN** 面板宽度跟随指针变化，并限制在可用的最小与最大宽度之间

#### Scenario: 复位面板宽度

- **WHEN** 双击面板左侧拖拽条
- **THEN** 面板宽度恢复默认值

#### Scenario: 地址栏启用面板

- **WHEN** 访问 playground 且地址栏带 `?debug=1`
- **THEN** 即使生产构建也渲染可展开收起的调试面板

#### Scenario: 未启用时不加载面板

- **WHEN** 访问 playground 且地址栏未带 `?debug=1`、也非开发模式
- **THEN** 页面不渲染调试面板，也不加载调试面板对应的代码分块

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
