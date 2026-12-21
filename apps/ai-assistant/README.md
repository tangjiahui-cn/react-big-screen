# @rbs-ai/ai-assistant

中文 | [English](./README.en.md)

RBS 大屏编辑器的 AI 助手 SDK，为大屏编辑器提供独立的助手入口。助手组件自己负责与 agent 后端的 SSE 和 HTTP 通信，并维护展示消息与任务状态；宿主只负责挂载组件和保存视图状态。整体设计见 [架构设计](../../docs/architecture.md)。

## 功能

- 圆形 AI 入口：父容器右下角，点击展开。
- 横向输入条：宽度跟随父容器（父容器宽度减 24px），高度 126px。
- 竖向聊天框：默认 420×520，可拖标题移动、八向缩放、切换横竖。
- 空态引导、消息区、示例问题、输入卡以及发送/停止入口。
- 通过 `GET /sse/events?channel=0` 接收 `agent_text`，通过 `/task/start`、`/task/stop` 控制任务。
- 支持 React 组件与命令式 `mountAssistant` 两种接入方式。

## 安装

本包未发布到 npm，通过 workspace 依赖引入：

```sh
pnpm install
```

宿主在 `package.json` 中添加 `"@rbs-ai/ai-assistant": "workspace:*"`，并先构建本包。

## 使用

在仓库根目录：

```sh
pnpm dev:ai
```

默认地址 http://localhost:11002。

本地联调前先启动 `server/api`（`pnpm dev:api`）；本包的开发服务器将 `/sse` 和 `/task` 代理到 `http://127.0.0.1:8866`。

构建全部 SDK（editor + assistant）：

```sh
pnpm build:lib
```

只构建助手包：

```sh
pnpm --filter @rbs-ai/ai-assistant build:lib
```

构建命令与 `@rbs-ai/editor` 一致，包内同样是 `build` → `build:lib` → `build:esm`，产物为 `es/index.mjs`、`es/style.css` 与 `types/`。

在宿主中使用：

```tsx
import { AiAssistant } from "@rbs-ai/ai-assistant";
import "@rbs-ai/ai-assistant/es/style.css";

export function Host() {
  return (
    <div style={{ position: "relative", width: "100%", height: "100vh" }}>
      <AiAssistant />
    </div>
  );
}
```

命令式挂载：

```ts
import { mountAssistant } from "@rbs-ai/ai-assistant";
import "@rbs-ai/ai-assistant/es/style.css";

const assistant = mountAssistant(document.getElementById("host")!);
assistant.destroy();
```

## API 与配置

`AiAssistant` 入参：

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `className` | `string` | 附加类名 |
| `defaultViewState` | `AssistantViewState` | 初始视图状态 |
| `onViewStateChange` | `(state: AssistantViewState) => void` | 视图状态变化回调 |
| `taskLog` | `AssistantTaskLog` | 任务日志 |
| `onNewConversation` | `() => void` | 新建对话回调 |

`mountAssistant(el: HTMLElement): { destroy: () => void }` 在 `el` 中挂载助手并返回销毁方法。

导出类型：`AiAssistantProps`、`AssistantMessage`、`AssistantTaskLog`、`AssistantTaskStatus`、`AssistantViewState`。

宿主父容器必须是 `position: relative`；横向输入条的宽度读取该父容器，竖向聊天框使用 `fixed` 定位。SDK 本身不读写浏览器存储。

SSE 连接、任务 `taskId` 和展示消息由助手 SDK 管理，发送与停止不需要宿主回调。当前固定使用 `channel=0`；SSE 断开或浏览器刷新后的恢复不在本轮范围内。

## 示例

宿主可自行持久化助手的展开形态与竖向聊天框位置：

```tsx
<AiAssistant
  defaultViewState={savedState}
  onViewStateChange={saveState}
/>
```

## 约束

- 助手 SDK 自身负责 SSE 连接和 task 接口调用，不接真实模型，不修改画布。
- 不依赖 `@rbs-ai/editor`，可挂到任意 React 宿主。
- 样式全部以 `rbs-ai-` 前缀隔离，不引入 antd 全局样式。
- playground 通过 workspace 依赖消费本包，详见 [apps/playground](../playground/README.md)。

## 贡献

提交前先读 [AGENTS.md](../../AGENTS.md) 与 [docs/principles.md](../../docs/principles.md)。

## 维护者

tangjiahui-cn

## 许可

MIT
