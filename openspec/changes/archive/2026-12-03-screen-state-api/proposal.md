# Proposal

## Why

`RbsEngine` 目前只能整屏导入导出（`importJSON` / `exportJSON`），外部程序无法在运行时对单个组件做增删改查。`engine` 虽然是 public，但那是编辑器内部结构：没有返回值、没有校验、不写历史，外部直接调用会产生说不清的状态。

先建一层稳定的"大屏状态读写入口"，为后续 AI 智能搭建提供底座；这层入口本身不是 AI 专属，普通宿主应用同样需要。

## What Changes

- 新增 `RbsScreenApi`，作为只读字段挂到 `RbsEngine.api`，共 7 个方法：
  - 查：`getComponents`（已注册组件模板）、`getComponentNodes`（当前页节点）、`getComponent`（单个节点）、`getScreen`（整屏 JSON）
  - 增删改：`addComponent`、`updateComponents`、`removeComponents`
- 写操作统一返回 `WriteResult`（逐条结果），读操作返回数据；未挂载与预览态等前置条件失败时 reject
- 写操作支持批量；先全量校验、任一条失败整批不写；`options` 一层合并；字段白名单（禁止改 `id` / `cId`）；每次调用记一条历史
- 读操作返回浅拷贝，契约声明只读
- 新增 9 个错误码；`unknown_c_id` 的错误里附带可用 `cId` 列表，批量中止时其余条目标明 `batch_aborted`
- playground 新增仅开发环境的右侧固定调试面板，可展收，覆盖全部 7 个方法
- 两个 README 补「大屏状态 API」小节（中英成对）
- 非破坏性变更：只新增字段与文件，既有 SDK 调用方式不变

## Capabilities

### New Capabilities

- `screen-state-api`: SDK 对外暴露的大屏状态读写能力，覆盖组件模板查询、当前页节点查询、单个节点查询、整屏读取，以及组件的增删改与写结果、错误语义

### Modified Capabilities

- `playground`: 新增开发者调试面板要求——仅开发环境渲染、固定在右侧可展收、可直接调用 SDK 状态 API

## Impact

- 代码：`packages/editor/src/export/`（新增 `api/`，改 `index.tsx`）、`apps/playground/src/`（调试面板、`App.tsx`、样式）、两个 README
- 内核：`packages/editor/src/engine/**` 零改动，全部复用既有方法
- 依赖：不新增任何依赖
- 行为：`RbsEngine` 新增只读 `api` 字段；每次写调用额外执行一次 `engine.getJSON()`（页面归一 + 历史快照）
- 发布：随 `@rbs-ai/editor` 一并发布，类型声明进入 `types/`
- 风险：历史容量为 20 条，频繁写调用可能挤掉用户自身的历史；读接口的嵌套字段仍与内部共享引用，需在契约中明确只读
