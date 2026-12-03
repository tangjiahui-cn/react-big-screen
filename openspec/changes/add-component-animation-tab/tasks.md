# Tasks

## 1. 数据模型

- [x] 1.1 在 `packages/editor/src/engine/types.ts` 增加 `ComponentAnimationType`（`fly-up` / `fly-down` / `fly-left` / `fly-right`）、`ComponentAnimationConfig.initial` 与可选的 `duration`，并给 `ComponentNodeType` 增加可选字段 `animation`；验证：`pnpm build:lib` 通过，且 `packages/editor/types/src/engine/types.d.ts` 中出现 `initial` 与 `duration`
- [x] 1.2 为新增类型与字段补单行 JSDoc；验证：符合 `docs/code-comment.md`（说明含义、无句号）

## 2. 动画样式与渲染

- [x] 2.1 新增 `packages/editor/src/pages/componentAnimation.module.less`，定义 `flyUp` / `flyDown` / `flyLeft` / `flyRight` 四个类与 keyframes（ease-out、24px、透明度 0→1、默认 300ms）；验证：`pnpm build:lib` 通过，产物样式中包含四组 keyframes
- [x] 2.2 新增 `packages/editor/src/pages/componentAnimation.ts`，导出方向到类名的映射、时长默认值/最小/最大常量与 `normalizeComponentAnimationDuration`；验证：类型检查通过，缺省返回 300，越界返回 100/99999
- [x] 2.3 修改 `RenderComponentNode`：容器使用条件类名，并按配置设置内联 `animationDuration`；删除原有 `.appear` 用法与 `RenderComponentNode/index.module.less`；验证：全局搜索不再存在无条件的 `styles.appear`，未配置动画时没有动画类与时长
- [x] 2.4 修改 `RenderPreviewComponentNode`：复用同一个 `componentAnimation.module.less`、映射函数与时长归一化；验证：两个渲染器 import 路径一致，预览态未配置时无动画
- [x] 2.5 在 `InstanceType` 增加 `playAnimation`：编辑态实例通过重置容器 CSS 动画实现重放（保留内联时长），预览态实例提供空实现；验证：`pnpm typecheck` 通过，两个 `useRegisterInstance` 调用均满足类型

## 3. 属性面板

- [x] 3.1 新增 `SingleInstanceAttributes/components/Animation/index.tsx` 与 `index.module.less`：`LineConfigProvider labelSpan={7}` + `Line`；第一行为「初次出现」下拉框（`allowClear`、placeholder「关闭」、四个中文选项）与播放图标按钮（`PlayCircleOutlined`）；第二行为「初次动画时长」`InputNumber`（`min=100`、`max=99999`、`precision=0`、单位 ms），仅在已选择动画时渲染；验证：选中组件后面板可见，交互 tab 布局一致
- [x] 3.2 在 `SingleInstanceAttributes` 的 Tabs 中把「动画」插入「数据」与「交互」之间，key 顺序调整为属性 / 数据 / 动画 / 交互 / json；验证：tab 顺序正确，默认仍停在「属性」
- [x] 3.3 交互写入：选择方向时保留已有时长（无时长补默认 300）；修改时长在失焦或回车时写入归一化后的值；清空时移除整个 `animation`；每次修改都 `engine.componentNode.update` + `addHistory`；验证：JSON 中方向与时长正确、历史新增一条，清空后字段消失且时长输入框隐藏
- [x] 3.4 播放图标调用实例的 `playAnimation`，未配置时禁用；验证：点击后按当前方向与时长重放一次，组件数据与历史记录不变
- [x] 3.5 在 `packages/editor/src/i18n/locales/zh.ts`、`en.ts`、`type.ts` 增加 `attributes.animation.title`；验证：切换中英文后 tab 标题分别为「动画」/「animation」，类型检查通过

## 4. 集成验证

- [x] 4.1 执行 `pnpm typecheck`，验证编辑器 SDK、playground 与根脚本类型检查全部通过
- [x] 4.2 执行 `pnpm build:playground`，验证 SDK 与 playground 构建通过，产物包含动画样式
- [x] 4.3 启动 `pnpm dev:playground` 手工验证：配置方向与时长后刷新仍播放；切页回来重播；预览模式重播；拖拽新建组件不播放；修改位置/尺寸不重播；切换动画方向立即播放；修改时长后测试播放使用新时长；清空动画后时长输入框隐藏且不播放
- [x] 4.4 导出 JSON 检查对应节点包含 `animation.initial` 与 `animation.duration`，重新导入后配置与播放行为保持；旧数据只有方向没有时长时按 300ms 播放
