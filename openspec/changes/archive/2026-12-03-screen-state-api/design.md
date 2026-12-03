# Design

## Context

`RbsEngine` 当前只有整屏导入导出（[packages/editor/src/export/index.tsx](/Users/tangjiahui/tjh/react-big-screen/packages/editor/src/export/index.tsx)），组件级读写只能直接操作 `engine` 的 public 成员。这些成员是内核结构：`componentNode.add` 无返回值、不校验、不写历史；`getJSON` 才把当前页写回 `pageMap`；`pageMap` 与 `componentNode` 是两份事实。动机见 `proposal.md`。

约束：

- 内核三层模型（Component / ComponentNode / Instance）不因本次改动变形，`packages/editor/src/engine/**` 零改动
- SDK 出口只有 `export/index.tsx` 一个入口，类型声明由 `tsc -b` 产出到 `types/`
- playground 消费的是构建产物 `es/index.mjs`，不是源码，改动需重新构建
- 仓库没有浏览器侧自动化测试，验证靠类型检查与手动清单

## Goals / Non-Goals

**Goals:**

- 用一个门面对象承接外部对单组件的读写，结果可回读、可校验、可撤销
- 读与写的作用域一致：都只针对当前页
- 调试面板和真实调用方走同一套方法，不额外造调试接口

**Non-Goals:**

- 不处理 AI 语义：DSL 解析、意图翻译、布局计算都在宿主侧
- 不做页面增删与切页、运行时取数（`request`）、组件内部事件（`emit`）、撤销重做
- 不给组件模板补 options schema，`getComponents` 只投影已有字段
- 不改编辑器 UI，不改三层模型，不新增依赖

## Decisions

### 门面放在 `export/api/`，以 `RbsEngine.api` 暴露

新增 `export/api/types.ts` 与 `export/api/index.ts`，`RbsEngine` 构造函数里创建一个只读字段。

替代方案：给 `RbsEngine` 加 7 个方法；或直接让外部用 `engine`。前者的对象形态无法单独递给调用方，后者等于把 `destroy`、`unRegisterGlobal` 和整份内部结构一起交出去。门面作为独立对象，可以单独传给 DSL 转换函数，形成能力边界。

`RbsScreenApi` 不直接依赖 `RbsEngine`（会形成 `export/index` ↔ `export/api` 循环），构造参数是窄接口：

```ts
/** 状态 API 的运行时依赖 */
export interface RbsScreenApiHost {
  engine: Engine;
  getMode(): "edit" | "preview";
  isReady(): boolean;
}
```

由 `RbsEngine` 传入 `{ engine: this.engine, getMode: () => this.mode, isReady: () => !!this.el }`。

### 读写错误分工：写返回结果，读返回数据，前置条件 reject

- 写：`Promise<WriteResult>`，业务错误进 `results[].error`，永不 throw
- 读：`Promise<T>`，`getComponent` 找不到返回 `undefined`
- 前置条件（未挂载、预览态、已销毁）：reject，带 `RbsScreenApiError`

替代方案是全 envelope（读写都返回 `{ ok, data | error }`）或全 throw。全 envelope 让简单读取多一层解包；全 throw 会让批量的逐条错误无处安放，调用方只能拿第一个异常。分工的判据是“错误属于数据还是属于调用时机”。

### 批量：先全量校验，再写入，不引入事务对象

一次 `addComponent([...])` / `updateComponents([...])` 先逐条校验 `cId`、id 存在性、几何值、字段白名单，任一条不通过则整批不落库，逐条返回原因。校验通过后逐条应用，中间不再失败。

中止时不能只让失败的那一条有标记：不合法条目返回具体错误码（如 `unknown_c_id`、`component_not_found`），其余本身合法的条目返回 `batch_aborted`。否则调用方无法区分“这条本身有问题”和“这条没问题但没执行”，重试时会把正确的条目再写一遍。

替代方案是 `begin()` / `commit()` / `rollback()` 事务对象。要回滚就得在内存里暂存一份 JSON 并在失败时 `loadJSON` 重放，代价远大于“先校验”能覆盖的失败面。

### `options` 一层合并，数据整体替换

`componentNode.update` 用 `Object.assign`，直接透传会让“只改背景色”冲掉图表已配的 `seriesList`。门面对 `options` 做 `{ ...old, ...new }`，其余字段仍整体替换；`data` 整体写入 `staticDataSource` 并把 `dataSourceType` 置为 `static`。写结果里回传写后的节点，调用方不用再查一次。

### 字段白名单

`updateComponents` 只接受位置、尺寸、层级、显隐、名称、锁定、`options`、`events` 与 `data`。`id` / `cId` 一律拒绝（`field_not_writable`），否则外部可以把组件改成另一个模板或改掉 id，导致选中、历史、事件关系全部错位。

### 读返回浅拷贝并声明只读

`componentNode.getAll()` 返回的是 store 里的活对象，直接交出引用会让调用方绕过 `update` 静默改状态且不触发通知。门面返回“新数组 + 每个节点浅拷贝”。嵌套字段（`options`、`staticDataSource`、`events`）仍是共享引用，契约中声明只读。

替代方案是 `cloneDeep`：大屏含多个长数据集的图表时，一次读取的序列化成本会变成常态开销。替代方案二是直接返回引用，与现有 `exportJSON` 行为一致，但把最常见的误用（改 `x` / `y`）放行。

### 写后一次 `getJSON()`，顺带完成历史快照

写批次结束后 `await engine.getJSON()`：

1. 它内部调用 `page.setComponentNodes(currentPage, componentNode.getAll())`，完成 `pageMap` 与当前 store 的归一
2. 结果直接作为历史快照 `engine.history.add(cloneDeep(json), description)`

不沿用 `packages/shortCutKeys/behaviors/addHistory.ts`：它依赖全局 `RbsEngine.getActiveEngine()`，多实例下会拍错引擎，且用 `setTimeout` 异步快照。

历史基线：`history.setInitData` 目前从未被调用，首个写调用撤销会落到空记录。门面在历史列表为空时，先把写前 JSON 设为基线，再在写后追加记录；历史非空时沿用既有记录，撤销即回到上一状态。

### `getComponents` 返回可序列化投影

组件模板里的 `component`、`attributesComponent`、`icon` 是 React 渲染器与 lazy loader，跨契约边界没有意义。门面投影出 `cId`、名称、分类、描述、默认尺寸、默认 `options`、默认静态数据、`panels`、`exposes`、`triggers`。这只是一次字段筛选，不做 schema 推断，因此不等于被砍掉的 capabilities。

### `getComponentNodes` 的边界是当前页

`componentNode.getAll()` 读的是全局 store，而 store 在 `loadJSON` 与切页时都被替换成“当前页节点 + 全页面组件”，所以这个方法的语义天然是当前页，与写作用域一致；`getScreen()` 走 `getJSON()`，是跨页全量。两个查询都保留，前者轻、后者全。

### 调试面板用占位式右侧固定栏

playground 现有的 `App` 是“顶栏 + 宿主”两段布局，改造成“顶栏 + 横向 body（宿主 + 面板）”，面板展开 420px、收起 40px 竖条。

替代方案是 antd `Drawer` 浮层：它会遮住画布右半边并拦截该区域的鼠标事件，而调增删改时最需要看的就是画布。占位式会压缩画布可视区，但 `InfiniteContainer` 的偏移来自 config、不监听容器尺寸，内容不会重新居中，只是可视范围变化。

面板是开发工具，`import.meta.env.DEV` 下以 `React.lazy` 挂载，生产构建不进入产物；`api` 引用通过 `() => engineRef.current?.api` 现取，因为切模式会重建引擎。

### 版本常量

导出 `RBS_SCREEN_API_VERSION = 1`，出现破坏性变更时递增，便于宿主在运行时判断。

## 代码落点

```
packages/editor/src/export/
├── index.tsx                 # 新增 api 字段 + 类型 re-export
└── api/
    ├── index.ts              # RbsScreenApi
    └── types.ts              # 入参/出参/错误码/Host/版本

apps/playground/src/
├── App.tsx                   # body 布局 + 面板挂载
├── index.css                 # 面板样式
└── components/ApiDebugPanel/
    ├── index.tsx             # 展收、状态条、tab
    ├── QueryTab.tsx
    ├── AddTab.tsx
    ├── UpdateTab.tsx
    ├── RemoveTab.tsx
    ├── CallLog.tsx
    └── useApiCall.ts         # 调用、计时、记录、刷新节点列表
```

## Risks / Trade-offs

- [历史容量 20 条，频繁写调用会挤掉用户历史] → 鼓励一次批量写；历史描述带固定前缀便于识别
- [读浅拷贝但嵌套仍共享] → 契约与 README 都声明只读；后续如需强隔离再加深拷贝开关
- [写后 `getJSON()` 有副作用（写回 `pageMap`）] → 该行为与导出路径一致且幂等；失败时整批不写，不会留下半个页面
- [大屏组件多时 `getScreen()` 体积大] → 面板与宿主优先用 `getComponentNodes` / `getComponent` 精准查询
- [首次写调用的撤销依赖基线逻辑] → 若宿主已有历史，撤销回到上一动作而非导入态；这是既有历史语义，不新增
- [面板误入生产包] → `import.meta.env.DEV` 静态分支 + `React.lazy`；构建后人工确认产物中无面板文案
- [门面与内核状态漂移] → 全部方法复用 `componentNode` / `page` / `config` / `history`，不缓存镜像

## Migration Plan

纯增量：新增文件与一个只读字段，既有 SDK 调用方无需改动，无数据迁移。回滚即还原 `export/` 下的新增目录与 `export/index.tsx`，并移除 playground 面板。

发布顺序：先 `pnpm build:lib` 产出 `es/` 与 `types/`，再启动或构建 playground；否则面板引用不到 `api`。

## Open Questions

- `getComponents` 是否需要补充 options schema（当前只能给模板上的 `options` 默认值）——等做 AI 搭建能力时再定
- 是否需要跨页写入（`page.*`）——当前只支持当前页，多页场景在后续变更中处理
