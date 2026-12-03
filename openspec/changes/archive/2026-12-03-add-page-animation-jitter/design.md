# Design

## Context

页面属性面板 `PageAttributes` 通过 `useCurrentPage()` 读取当前页，并通过 `engine.page.update(id, { options })` 写入页面配置；`JsonTypePage.options` 目前只有背景、白板背景、边框。组件动画由 `RenderComponentNode` 与 `RenderPreviewComponentNode` 在挂载时根据 `componentNode.animation` 计算内联 `animationDuration`。页面配置随 `pages` 一起导出/导入。详见 proposal.md。

## Goals / Non-Goals

**Goals:**

- 页面级可选抖动配置，持久化在页面 options 中，包含带符号的最小偏移与非负的最大偏移。
- 页面属性面板提供开启开关与两个偏移输入，默认关闭、默认 -100/200ms，行间距统一 4px。
- 组件加载时基于自身动画时长与页面偏移范围取随机时长，并限制边界。
- 编辑态与预览态一致；配置修改在下一次加载/刷新生效。

**Non-Goals:**

- 整屏入场编排、错峰、方向编排。
- 抖动延迟、抖动方向、逐组件抖动配置。
- AI 流式创建节奏随机。
- 页面配置的历史记录（沿用现有页面属性行为）。

## Decisions

### 1. 配置挂在页面 options 上

```ts
export interface PageAnimationOptions {
  /** 是否启用抖动 */
  jitterEnabled?: boolean;
  /** 抖动最小偏移（ms） */
  jitterMin?: number;
  /** 抖动最大偏移（ms） */
  jitterMax?: number;
}

export interface JsonTypePage {
  ...
  options?: {
    background?: string;
    whiteBoardColor?: string;
    bordered?: boolean;
    borderColor?: string;
    /** 页面动画配置 */
    animation?: PageAnimationOptions;
  };
}
```

语义：

- `jitterMin` 是带符号的最小偏移，只能为 `0` 或负值；`0` 表示不减少。
- `jitterMax` 是非负的最大偏移，只能为 `0` 或正值。
- 实际偏移在 `[jitterMin, jitterMax]` 内均匀随机。
- 默认值 `-100` 与 `200`；默认允许在 `[-100, +200]` 内随机。

理由：页面级行为跟随 `pages` 持久化最自然；导出/导入、刷新、切页都自动生效，不新增开放 API。备选（引擎级全局配置、独立顶层配置）都不满足“按页面独立”。

默认值不写进 JSON，由读取方统一兜底：关闭、最小 -100、最大 200。旧的页面配置不需要迁移。

### 2. 面板结构与间距

在 `PageAttributes` 现有 `LineConfigProvider` 内、边框配置之后追加「动画」块：

- 块标题「动画」，与上方配置用分隔线区分。
- `Line` label「启用抖动」+ `labelTip`「开启后会增加大屏真实感，刷新页面生效」，内容为 `Checkbox`。
- 仅启用时渲染两行：
  - `Line` label「抖动最小」+ `labelTip`「当前动画最多减少延时（-10000毫秒 ~ 0毫秒）」，内容为 `InputNumber`（`min=-10000`、`max=0`、`precision=0`）与右侧重置图标（恢复默认 -100），未配置时展示默认 -100。
  - `Line` label「抖动最大」+ `labelTip`「当前动画最多增加延时（0毫秒 ~ 10000毫秒）」，内容为 `InputNumber`（`min=0`、`max=10000`、`precision=0`）与右侧重置图标（恢复默认 200），未配置时展示默认 200。
- 输入框不再显示单位，单位在提示中说明为毫秒；重置图标复用 `ReloadOutlined` 与 `t("reset")` 提示。页面属性面板内所有 `Line` 行统一 `margin-bottom: 4px`（各分组最后一行除外），保证上方页面配置与「动画」块的行间距一致。
- 修改通过现有 `handleChangeOptions` 写入，并保持 `animation` 对象的其他字段：

```ts
handleChangeAnimation({ jitterMin: -100 });
```

关闭时保留已填的最小/最大值（隐藏输入但不清值），再次开启可复用；页面配置修改不调用 `addHistory`，与现有页面属性一致。

### 3. 抖动计算

在共享模块 `pages/componentAnimation.ts` 增加：

```ts
export const DEFAULT_ANIMATION_JITTER_MIN = 0;
export const DEFAULT_ANIMATION_JITTER_MAX = 200;
export const MIN_ANIMATION_JITTER = -10000;
export const MAX_ANIMATION_JITTER = 10000;

/** 归一化抖动值 */
export function normalizeAnimationJitterValue(
  value: number | undefined,
  fallback: number,
  min: number,
  max: number,
): number;

/** 获取本次加载的抖动偏移 */
export function getAnimationJitterOffset(options?: PageAnimationOptions): number;

/** 计算抖动后的动画时长 */
export function getJitteredAnimationDuration(duration?: number, offset?: number): number;
```

- `normalizeAnimationJitterValue`：非数字回退到给定默认值，其余 round 并 clamp 到给定范围。
- `getAnimationJitterOffset`：未启用返回 0；否则 `min` 按 `[-10000, 0]`（`Math.min(value, 0)`）、`max` 按 `[0, 10000]` 归一化，`span = max - min`，`span <= 0` 返回 0，否则 `Math.round(min + Math.random() * span)`。
- `getJitteredAnimationDuration`：基准时长归一化（缺省 300）加偏移，再 clamp 到 100–99999。
- 随机采用真随机（`Math.random`），只在页面显式开启时发生；默认关闭保证可复现。

### 4. 渲染时机与冻结策略

两个渲染器在组件挂载时读取**当前页**的 `options.animation`，计算一次抖动偏移并冻结：

```ts
const { engine } = useEngineContext();
const [jitterOffset] = useState(() =>
  getAnimationJitterOffset(engine.page.get(engine.config.getCurrentPage())?.options?.animation),
);
const animationDuration = animationClass
  ? `${getJitteredAnimationDuration(componentNode.animation?.duration, jitterOffset)}ms`
  : undefined;
```

- 冻结的是**偏移量**，不是最终时长：组件级时长仍保持响应式，面板改基准时长会得到 `新基准 + 旧偏移`。
- 页面配置变化不会影响已挂载组件，符合“刷新页面生效”；下次挂载/刷新重新读取并重新随机。
- 每个组件各自 `useState` 初始化，互不影响；编辑态和预览态使用同一套逻辑。
- 无 `animation.initial` 时不计算动画类，也不设置时长，抖动自然不参与。
- 页面范围使用当前页；全页面（global）组件也按当前展示页的配置处理。
- 不订阅页面配置变化，避免每个组件都注册页面监听；仅在挂载时读一次引擎状态。

### 5. 持久化与兼容

- 页面配置随 `pages` 自动导出/导入；`RbsEngine.getJSON` 不需要新增字段。
- 旧 JSON 没有 `animation`：读取时按关闭处理，无数据迁移。
- 之前的单值 `jitterRange` 未发布，本次直接替换为 `jitterMin` / `jitterMax`；不做兼容。
- 开放 API（`AddComponentInput`、`updateComponents`）不新增字段，`screen-state-api` 契约不变。
- 页面配置修改不生成历史记录；这是现有页面属性（背景、边框）的一致行为，本次不改变。

## Risks / Trade-offs

- [抖动导致每次加载时长不同、不可复现] → 默认关闭；仅在显式开启时随机；面板提示“刷新页面生效”。
- [输入框允许 0（不减少）] → 0 是“不减少”的边界；输入正数不会写入。默认最小为 -100。
- [默认最小为 -100，动画会在原时长附近上下浮动] → 这是当前默认；希望只增加时把“抖动最小”改为 0。
- [页面配置修改不立即生效，用户可能以为坏了] → tips 明示；组件挂载时才读取，符合“下次加载生效”的语义。
- [冻结偏移 + 响应式基准时长，改基准时不是重新随机] → 记录为设计行为；需要重新随机时刷新页面。
- [页面配置不在历史中] → 与现有页面属性一致；若后续要求可撤销，再单独引入。

## Migration Plan

- 字段可选，旧 JSON 无需迁移；未配置即关闭。
- 单值 `jitterRange` 未发布，直接替换为 `jitterMin` / `jitterMax`。
- 不改构建配置、开放 API 或发布流程。
- 回滚：删除 `options.animation` 或关闭开关即可恢复确定性动画；无数据副作用。
