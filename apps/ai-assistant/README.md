# @rbs-ai/ai-assistant

中文 | [English](./README.en.md)

RBS 大屏编辑器的 AI 助手 UI SDK（空壳）。当前只提供三种 UI 形态与交互壳，不接后端、不发送消息、不修改画布。

## 当前能力

- 圆形 AI 入口：父容器右下角，点击展开。
- 横向输入条：宽度跟随父容器（父容器宽度减 24px），高度 126px。
- 竖向聊天框：默认 420×520，可拖标题移动、八向缩放、切换横竖。
- 空态引导、示例问题、输入卡与发送按钮，全部为 UI 空壳。
- 支持 React 组件与命令式 `mountAssistant` 两种接入方式。

## 启动

在仓库根目录：

```sh
pnpm dev:ai
```

默认地址 http://localhost:11002。

构建全部 SDK（editor + assistant）：

```sh
pnpm build:lib
```

只构建助手包：

```sh
pnpm --filter @rbs-ai/ai-assistant build:lib
```

构建命令与 `@rbs-ai/editor` 一致，包内同样是 `build` → `build:lib` → `build:esm`，产物为 `es/index.mjs`、`es/style.css` 与 `types/`。

## 在宿主中使用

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

宿主可自行持久化助手的展开形态与竖向聊天框位置：

```tsx
<AiAssistant
  defaultViewState={savedState}
  onViewStateChange={saveState}
/>
```

SDK 本身不读写浏览器存储。

宿主父容器必须是 `position: relative`；横向输入条的宽度读取该父容器，竖向聊天框使用 `fixed` 定位。

## 约束

- 只做 UI 空壳：不接后端、不接模型、不发送、不修改画布。
- 不依赖 `@rbs-ai/editor`，可挂到任意 React 宿主。
- 样式全部以 `rbs-ai-` 前缀隔离，不引入 antd 全局样式。
- playground 通过 workspace 依赖消费本包，详见 `apps/playground`。
