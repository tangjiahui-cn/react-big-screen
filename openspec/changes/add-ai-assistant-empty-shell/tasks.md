# Tasks

## 1. 包与构建骨架

- [x] 1.1 创建 `apps/ai-assistant` 的 `package.json`、`tsconfig.json`、`vite.config.ts`、`config/vite.buildESM.ts`，配置 `src/main.tsx` 调试入口与 `src/export/index.tsx` SDK 入口；验证 `pnpm --filter @rbs-ai/ai-assistant typecheck` 通过
- [x] 1.2 按 editor 对齐脚本：`build` → `build:lib` → `build:esm`，产出 `es/index.mjs`、`es/style.css`、`types/`；验证 `pnpm --filter @rbs-ai/ai-assistant build:lib` 生成三份产物
- [x] 1.3 新增 `apps/ai-assistant/README.md` 与 `README.en.md`，说明双入口、`build:lib`、挂载要求与“当前为空壳”；验证两份 README 都存在且标题下有 `中文 | English` 切换行

## 2. UI 空壳与 SDK 出口

- [x] 2.1 实现 SDK 出口 `AiAssistant` 组件与 `mountAssistant(el)`，根节点使用相对父容器定位、竖向使用 `fixed`；验证在调试页中可挂载/卸载且不依赖 `@rbs-ai/editor`
- [x] 2.2 实现三态 UI（圆形入口 / 横向输入条 / 竖向聊天框）与父容器宽度计算，使用 `ResizeObserver` 跟随父容器；验证调试页调整父容器宽度时横向输入条宽度同步变化
- [x] 2.3 实现矩形切换图标（横向显示垂直矩形、竖向显示水平矩形）与下划线收起；验证点击外部 / ESC 不收起，收起后保留横竖状态与竖向位置尺寸
- [x] 2.4 实现竖向聊天框的标题拖拽与八向缩放，最小 320×320，限制在视口内；验证拖边/拖角方向正确、状态在切换与收起后恢复
- [x] 2.5 实现空态、示例问题、输入卡与发送空壳；验证示例只填入输入框、点击发送无请求/无消息/无画布变化
- [x] 2.6 落地视觉规范：消息区 `#FAFBFC`、标题栏/输入卡/示例卡纯白、`Assistant` 标题、图标垂直居中、输入卡边框/阴影/聚焦蓝边；验证调试页与设计稿一致，且无全局 antd 样式污染
- [x] 2.7 在 `README.md` 补充 SDK 使用示例（导入组件 / 命令式挂载、样式引入、父容器要求）；验证示例命令与类型签名一致

## 3. playground 接入

- [x] 3.1 在 `apps/playground/package.json` 增加 `@rbs-ai/ai-assistant` workspace 依赖，并在编辑器宿主外层增加相对定位容器、挂载助手；验证 `pnpm --filter @rbs-ai/playground build` 在 assistant SDK 构建后成功
- [x] 3.2 调整根脚本与 turbo 构建顺序：`dev:playground` 先构建 editor 与 assistant，`build:playground` 通过 `^build` 先构建依赖；验证 clean 后执行 `pnpm build:playground` 时 assistant 产物先生成
- [x] 3.3 在 `apps/playground/README.md` / `README.en.md` 标注“AI 助手为空壳演示，不接业务逻辑”；验证两份 README 都有说明

## 4. 根级接入与类型检查

- [x] 4.1 根 `package.json` 增加 `dev:ai` 与统一的 `build:lib`（editor + assistant），并把 assistant SDK 纳入 `typecheck`；验证 `pnpm typecheck` 先构建 assistant SDK 再检查 playground 与 scripts
- [x] 4.2 更新根 `README.md` / `README.en.md` 的仓库结构与命令说明（不修改 `AGENTS.md`，如需修改另行确认）；验证命令与实际脚本一致
- [x] 4.3 确认 `turbo.json` 的 `build` 输出覆盖 `es/`、`types/`、`dist/`，无重复或遗漏；验证 `pnpm build:lib` 与 `pnpm build:playground` 可分别执行

## 5. 集成验证

- [x] 5.1 执行 `pnpm build:lib && pnpm build:playground && pnpm typecheck && pnpm test`，验证全部命令通过
- [x] 5.2 启动 `pnpm dev:playground`，验证 playground 中出现 AI 助手入口，三态切换/拖拽/缩放正常，且 Network 面板无新增请求、大屏内容不被修改
- [x] 5.3 启动 `pnpm dev:ai`，验证空白调试页独立可用，且与 playground 挂载的是同一套 UI
