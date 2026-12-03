# Spec Delta

## ADDED Requirements

### Requirement: 开发调试面板

playground 必须（MUST）在开发环境下提供大屏状态 API 的调试面板，固定在右侧并可展开收起，覆盖全部查询与增删改操作；生产构建不得包含该面板。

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

#### Scenario: 生产构建不含面板

- **WHEN** 执行 playground 生产构建
- **THEN** 构建产物中不包含调试面板
