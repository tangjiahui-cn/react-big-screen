# Design

## Context

编辑器目前没有组件级入场动画配置；现有的渲染器在容器上无条件加 `.appear`（0.3s 上浮），对所有组件生效，且无法按组件选择方向、时长或跳过。属性面板的 tab 结构在 `SingleInstanceAttributes` 中定义，顺序为「属性、数据、交互、json」；属性项通过 `Line` + `LineConfigProvider` 布局，修改走 `engine.componentNode.update` 并调用 `addHistory`。

组件数据 `ComponentNodeType` 是唯一可持久化的事实来源；编辑态渲染器 `RenderComponentNode` 和预览态渲染器 `RenderPreviewComponentNode` 各自维护实例（`InstanceType`），实例层是运行时行为入口。

## Goals / Non-Goals

**Goals:**

- 动画是组件实例的可持久化属性，包含方向与时长，随 JSON 导出、导入、刷新保持。
- 属性面板可配置四种初次出现动画与时长，并可手动测试播放。
- 编辑态和预览态按配置播放；未配置时不播放。
- 替换现有无条件的 `.appear` 动画，不新增全局动画行为。

**Non-Goals:**

- 不改变开放状态 API 的入参与可写字段（`AddComponentInput` / `WRITABLE_COMPONENT_NODE_KEYS`）。
- 缓动曲线与进入距离不可配置。
- 不做滚动、悬停、循环等非「初次出现」动画。
- 不实现批量设置多选组件动画（沿用多选面板编辑单个实例的现有行为）。

## Decisions

### 1. 动画配置挂在 `ComponentNodeType` 上

新增：

```ts
export type ComponentAnimationType = "fly-up" | "fly-down" | "fly-left" | "fly-right";

export interface ComponentAnimationConfig {
  /** 初次出现动画 */
  initial?: ComponentAnimationType;
  /** 初次出现动画时长（ms） */
  duration?: number;
}
```

`ComponentNodeType.animation?: ComponentAnimationConfig`。

理由：

- 动画是单个实例的视觉属性，和 `lock`、`show`、`level` 同类；放进 `options` 会污染组件自身的配置语义，且每个组件都要自己实现动画。
- 不放在 `BaseComponent`（模板）上，避免模板默认值让拖拽新建的组件也带动画。
- 用对象而不是直接字符串，是为了容纳时长，并让后续「再次出现 / 悬停」等配置能扩展。

备选：扁平字段 `animation?: ComponentAnimationType`（无法容纳时长）；独立持久化映射表（多一份 id 映射，增删组件要同步，放弃）。

### 2. 时长的默认值与边界

- 未配置 `duration` 时按 300ms 播放（沿用原动画时长）。
- 时长统一收敛到 `100–99999`：面板写入与渲染读取都经过同一个 `normalizeComponentAnimationDuration`，避免手改 JSON 或越界输入产生不可控值。
- 默认值、最小值、最大值与映射函数集中放在共享模块 `componentAnimation.ts`，面板的 `InputNumber` 直接复用这些常量。

### 3. 渲染：数据驱动 + 共享 CSS Module

- 新增共享样式 `packages/editor/src/pages/componentAnimation.module.less`，定义 `.flyUp / .flyDown / .flyLeft / .flyRight` 与对应 keyframes，统一 `ease-out`、`opacity: 0 → 1`、位移 24px，默认时长 300ms。
- 新增 `packages/editor/src/pages/componentAnimation.ts`，导出：
  - `getComponentAnimationClass(initial?)`：取值映射到 CSS Module 类名；
  - `normalizeComponentAnimationDuration(duration?)`：缺省 300、截断到 100–99999；
  - `MIN/MAX/DEFAULT` 时长常量。
- `RenderComponentNode` 与 `RenderPreviewComponentNode` 的容器使用条件类名，并在有动画时通过内联 `animationDuration` 覆盖默认时长；未配置时两者都不设置。
- 删除当前无条件的 `.appear` 实现，`RenderComponentNode/index.module.less` 不再承载动画样式。

方向映射：`fly-up` 起点 `translateY(24px)`（下方进入向上）、`fly-down` 起点 `translateY(-24px)`、`fly-left` 起点 `translateX(24px)`、`fly-right` 起点 `translateX(-24px)`。

为什么不使用动画库：单个位移 + 淡入用 CSS keyframes 足够，引入库会增加编辑器 SDK 体积和新的运行时概念。

### 4. 播放时机

CSS 动画在类名被应用时启动：

- 组件挂载且配置存在 → 播放一次；
- 修改动画方向导致类名变化 → 立即播放新动画（对应「切换动画立即预览」）；
- 只修改时长时，内联 `animationDuration` 变化，正在播放的动画按新时长继续，不会重新挂载；
- 修改其他属性不会重新挂载，也不会改变类名 → 不重播；
- 刷新、切页、预览重新挂载 → 按配置重播。

### 5. 手动测试播放走 Instance 层

在 `InstanceType` 增加：

```ts
playAnimation: () => void;
```

`ScopeRenderComponentNode` 的实现读取当前容器 DOM，重置 CSS 动画后恢复：

```ts
playAnimation() {
  const dom = containerDomRef.current;
  if (!dom) return;
  dom.style.animation = "none";
  void dom.offsetWidth;
  dom.style.animation = "";
}
```

内联的 `animationDuration` 不会被这个重置清掉，重放时仍使用当前配置的时长。

理由：实例层本来就是运行时行为入口（`getContainerDom` 已在其中），面板通过 `useSingleSelectedInstance()` 已能拿到实例；不需要新增事件总线，也不需要面板了解 CSS Module 类名。

`RenderPreviewComponentNode` 的实例注册补一个空实现（预览态没有测试按钮）。测试播放不写组件数据、不调用 `update`，因此不产生历史记录。

备选：模块级事件总线按 id 广播（多一个概念、要维护订阅生命周期）；面板直接操作 DOM（把动画类名知识泄漏到面板）。均放弃。

### 6. 属性面板接入

- 在 `SingleInstanceAttributes` 的 Tabs 中插入「动画」：key 顺序调整为 `1 属性 / 2 数据 / 3 动画 / 4 交互 / 5 json`，`defaultActiveKey` 仍为 `1`。
- 新增 `SingleInstanceAttributes/components/Animation/index.tsx` 与 `index.module.less`：
  - 结构参考 `Interactive`：`LineConfigProvider labelSpan={7}` + 容器 `padding: 12px 16px`、纵向 `gap: 8px`；
  - 第一行 `Line` label「初次出现」：`Select`（`size="small"`、`allowClear`、placeholder「关闭」、四选项）+ 播放图标按钮（`Button size="small" type="text" icon={<PlayCircleOutlined />}`，带 `aria-label`/`Tooltip`）；
  - 第二行 `Line` label「初次动画时长」：`InputNumber`（`size="small"`、`min=100`、`max=99999`、`precision=0`、右侧单位「ms」），仅在 `animation.initial` 存在时渲染；输入过程只更新本地状态，失焦或回车时归一化并写入，避免逐字符 clamp 与历史记录噪声；
  - 选项文案：`fly-up` 向上飞入、`fly-down` 向下飞入、`fly-left` 向左飞入、`fly-right` 向右飞入；
  - 选择：写入 `animation.initial`，保留已有时长，没有时长时补默认值；清空：移除整个 `animation`；时长修改：写入 `normalizeComponentAnimationDuration(value)`；
  - 三种修改都调用 `engine.componentNode.update` 并 `addHistory`（如「设置组件动画」「取消组件动画」「修改初次动画时长」）；
  - 播放按钮 `disabled={!componentNode?.animation?.initial}`，点击调用 `instance?.playAnimation()`。
- 多选面板 `MultipleInstanceAttributes` 复用 `SingleInstanceAttributes`，自动获得该 tab，作用于当前选中的实例。
- i18n：`attributes.animation.title` 加入 zh（「动画」）、en（「animation」）与 `type.ts`；tab 标题使用 `t()`，其余控制项沿用属性面板现有中文文案风格。

### 7. 同步预览态

预览态渲染器应用同样的条件类名与内联时长，保证「刷新 / 预览仍播放」的语义完整；预览态实例的 `playAnimation` 为空实现。

## Risks / Trade-offs

- [每次挂载都会重播（切页、显隐、刷新、预览）] → 这是「初次出现」动画的预期语义；如果后续需要只播一次，再引入已播放标记，不在本次范围。
- [选择动画后立即播放] → 作为即时反馈保留；若用户希望「只在点播放图标时预览」，可后续把选择改为仅保存、不触发播放。
- [运行中修改时长] → 内联 `animationDuration` 变化会让正在播放的动画按新时长继续，不做重启；需要重启时可点播放图标。
- [动画期间容器有 `transform`，产生临时层叠上下文] → 动画没有 `fill-mode`，结束后 `transform` 回到 `none`；拖拽计算使用节点坐标而非 DOM 矩形，风险可接受。
- [锁定组件的内联 `opacity: 0.75` 会被动画期间的 `opacity` 覆盖] → 动画结束后恢复 0.75，仅短暂高亮；锁定组件配置动画属于少数场景，接受。
- [超长时长（如 99999ms）] → 用户显式允许；动画期间组件保持在进入状态，不额外处理。
- [播放按钮依赖已保存的配置] → 面板修改会立即写入，按钮点击时配置已生效；未配置时按钮禁用。
- [每次修改都新增一条历史记录] → 与现有属性面板的修改行为一致；动画配置属于可撤销的数据变更。
- [共享 CSS Module 被两个渲染器引用] → 必须保证两个渲染器 import 同一个文件，否则类名 hash 不一致；在 tasks 中明确检查。

## Migration Plan

- 字段可选，旧 JSON 没有 `animation` → 不播放，向后兼容，无需数据迁移。
- 旧数据有 `initial` 但没有 `duration` → 按默认 300ms 播放，不写回数据。
- 替换当前无条件的 `.appear`：先落共享动画模块，再改两个渲染器，最后移除旧模块；避免中间状态同时存在两套动画。
- 不改变 SDK 构建配置与开放 API 契约，无发布迁移动作。
