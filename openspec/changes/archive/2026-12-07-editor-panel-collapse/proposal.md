# Proposal

## Why

编辑器外壳把左侧菜单固定为 320px、右侧属性面板固定为 300px，画布只能拿到剩余宽度。用户在核对画布右侧内容、演示大屏或临时放大查看时，没有任何办法把这两块面板让出来，只能缩小浏览器窗口或改画布缩放比例；右侧属性面板尤其常驻，编辑过程中长期占用 300px。

## What Changes

- **左侧菜单可收起**：图标栏（40px）常驻并保持当前项高亮；点击当前已选中的图标时收起 280px 内容区，再次点击该图标或点击其他图标时展开。收起只改宽度，不卸载面板内容。
- **右侧属性面板可收起**：在画布与属性面板之间新增一条独立的 8px 车道。车道默认不渲染任何视觉；指针进入时整条显示 `rgba(0,0,0,.4)` 并出现垂直三点，点击把面板宽度在 300 与 0 之间切换。
- **界面状态持久化到 localStorage**：新增 `editorStorage` 模块作为编辑器本地存储的唯一出入口，统一 key 与读写。左侧菜单的"选中项 + 是否展开"与右侧面板的展开状态都写进同一个 UI 状态对象；本地无记录时默认展开第一个菜单（组件库）。既有的 `__drivered__` 迁移进同一对象，`json` / `preview_json` 保持独立物理 key（它们是整屏数据，避免每次切换面板都重新序列化整份 JSON）。
- **BREAKING**：删除 `GlobalConfig.currentMenu`。导出的 JSON 不再包含该字段，导入旧 JSON 时该字段被忽略且不报错；菜单选中项改为只存本机。
- 两个面板都不做"选中组件时自动展开"。

## Capabilities

### New Capabilities
- `editor-panels`: 编辑器左右面板的收起/展开行为、收起态持久化，以及右侧面板的收起入口（8px 车道）在任何状态下都不占视觉的约定。

### Modified Capabilities
<!-- 无：本次不改变已有 spec 的要求。 -->

## Impact

- `packages/editor/src/export/components/RenderEditor/`：左右两列的宽度从写死的 `320px` / `300px` 改为由面板自身表达。
- `packages/editor/src/pages/components/Menu/`：菜单选中项与收起状态改由本机存储驱动，内容区宽度随之变化。
- `packages/editor/src/pages/components/Attributes/`：属性面板宽度、新增车道组件。
- `packages/editor/src/engine/types.ts`：删除 `GlobalConfig.currentMenu` 字段。
- `packages/editor/src/packages/shortCutKeys/behaviors/{undoHistory,cancelUndoHistory,goHistory}.ts`：删除为保留 `currentMenu` 而写的三行。
- 新增 `packages/editor/src/utils/editorStorage.ts`；`utils/driver.ts`、`packages/shortCutKeys/behaviors/saveLocal.ts`、`pages/index.tsx`、`pages/preview/index.tsx` 改为通过它读写本地存储。
- `packages/editor/src/i18n/`：车道的 `aria-label` / tooltip 文案（zh、en）。
- 不涉及：引擎数据层、大屏 JSON 的其他字段、SDK 其他对外 API、`apps/playground` 读取 `json` 的既有行为。
