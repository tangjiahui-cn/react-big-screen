# @rbs-ai/playground

中文 | [English](./README.en.md)

挂载 `@rbs-ai/editor` SDK 的演示应用，用于演示与调试编辑器与 AI 助手的嵌入方式，也是仓库唯一的线上部署产物。整体设计见 [架构设计](../../docs/architecture.md)。

## 功能

- 挂载/销毁编辑器 SDK
- 在编辑器画布面板插槽中挂载 AI 助手；SSE 连接和 task 通信由 AI 助手 SDK 负责（仅编辑态显示）
- 编辑与预览模式切换
- 加载 `classic`、`multiple_components_interactive` 内置示例
- 调试面板：开发环境默认展示，线上可用地址栏 `?debug=1` 打开

## 安装

在仓库根目录：

```sh
pnpm install
```

本应用通过 `workspace:*` 消费两个 SDK 的构建产物，运行前需先构建它们。

## 使用

```sh
pnpm dev:playground
```

该命令会先构建 `@rbs-ai/editor` 与 `@rbs-ai/ai-assistant` 的 SDK，再启动 playground，默认地址 http://localhost:11001。

只构建 playground：

```sh
pnpm build:playground
```

产物在 `apps/playground/dist`。

单独运行 playground：

```sh
pnpm build:lib
pnpm --filter @rbs-ai/playground dev
```

联调 AI 对话前先启动 `server/api`（`pnpm dev:api`）；开发服务器将 `/sse` 和 `/task` 代理到 `http://127.0.0.1:8866`。

AI 助手 SDK 自己固定使用 `channel=0` 建立 SSE 连接，并在 `/task/start` 中提交同一个 channel。playground 只保留开发代理配置；后端按 channel 路由，多个页面使用同一个 channel 时会收到相同输出，整个后端仍只运行一个 task。

## 示例

- 在线 playground：https://tangjiahui-cn.github.io/react-big-screen
- 在线调试：https://tangjiahui-cn.github.io/react-big-screen?debug=1

## 约束

- 通过 `workspace:*` 消费 `@rbs-ai/editor` 与 `@rbs-ai/ai-assistant` 的构建产物（`es/`、`types/`、`es/style.css`），不直接引用源码
- 单独运行前必须构建两个 SDK
- AI 助手通过编辑器 `pageCanvasOverlay` 插槽挂载，只在编辑态显示：支持输入任务、流式展示 `agent_text` 和停止当前 task MOCK；不建立对话数据结构，不修改大屏。展开形态与竖向聊天框位置保存在本地并在刷新后恢复

## 贡献

提交前先读 [AGENTS.md](../../AGENTS.md) 与 [docs/principles.md](../../docs/principles.md)。

## 维护者

tangjiahui-cn

## 许可

MIT
