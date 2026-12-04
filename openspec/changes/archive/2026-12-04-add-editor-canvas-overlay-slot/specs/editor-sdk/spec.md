# Spec Delta

## ADDED Requirements

### Requirement: 画布面板级浮层插槽

`@rbs-ai/editor` 必须（MUST）允许宿主通过 `RbsEngine` 构造选项 `pageCanvasOverlay` 传入画布面板级浮层；浮层只在编辑态渲染在画布面板内，不进入预览、不写入 JSON、不随画布缩放或平移。

#### Scenario: 传入浮层

- **WHEN** 宿主使用 `new RbsEngine({ pageCanvasOverlay: <MyOverlay /> })` 并完成 `mount` 与 `importJSON`
- **THEN** `<MyOverlay />` 渲染在画布面板内，并覆盖该面板区域

#### Scenario: 不传浮层

- **WHEN** 宿主未提供 `pageCanvasOverlay`
- **THEN** 编辑器渲染结果与改动前一致，画布交互不受影响

#### Scenario: 缩放与平移画布

- **WHEN** 用户缩放或平移画布
- **THEN** 浮层保持相对画布面板固定，不随画布缩放或平移

#### Scenario: 预览与 JSON

- **WHEN** 引擎以预览模式渲染，或宿主导出、导入大屏 JSON
- **THEN** 浮层不出现在预览画面中，也不写入大屏 JSON

### Requirement: 浮层插槽的交互与故障隔离

浮层插槽必须（MUST）默认不拦截画布交互，浮层内的点击与右键不得触发画布的取消选中、拖动或右键菜单；浮层渲染异常不得影响编辑器主体。

#### Scenario: 画布交互穿透

- **WHEN** 用户点击或右键浮层覆盖范围内没有交互内容的区域
- **THEN** 事件透传到画布，画布保持原有的点击、框选与右键菜单行为

#### Scenario: 浮层内容交互

- **WHEN** 用户点击或右键浮层内实际可交互的内容
- **THEN** 只触发浮层自身行为，不取消画布选中、不触发画布拖动或画布右键菜单

#### Scenario: 浮层异常隔离

- **WHEN** 浮层内容在渲染时抛出异常
- **THEN** 编辑器画布、菜单与属性面板仍可正常使用，异常不会替换整个编辑器界面
