# Tasks

## 1. 契约类型、出口接线与 API 文档

- [x] 1.1 新增 `packages/editor/src/export/api/types.ts`：9 个错误码、`RbsScreenApiError`（含 `hint.cIds`）、`AddComponentInput`、`UpdateComponentInput`、`ComponentNodeChanges`、`RegisteredComponent`、`WriteResultItem`、`WriteResult`、`RemoveResult`、`RbsScreenApiHost`、可写字段白名单、`RBS_SCREEN_API_VERSION`；完成后执行 `pnpm build:lib` 通过
- [x] 1.2 在 `packages/editor/src/export/index.tsx` 增加只读字段 `api` 与类型 re-export（`export * from "./api/types"`、`export { RbsScreenApi } from "./api"`）；完成后 `pnpm build:lib` 通过，且 `types/src/export/index.d.ts` 中出现 `api: RbsScreenApi`
- [x] 1.3 在 `packages/editor/README.md` 与 `README.en.md` 的「使用」之后各补一节「大屏状态 API」，覆盖调用顺序、7 个方法与错误约定；完成后用 grep 确认两份 README 小节存在且示例中的方法名与类型一致

## 2. 门面骨架、就绪门禁与面板外壳

- [x] 2.1 新增 `packages/editor/src/export/api/index.ts`：实现 `RbsScreenApi` 构造与 `assertReady`（未挂载/已销毁 → `not_ready`，预览态写 → `readonly_mode`），错误对象统一构造；完成后 `pnpm build:lib` 通过
- [x] 2.2 实现 `getScreen()`，复用 `engine.getJSON()`；完成后类型声明中出现该方法签名
- [x] 2.3 改造 `apps/playground/src/App.tsx` 与 `index.css`：宿主外加横向 body，右侧固定栏展开 420px、收起 40px，含状态条（mode / ready / api 版本）、tab 壳与调用记录壳；完成后 `pnpm dev:playground` 启动，手动确认面板出现、可展收、画布内容不重新居中
- [x] 2.4 面板「查」tab 先接 `getScreen()` 并展示 JSON；完成后在面板中调用可打印当前大屏 JSON，且切到预览态后状态条显示 `preview`
- [x] 2.5 面板左侧加拖拽条，支持拖动调整宽度（320–720px）、拖动期间关闭宽度过渡、双击复位 420px；完成后在面板拖动拖拽条宽度跟随变化并受边界限制，双击后回到 420px，收起再展开保留上次宽度

## 3. 查询能力

- [x] 3.1 实现 `getComponents()`：从已注册组件投影出 `RegisteredComponent`，剔除渲染器、属性面板、图标字段；完成后在面板中列出全部内置模板，`carousel` 的 `panels` 可见
- [x] 3.2 实现 `getComponentNodes()`（返回浅拷贝）与 `getComponent(id)`（找不到返回 `undefined`）；完成后导入多页 JSON 时节点查询只返回当前页，而整屏查询返回全部页面
- [x] 3.3 补齐面板「查」tab：模板、节点、单组件、整屏四个查询入口与节点表格视图；完成后在面板中切换四个查询均有结果，未知 id 查询显示空值而不是报错

## 4. 新增能力

- [x] 4.1 实现 `addComponent`：单个与批量、`cId` 校验（未知时错误带可用 `cId` 列表）、几何校验、`id` 冲突校验、成功返回 id 与写入后的节点；完成后 `pnpm build:lib` 通过
- [x] 4.2 补齐面板「增」tab：组件模板下拉（来自 `getComponents`）、请求体编辑、数组模式、逐条结果；完成后在面板中新增组件，画布出现该组件且结果含 id
- [x] 4.3 在面板中验证三条失败路径：未知 `cId` 返回 `unknown_c_id` 并展示可用 `cId`、重复 `id` 返回 `duplicate_id`、宽高为 0 返回 `invalid_geometry`

## 5. 更新能力

- [x] 5.1 实现 `updateComponents`：单个与批量、`options` 一层合并、字段白名单（`id` / `cId` → `field_not_writable`）、`data` 整体替换并将数据源类型置为静态、结果回传写后节点；完成后 `pnpm build:lib` 通过
- [x] 5.2 补齐面板「改」tab：节点下拉、`读取当前值`、changes 编辑、合并后的 `options` 展示；完成后只提交 `options.background` 时原有 `seriesList` 保留
- [x] 5.3 在面板中验证白名单：提交包含 `id` 的变更时返回 `field_not_writable`，且组件未被修改

## 6. 删除能力

- [x] 6.1 实现 `removeComponents`：单个与批量、容器级联、`removedIds` 返回实际删除的全部 id；完成后 `pnpm build:lib` 通过
- [x] 6.2 补齐面板「删」tab：节点多选、结果中区分直接删除与级联删除；完成后删除 `carousel` 时 `removedIds` 包含其全部子组件 id

## 7. 批量结果与写入历史

- [x] 7.1 统一批量语义：任一入参不合法时整批不写，不合法条目返回具体错误码、其余合法条目返回 `batch_aborted`，整体成功标志仅在全部成功时为真；完成后在面板中提交一条合法加一条非法的批量新增，画布无任何变化，且合法那条的结果为 `batch_aborted`
- [x] 7.2 实现写入历史：每次写调用只追加一条历史；历史为空时先把写前 JSON 设为撤销基线；完成后批量新增后撤销一次即整批回退，首次写入后撤销回到调用前状态
- [x] 7.3 补齐面板调用记录：时间、方法、耗时、状态，可展开请求/响应、可重放；完成后连续发起多次调用，记录条目与调用次数一致，重放能复现同一请求

## 8. 生产构建与集成验证

- [x] 8.1 执行 `pnpm build:playground`，确认产物中不含调试面板文案与调用记录代码（`grep -r "SDK API 调试" apps/playground/dist` 无命中）
- [x] 8.2 执行 `pnpm typecheck`，SDK 构建、playground 类型检查与根 `scripts` 检查全部通过
- [x] 8.3 按手动清单走查：挂载后 7 个方法均可用、预览态写被拒、销毁后调用被拒、面板内输入 `Delete` 与方向键不触发编辑器快捷键、开合面板后画布组件坐标不变

## Workflow follow-up

- 评审通过后执行 `openspec archive screen-state-api`，把 `screen-state-api` 与 `playground` 的增量同步进主 specs。
- 归档前确认 `.openspec.yaml` 未残留临时改动，且 `openspec validate screen-state-api --strict` 仍通过。
