# @rbs-ai/playground

中文 | [English](./README.en.md)

挂载 `@rbs-ai/editor` SDK 的演示应用，也是仓库唯一的线上部署产物。

## 功能

- 挂载/销毁编辑器 SDK
- 在编辑器画布面板插槽中挂载 AI 助手空壳（`@rbs-ai/ai-assistant`，仅 UI，不接业务逻辑；仅编辑态显示）
- 编辑与预览模式切换
- 加载 `classic`、`multiple_components_interactive` 内置示例
- 调试面板：开发环境默认展示，线上可用地址栏 `?debug=1` 打开

## 启动

在仓库根目录：

```sh
pnpm dev:playground
```

该命令会先构建 `@rbs-ai/editor` 与 `@rbs-ai/ai-assistant` 的 SDK，再启动 playground，默认地址 http://localhost:11001。

只构建 playground：

```sh
pnpm build:playground
```

产物在 `apps/playground/dist`。

## 约束

playground 通过 `workspace:*` 消费 `@rbs-ai/editor` 与 `@rbs-ai/ai-assistant` 的构建产物（`es/`、`types/`、`es/style.css`），不直接引用源码。因此单独运行 playground 前，必须先构建两个 SDK：

```sh
pnpm build:lib
pnpm --filter @rbs-ai/playground dev
```

AI 助手目前是空壳演示：通过编辑器的 `pageCanvasOverlay` 插槽挂在画布面板内，仅编辑态显示；可以展开、切换、拖拽、缩放，但不发送消息、不读写会话状态、不修改大屏。助手的展开形态与竖向聊天框位置会保存在本地，刷新后恢复。
