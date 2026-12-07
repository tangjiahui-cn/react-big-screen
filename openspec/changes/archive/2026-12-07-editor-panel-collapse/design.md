# Design

## Context

见 [proposal.md](proposal.md) 的 Why。以下是塑造方案的现状约束：

- **外壳是三段写死宽度**：[RenderEditor/index.tsx](../../../../packages/editor/src/export/components/RenderEditor/index.tsx) 中 `page_body_left` 为 `flex: 0 0 320px`（其中 `MenuBar` 占 40px、菜单内容区占 280px），`page_body_main` 为 `flex: 1`，`page_body_right` 为 `flex: 0 0 300px`。
- **菜单已有选中态，但选中项被存进了数据层**：[Menu/index.tsx](../../../../packages/editor/src/pages/components/Menu/index.tsx) 用本地 `activeKey` 驱动图标高亮，同时把 `currentMenu` 写进 `GlobalConfig`（`setConfigSilently`）；另有一个 effect 在 `currentMenu` 变化时把找不到的 key 兜底成 `menuList[0]`。本次把该字段从 config 删除，选中项改存本机。
- **撤销快照包含 config**：`addHistory` 拍的是整份 `getJSON()`，`config` 在快照内；因此 `undoHistory` / `cancelUndoHistory` / `goHistory` 三处各自手工保留 `currentMenu`。任何新增的"纯 UI"配置字段都会被快照带回滚。
- **编辑器本地存储目前是散的**：`json`（`saveLocal` 写、`pages/index.tsx` 读，`apps/playground` 也读同一个 key）、`preview_json`（`pages/preview`）、`__drivered__`（`utils/driver.ts`，无命名空间）。
- **画布位置是像素偏移**：`scale` / `editorOffsetX` / `editorOffsetY` 存在 config 里，`InfiniteContainer` 不监听容器尺寸，容器变宽不会自动重新居中或适配。
- **引导锚点指向面板内部**：`utils/driver.ts` 用 `#rbs-library`、`#rbs-attributes` 做新手引导的定位。

## Goals / Non-Goals

**Goals:**

- 左右两侧都能在不改变画布缩放的前提下让出横向空间。
- 收起状态跨会话保持，且不污染大屏 JSON 与撤销历史。
- 右侧收起入口在静止时完全不占视觉，仅在指针进入时出现。

**Non-Goals:**

- 不做面板宽度拖拽调整、不做多面板并列、不做快捷键切换。
- 不改大屏 JSON 格式、不改引擎数据层、不改 SDK 对外 API。
- 不做"选中组件时自动展开属性面板"。

## Decisions

### D1：车道绝对定位浮在面板左侧之外，面板宽度收到 0

车道不参与布局：它相对右侧列绝对定位在 `left: -10px`，覆盖画布最右侧的 10px；面板仍是 `width: 300 -> 0`。

理由：如果把 10px 做成真实的布局列，画布会在面板前 10px 停住，这条列只有页面底色、没有画布的网格纹理，静止时看起来就是一条浅色带——"透明"在视觉上不成立。绝对定位之后画布铺到面板边缘，车道只在悬停时叠加上去，静止时透出的就是画布本身，与规格里"看不到任何车道、底色或点"一致。

代价：车道覆盖画布最右 10px，指针移到那里时命中车道而非画布；面板收起后车道落到屏幕最右缘。

备选：10px 布局列（车道占位、面板内缩）。放弃原因就是上面那条浅色带；备选二"面板自己收成 8px"则会让窄条同时承担面板、入口、裁剪三种职责。

### D2：界面状态存 localStorage，并从 `GlobalConfig` 里迁出

菜单选中项（`currentMenu`）与两侧收起状态都属于"编辑器界面状态"，统一存 localStorage，不再进 `GlobalConfig`。

理由有两条：一是 `GlobalConfig` 会随 `engine.getJSON()` 写进导出 JSON，界面状态混进大屏数据会让同一份屏在不同机器上打开时出现无意义差异；二是 `GlobalConfig` 在撤销快照里，`undoHistory` / `cancelUndoHistory` / `goHistory` 三处都得手工保留 `currentMenu`——每加一个界面字段就要改三处，是同一份知识的三份拷贝。迁到本机后这三行可以直接删除。

备选：把 `menuCollapsed` / `attributesCollapsed` 加进 `GlobalConfig`。放弃原因同上，且 `Menu` 里"`currentMenu` 兜底成 `menuList[0]`"的 effect 会让"收起"被误判成"切换"。

### D3：`editorStorage` 作为本地存储唯一入口，UI 状态合并成一个对象

新增 `utils/editorStorage.ts`，对外只暴露语义化读写：UI 小状态存单个对象 `rbs.editor.ui`（`{ v, menuKey, menuCollapsed, attributesCollapsed, hasBeenDriven }`），整屏数据仍用原来的物理 key `json` / `preview_json`。

理由同前：key 名与迁移逻辑收敛到一处；大屏 JSON 不塞进同一个对象，避免每次点车道都把整份数据重新 `stringify` 再同步写回。

备选：全部塞进一个 key。放弃原因是序列化成本；`json` 这个 key 还被 `apps/playground` 直接读取，改名要双端同步迁移。

### D4：收起只收宽度，内容保持挂载

面板收起时只改宽度并 `overflow: hidden`，不卸载子树。

理由：属性面板的 antd `Tabs` 一旦卸载就会回到 `defaultActiveKey`，组件库的搜索词也会清空；用户收起只是为了看画布，不该丢失正在编辑的位置。代价是收起期间仍有一次不可见的渲染，可接受。

### D5：左侧只收内容区，图标栏是唯一入口

点击当前已选中的图标收起 280px 内容区，图标栏保留且保持高亮；点击其他图标切换并展开。

理由：图标栏如果一起收掉，就没有任何入口能把它叫回来——收起动作会变成不可逆，只能刷新。保留高亮是为了让"当前菜单是哪个、只是被收起了"这件事仍然可读。

备选：整列 320px 全收、靠 Header 按钮唤出。放弃原因是多一个入口和多一份状态，收益只是多出 40px。

### D6：静止只显示三点，悬停才加底色

车道在展开与收起两种状态下都不显示底色与整条高亮，只在垂直居中位置常显三个 `4px` 白点；指针进入 10px 区域时叠加 `rgba(0,0,0,.1)` 底色。

理由：完全不可见时用户不知道这里可以点（需求方实测反馈）；但整条常驻又会在画布右侧长期挂一条深色分带。三点是成本最低的"可点"信号，底色只在交互发生的那一刻出现。

已知代价：白点放在浅色画布（`#edeff3`）上对比度接近 1:1，未悬停时几乎看不见，实际只在悬停出现底色后才清晰。需求方选择不加描边，因此"静止可发现性"依赖 tooltip 与用户已知位置。

备选：蓝色箭头拉手。语义更强（点击后果明确），但需要 12px 以上的宽度，会把 10px 的车道撑开，且与"静止几乎不存在"的目标冲突。

### D7：无悬停设备与键盘的兜底

`@media (hover: none)` 下车道常显；车道可 `tabIndex` 聚焦，`:focus-visible` 时显示与悬停一致的外观，回车/空格切换。

理由：纯悬停入口对触屏和键盘用户等于不存在，属性面板一旦收起就再也打不开。兜底只在没有悬停能力或获得焦点时生效，不改变桌面端"静止即不存在"的效果。

### D8：面板状态自持，`RenderEditor` 保持无状态

`Menu` 与 `Attributes` 各自读写自己的收起状态；`RenderEditor` 只把两列的固定宽度改成 `flex: 0 0 auto`，不需要知道任何面板状态。

理由：收起状态的产生与消费都在面板内部，外壳不参与就不必为它增加 props 或 context；也避免出现"外壳有一份、面板又有一份"的双写。

### D9：删除 `GlobalConfig.currentMenu` 字段，并在加载时剥离旧值

字段定义、`Menu` 对 config 的订阅与写入、以及三处撤销保留代码一并删除；导出 JSON 不再包含该字段。

理由：保留字段却不读写，会变成一个"看起来还有效、实际不更新"的死字段，比没有更糟——后续维护者会顺着类型定义把它重新接回去，撤销回滚的问题就会重现。

代价：`JsonType.config` 是对外导出的类型，删除字段会让在 `import type` 里引用过它的宿主代码编译报错。仓库内只有 `Menu` 一处读写、三处保留，改动面可控。

**一处必须注意的运行时细节**：`engine.loadJSON` 用 `{ ...INIT_CONFIG, ...json.config }` 展开配置，类型上删掉字段并不阻止运行时的旧值被展开进 `config`，随后 `getJSON()` 会把它原样导出。所以加载时必须显式剥离该字段（`clear()` 走同一条路径，一并生效），否则"导出不再包含 currentMenu"只在全新会话里成立。

迁移：不需要数据迁移。旧 JSON 的该字段在加载时被剥离，不影响界面；菜单落在本机记录，没有记录则落第一个。

## Risks / Trade-offs

- **收起后入口跳到屏幕最右、且无任何视觉线索** → 已与需求方确认接受"静止即不存在"。缓解手段只有 `aria-label` + tooltip 文案，不再加常驻视觉或一次性提示动画。
- **打开旧大屏不再回到上次停留的菜单**：`currentMenu` 从 JSON 迁到本机后，菜单只跟随本机记录 → 这是本次要的行为；但"同一份 JSON 在另一台机器打开会落在默认第一个菜单"是随之而来的差异，需要随屏记忆时已无法做到。
- **容器变宽不会重新适配画布**：`InfiniteContainer` 不监听尺寸，收放面板后画布内容会整体位移但不重新 fit → 明确定义为"不改变缩放"，用户可用既有的重置缩放恢复；不自动 fit，避免替用户改缩放比例。
- **引导锚点可能指向空区域**：`driver.ts` 的 `#rbs-library` / `#rbs-attributes` 在对应面板收起时没有尺寸。缓解：引导只在首次进入自动运行（此时默认展开），只有强制重开（`startDriver(true)`）且面板恰好收起时才会出现空锚点。
- **localStorage 不可用**：隐私模式、被禁用或超配额时读写会抛错 → `editorStorage` 内全部 `try/catch`，失败时退化为内存态，交互不中断，仅失去跨会话保持。
- **10px 内三点只有 4px**：视觉信息量有限、语义偏弱 → 依赖 `aria-label` 与 tooltip 补语义；这是"入口不占视觉"必须付的代价。
- **未来被误放回 `GlobalConfig`**：一旦有人把面板状态加进 config，它就会随撤销快照回滚 → 在 `editorStorage` 的注释里写明"面板状态不得写入 GlobalConfig/JSON"，把这条约定钉在代码旁边。

## Migration Plan

1. **新增** `utils/editorStorage.ts`：定义 UI 对象 key、读写函数、`__drivered__` 的迁移逻辑（读旧 key → 写入 `rbs.editor.ui.hasBeenDriven` → 删除旧 key，只做一次）。
2. **切换读取方**：`utils/driver.ts`、`packages/shortCutKeys/behaviors/saveLocal.ts`、`pages/index.tsx`、`pages/preview/index.tsx` 改为通过 `editorStorage` 访问；`json` / `preview_json` 的物理 key 名保持不变，`apps/playground` 的 `SAVED_JSON_KEY = "json"` 无需改动。
3. **迁出菜单选中项**：删除 `GlobalConfig.currentMenu`、`Menu` 的 config 订阅与写入、三处撤销保留代码；`loadJSON` 拼装 config 时剥离旧 JSON 残留的该字段。
4. **改外壳**：`RenderEditor` 两列宽度改为 `flex: 0 0 auto`，右侧拆出车道；`Menu` 增加收起态、选中项与内容区宽度；`Attributes` 增加收起态与宽度。
5. **补兜底**：`@media (hover: none)` 常显、车道的 `tabIndex` 与 `:focus-visible`、zh/en 文案。
6. **验证**：手动跑 `pnpm dev` 走一遍左/右收放、刷新恢复、导入旧 JSON、撤销/前进、触屏模拟；`pnpm typecheck` 通过。

**回滚**：本次不改变任何持久化数据结构。回滚只需还原上述文件；localStorage 里多出的 `rbs.editor.ui` 对旧版本无影响（旧版本不读它），若旧版本发现 `__drivered__` 已被删除，只会重新触发一次新手引导，不影响数据。

## Open Questions

无。面板宽度可拖拽调整、快捷键切换已明确列为非目标；触屏与键盘兜底已定为默认行为。


