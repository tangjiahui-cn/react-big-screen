# Tasks

## 1. 本地存储统一入口

- [x] 1.1 新增 `packages/editor/src/utils/editorStorage.ts`：定义 UI 对象 key `rbs.editor.ui`、`EditorUIState` 类型（`{ v, menuKey, menuCollapsed, attributesCollapsed, hasBeenDriven }`）、`getUI` / `setUI`，以及 `getSavedJSON` / `setSavedJSON`、`getPreviewJSON` / `setPreviewJSON`；所有读写都用 `try/catch` 包裹。验证：`pnpm typecheck` 通过，且引入方不再直接调用 `localStorage`。
- [x] 1.2 在 `editorStorage` 内实现 `__drivered__` 迁移：读到旧 key 时写入 `hasBeenDriven` 并删除旧 key，只在旧 key 存在时执行。验证：DevTools 中手动写入 `__drivered__=1` 后刷新，`rbs.editor.ui` 里 `hasBeenDriven === true` 且 `__drivered__` 已消失；再次刷新不重复写入。
- [x] 1.3 把 `utils/driver.ts`、`packages/shortCutKeys/behaviors/saveLocal.ts`、`pages/index.tsx`、`pages/preview/index.tsx` 改为通过 `editorStorage` 读写。验证：`grep -rn "localStorage" packages/editor/src` 的结果只剩 `editorStorage.ts`；`pnpm dev` 下"保存"与"开始预览"仍可用。
- [x] 1.4 删除 `GlobalConfig.currentMenu` 字段、`Menu` 对 config 的订阅与写入、以及 `undoHistory` / `cancelUndoHistory` / `goHistory` 里的三行保留代码；并在 `engine.loadJSON` 拼装 config 时剥离旧 JSON 残留的该字段（`clear()` 走同一路径，一并生效）。验证：`pnpm typecheck` 通过；导入一份带 `currentMenu` 的旧 JSON 再导出，结果中不出现该字段。

## 2. 左侧菜单收起

- [x] 2.1 `Menu/index.tsx` 改为由本机状态驱动：`activeKey` 初值取 `getUI().menuKey`，缺失或不在 `menuList` 内时回退 `menuList[0]`；`collapsed` 初值取 `getUI().menuCollapsed`。点击当前 `activeKey` 时切换收起，点击其他图标时切换菜单并强制展开。验证：首次打开落在组件库；手动把 `menuKey` 改成不存在的值后刷新，回退到组件库而非空面板。
- [x] 2.2 内容区宽度在 `280px` 与 `0` 之间过渡并 `overflow: hidden`，内容保持挂载不卸载。验证：先在组件库输入搜索词、切到某个页签，收起再展开后搜索词与页签状态不变。
- [x] 2.3 菜单选中项与展开状态在交互后写回 `editorStorage`。验证：切到"历史记录"并收起左侧后刷新，仍停在历史记录且保持收起；清空 `rbs.editor.ui` 后刷新，回到组件库且展开。
- [x] 2.4 `RenderEditor` 的 `page_body_left` 由 `flex: 0 0 320px` 改为 `flex: 0 0 auto`，由 `Menu` 自己表达 `40 + 内容区宽度`。验证：收起时左侧总宽为 40px，画布可用宽度比展开时多 280px。

## 3. 右侧车道与属性面板收起

- [x] 3.1 新增车道组件（`Attributes/components/CollapseLane`）：10px 宽、100% 高；静止时无底色、垂直居中常显三个 4px 白点（间距 3px）；指针进入时整条叠加 `rgba(0,0,0,.1)`，`cursor: pointer`，点击触发回调。验证：静止时只看到三个点、看不到底色；移入叠加底色、移出 150ms 内底色消失。
- [x] 3.2 `RenderEditor` 右侧拆成"车道 + 面板"两个兄弟节点，面板宽度 `300px -> 0`、收起时去掉 `box-shadow`，`page_body_right` 改为 `flex: 0 0 auto`。验证：收起后画布可用宽度增加 300px，面板阴影与残影均不出现。
- [x] 3.3 `Attributes` 持有 `collapsed` 状态并接到车道的点击回调，状态写回 `editorStorage`。验证：收起后刷新仍收起；展开后属性面板仍停留在收起前的页签。
- [x] 3.4 过渡：面板宽度 `200ms ease`，车道背景与三点 `150ms`。验证：收放过程中无跳变、面板内容不闪烁、无横向滚动条闪出。

## 4. 可达性与文案

- [x] 4.1 增加 `@media (hover: none)` 规则让车道常显。验证：DevTools 设备模拟（触屏）下车道始终可见且可点。
- [x] 4.2 车道加 `tabIndex={0}`、`role="button"`、`aria-label`，`:focus-visible` 显示与悬停一致的外观，回车/空格切换。验证：用 Tab 聚焦后车道出现，回车可收起、再回车可展开。
- [x] 4.3 i18n 的 zh/en 各补"收起属性面板 / 展开属性面板"两条文案并用于 `aria-label` 与 tooltip。验证：切换语言后提示文案随之切换，且无缺 key 回退到英文原文。

## 5. 集成验证

- [x] 5.1 运行 `pnpm typecheck` 并确认通过（会先构建 editor SDK，再检查 playground 与根 scripts）。
- [x] 5.2 在 `pnpm dev` 下按清单走查：左侧收放、右侧收放、刷新恢复、导入另一份 JSON 后状态不变、撤销/前进后状态不变。验证：逐项确认，任何一项不符即回到对应组的任务修正。
- [x] 5.3 导出一份大屏 JSON，确认 `config` 中不再有 `currentMenu`、也没有新增 `menuCollapsed` / `attributesCollapsed` 字段；再导入一份改版前带 `currentMenu` 的 JSON 并重新导出，确认该字段已被剥离。验证：与改动前的导出结果做字段级 diff。

## Workflow follow-up

- 实现与验证全部完成后归档变更（`openspec archive`）。
- 面板宽度拖拽调整、快捷键切换已列为非目标；如需要，另开变更。
