# Proposal

## Why

编辑器组件目前没有可配置的入场动画：渲染器对所有组件统一播放同一个上浮动画，无法按组件设置，也无法在拖拽创建时跳过，属性面板也没有入口。把「初次出现动画」变成组件实例的可持久化属性，用户才能针对单个组件配置方向与时长并即时测试。

## What Changes

- 在 `ComponentNodeType` 增加持久化字段 `animation?: { initial?: "fly-up" | "fly-down" | "fly-left" | "fly-right"; duration?: number }`，`duration` 单位为毫秒、缺省 300；整个字段缺省表示关闭。
- 属性面板在「数据」与「交互」之间新增「动画」tab；「初次出现」为下拉框，下拉框右侧是播放图标按钮；已选择动画方向时，下方显示「初次动画时长」数字输入框（100–99999 ms，默认 300）。
- 清空「初次出现」即关闭动画（默认关闭），关闭时不显示时长输入框，也不播放。
- 选择动画或修改时长立即写入组件节点并生成一条历史记录；播放图标只重放一次动画，不写数据、不产生历史。
- 编辑态与预览态渲染器按节点配置播放对应方向、配置时长的入场动画；未配置的组件（包括拖拽新建的组件）不播放。
- 补齐「动画」tab 的中英文案，并替换现有的无条件 `.appear` 动画实现。

## Capabilities

### New Capabilities

- `component-animation`: 组件实例的初次出现动画配置（方向与时长）、JSON 持久化、编辑/预览播放，以及属性面板中的配置与测试入口。

### Modified Capabilities

（无）

## Impact

- 数据与类型：`packages/editor/src/engine/types.ts` 的 `ComponentNodeType`；SDK 导出的类型增加可选字段，向后兼容。
- 渲染：`RenderComponentNode`、`RenderPreviewComponentNode`、共享动画样式与时长内联；`InstanceType` 增加 `playAnimation` 运行时方法。
- 面板：`SingleInstanceAttributes` 的 Tabs 与新增的动画 tab 组件、样式，包含方向下拉、时长输入与测试播放。
- 文案：`packages/editor/src/i18n` 的 zh / en / type。
- 不在范围：开放 API（`AddComponentInput` / `updateComponents`）不新增动画字段；缓动与进入距离不可配置；滚动、交互类动画不做。
- 行为约定：`fly-up` 从下方进入并向上移动，`fly-down` 从上方进入并向下移动，`fly-left` 从右侧进入并向左移动，`fly-right` 从左侧进入并向右移动；动画在每次挂载时播放（刷新、切页、预览都会重播），不是只播一次。
