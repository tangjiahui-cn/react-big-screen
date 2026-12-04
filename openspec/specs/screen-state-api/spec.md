# screen-state-api Specification

## Purpose
为宿主应用提供在运行时读写当前大屏状态的稳定契约：查询组件模板与页面节点、读取整屏数据，以及组件的增删改与写结果、错误语义。

## Requirements

### Requirement: 状态 API 入口与就绪约束

`RbsEngine` 必须（MUST）以只读字段 `api` 暴露状态 API 实例；未挂载或已销毁时必须（MUST）拒绝所有调用；预览模式下必须（MUST）拒绝写操作。

#### Scenario: 挂载后可调用

- **WHEN** 宿主完成挂载并导入 JSON 后调用 `api.getScreen()`
- **THEN** 返回当前大屏 JSON

#### Scenario: 未挂载被拒绝

- **WHEN** 在挂载之前调用任一状态 API 方法
- **THEN** 调用被拒绝，错误码为 `not_ready`

#### Scenario: 预览态拒绝写

- **WHEN** 引擎处于预览模式时调用写方法
- **THEN** 调用被拒绝，错误码为 `readonly_mode`

### Requirement: 组件模板与节点查询

状态 API 必须（MUST）提供四类查询：已注册组件模板、当前页节点、单个节点、整屏 JSON。模板查询只返回可序列化字段；节点查询只返回当前页节点；整屏查询返回全部页面的节点。

#### Scenario: 查询组件模板

- **WHEN** 调用 `api.getComponents()`
- **THEN** 返回每个已注册组件的 `cId`、名称、分类、默认尺寸等可序列化字段，不包含渲染器、属性面板或图标加载函数

#### Scenario: 节点查询只含当前页

- **WHEN** 导入包含多页的大屏 JSON 后调用 `api.getComponentNodes()`
- **THEN** 只返回当前页的节点；同时调用 `api.getScreen()` 才能拿到全部页面的节点

#### Scenario: 查询单个节点

- **WHEN** 调用 `api.getComponent(id)`
- **THEN** 返回该节点；id 不存在时返回 `undefined`

### Requirement: 组件新增

状态 API 必须（MUST）支持新增单个或多个组件。新增成功时必须（MUST）返回新组件 id 与写入后的节点；`cId` 不存在时错误中必须附带当前可用 `cId` 列表。

#### Scenario: 新增成功返回 id

- **WHEN** 调用 `api.addComponent({ cId, x, y })`
- **THEN** 返回整体成功、该组件 id 与写入后的节点

#### Scenario: 批量新增逐条返回

- **WHEN** 一次传入多个组件的新增入参
- **THEN** 返回与入参顺序一致的逐条结果

#### Scenario: 未知组件模板

- **WHEN** 使用未注册的 `cId` 新增
- **THEN** 该条结果失败，错误码为 `unknown_c_id`，并给出可用 `cId` 列表

#### Scenario: id 冲突

- **WHEN** 指定一个已存在的 `id` 新增
- **THEN** 该条结果失败，错误码为 `duplicate_id`，既有组件不被覆盖

#### Scenario: 非法尺寸

- **WHEN** 新增时宽或高不为正数
- **THEN** 该条结果失败，错误码为 `invalid_geometry`

### Requirement: 组件更新

状态 API 必须（MUST）支持按 id 更新一个或多个组件，只允许修改位置、尺寸、层级、显隐、名称、锁定、options、events 与数据字段。

#### Scenario: options 合并

- **WHEN** 对已配置 `seriesList` 的图表只提交 `options.background`
- **THEN** `seriesList` 保留，`background` 生效

#### Scenario: 禁止修改标识字段

- **WHEN** 提交的变更包含 `id` 或 `cId`
- **THEN** 该条结果失败，错误码为 `field_not_writable`，组件不被修改

#### Scenario: 数据整体替换

- **WHEN** 提交数据字段
- **THEN** 该字段整体替换组件静态数据，并将数据源类型置为静态

#### Scenario: 更新不存在的组件

- **WHEN** 更新一个当前页不存在的组件 id
- **THEN** 该条结果失败，错误码为 `component_not_found`，整批不写入

#### Scenario: 批量更新

- **WHEN** 一次传入多个组件的更新入参
- **THEN** 返回与入参顺序一致的逐条结果

### Requirement: 组件删除

状态 API 必须（MUST）支持删除一个或多个组件，也必须（MUST）支持一次性删除当前页全部组件（含全页面组件）；删除容器组件时必须（MUST）级联删除其子组件，并返回实际被删除的全部 id。

#### Scenario: 删除多个组件

- **WHEN** 一次删除多个组件 id
- **THEN** 这些组件从当前页移除，结果中的已删除 id 列表包含全部入参 id

#### Scenario: 清空当前页

- **WHEN** 调用 `api.removeAllComponents()`
- **THEN** 当前页组件全部移除，结果中的已删除 id 列表包含全部被删除的组件 id

#### Scenario: 清空空页面

- **WHEN** 当前页没有组件时调用 `api.removeAllComponents()`
- **THEN** 返回成功结果，已删除 id 列表为空，且不新增历史记录

#### Scenario: 容器级联删除

- **WHEN** 删除一个包含子组件的容器组件
- **THEN** 子组件一并移除，已删除 id 列表包含容器与全部子组件的 id

#### Scenario: 删除不存在的组件

- **WHEN** 删除列表中包含当前页不存在的 id
- **THEN** 该条结果失败，错误码为 `component_not_found`，整批不写入

### Requirement: 写结果与错误语义

写操作必须（MUST）返回统一结果对象，包含整体成功标志与逐条结果；批量写必须先（MUST）全量校验，任一条不合法时整批不写入，因其他条目失败而未写入的合法条目必须（MUST）标明整批已中止。

#### Scenario: 批量原子性

- **WHEN** 批量写中有一条不合法
- **THEN** 整批均不写入，不合法的那条返回具体错误码，其余条目标明整批已中止

#### Scenario: 整体成功判定

- **WHEN** 批量中每一条都成功
- **THEN** 整体成功标志为真

#### Scenario: 业务错误通过返回值表达

- **WHEN** 写操作遇到未知组件模板等业务错误
- **THEN** 通过返回值中的错误码表达，而不是抛出异常

### Requirement: 读取隔离

读接口返回的组件节点必须（MUST）为浅拷贝，调用方修改返回对象不得影响引擎状态。

#### Scenario: 修改返回值不影响引擎

- **WHEN** 调用方修改节点查询结果中组件的坐标
- **THEN** 引擎中的组件坐标保持不变

### Requirement: 写入历史

每次写调用必须（MUST）只生成一条可撤销的历史记录；历史为空时执行首次写调用，必须（MUST）以调用前状态作为撤销基线。

#### Scenario: 一次批量写一条历史

- **WHEN** 一次批量写成功后撤销
- **THEN** 整批改动一次性回退

#### Scenario: 首次写入的撤销基线

- **WHEN** 历史为空时执行首次写调用，随后撤销
- **THEN** 恢复为调用前的状态
