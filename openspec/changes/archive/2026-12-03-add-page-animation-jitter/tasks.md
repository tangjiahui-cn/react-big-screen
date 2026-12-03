# Tasks

## 1. 数据与工具

- [x] 1.1 在 `packages/editor/src/engine/types.ts` 增加 `PageAnimationOptions`（`jitterEnabled`、`jitterMin`、`jitterMax`），并给 `JsonTypePage.options` 增加可选 `animation`；验证：`pnpm build:lib` 通过，生成类型中出现该字段
- [x] 1.2 在 `packages/editor/src/pages/componentAnimation.ts` 增加默认值/边界常量（最小偏移 -100、最大偏移 200、偏移边界 -10000/10000）、`normalizeAnimationJitterValue(value, fallback, min, max)`、`getAnimationJitterOffset(options?)` 与 `getJitteredAnimationDuration(duration?, offset?)`；验证：类型检查通过，未启用返回 0，开启后偏移落在 `[jitterMin, jitterMax]`，最终时长 clamp 到 100–99999

## 2. 渲染

- [x] 2.1 修改 `RenderComponentNode`：挂载时读取当前页 `options.animation`，用 `useState` 冻结一次抖动偏移，再与响应式的组件动画时长相加并 clamp；无 `animation.initial` 时不设置动画；验证：`pnpm typecheck` 通过，开启抖动后同一组件多次普通重渲染时长不变
- [x] 2.2 修改 `RenderPreviewComponentNode`：复用同一套偏移与时长计算；验证：预览态与编辑态对同一页面配置的行为一致

## 3. 页面属性面板

- [x] 3.1 在 `PageAttributes` 现有页面配置下方增加「动画」块（标题 + 分隔线），页面属性面板内 `Line` 行间距统一为 4px；包含「启用抖动」`Checkbox` 与 labelTip「开启后会增加大屏真实感，刷新页面生效」；验证：未选中组件时可见，默认未勾选，各行间距一致
- [x] 3.2 勾选后展示「抖动最小」「抖动最大」两个 `InputNumber`（`precision=0`），labelTip 分别为「当前动画最多减少延时（-10000毫秒 ~ 0毫秒）」「当前动画最多增加延时（0毫秒 ~ 10000毫秒）」，输入框右侧各提供重置图标（恢复 -100 / 200）；最小偏移范围 -10000–0、默认 -100，最大偏移范围 0–10000、默认 200；关闭后隐藏输入但保留已填值；验证：勾选/取消勾选时显示状态正确，重置图标恢复默认值
- [x] 3.3 开关与两个数值修改通过 `handleChangeOptions` 写入当前页 `options.animation`，保留对象其他字段；验证：页面配置即时更新，JSON 中对应页面包含 `animation.jitterEnabled/jitterMin/jitterMax`，重置图标也通过 `handleChangeAnimation` 写入默认值，且不新增组件历史记录

## 4. 集成验证

- [x] 4.1 执行 `pnpm typecheck`，验证编辑器 SDK、playground 与根脚本类型检查全部通过
- [x] 4.2 执行 `pnpm build:playground`，验证 SDK 与 playground 构建通过
- [x] 4.3 启动 `pnpm dev:playground` 手工验证：默认关闭时动画时长稳定；开启后最小 -100/最大 200，动画组件时长落在 200–500ms 且各自不同；改为最小 -200/最大 100 后落在 100–400ms；无动画组件不受影响；预览模式同样抖动；修改开关/数值后当前组件不变，刷新后生效
- [x] 4.4 导出 JSON 检查对应页面包含 `animation` 配置，重新导入后启用状态、最小/最大偏移与抖动行为保持；旧 JSON 没有该字段时按关闭处理
