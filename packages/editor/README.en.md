# @rbs-ai/editor

[中文](./README.md) | English

A DSL-driven visual editor built with React 18 and TypeScript, embeddable in React applications through the `RbsEngine` SDK, providing an embeddable canvas and state read/write capability for big-screen editing and agents that build screens from natural language. See [Architecture](../../docs/architecture.md) and [Editor Architecture](../../docs/design/editor-architecture.md).

## Features

- Custom component registration and rendering
- Drag, marquee selection, and multi-select
- Undo / redo history
- Favorites and multi-component interactions
- Multi-page management and remote component loading
- Embedding SDK: canvas overlay slot and screen state API

## Install

```sh
pnpm add @rbs-ai/editor
```

The host provides runtime dependencies such as React 18, ReactDOM, antd, and echarts.

## Usage

```tsx
import { useEffect, useRef } from "react";
import { EXAMPLE, RbsEngine } from "@rbs-ai/editor";
import "antd/dist/antd.min.css";
import "@rbs-ai/editor/es/style.css";

export default function Screen() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const engine = new RbsEngine();
    engine.mount(hostRef.current!).then(() => {
      engine.importJSON(EXAMPLE.classic);
    });

    return () => {
      engine.destroy();
    };
  }, []);

  return <div ref={hostRef} style={{ width: "100vw", height: "100vh" }} />;
}
```

Call `enablePreview()` before importing JSON to switch to the read-only preview mode.

## API / Configuration

### Canvas Overlay Slot

`new RbsEngine({ pageCanvasOverlay })` mounts host UI in the canvas panel, such as an AI assistant entry or a floating toolbar. The overlay renders only in edit mode; it does not appear in preview, is not written to JSON, and does not scale or pan with the canvas.

```tsx
const engine = new RbsEngine({
  pageCanvasOverlay: <MyOverlay />,
});
```

The overlay covers the canvas panel and does not receive pointer events by default; interactive content must set `pointer-events: auto` itself. It is passed when the engine is created and cannot be replaced after mounting.

### Screen State API

After `mount` and `importJSON`, read and write the current screen state through `engine.api`. Calls are rejected before mounting or after destroy, and writes are rejected in preview mode.

```ts
await engine.mount(hostRef.current!);
await engine.importJSON(EXAMPLE.classic);

const screen = await engine.api.getScreen();
const added = await engine.api.addComponent({ cId: "title", x: 40, y: 32 });
await engine.api.updateComponents({ id: added.results[0].id!, changes: { x: 80 } });
await engine.api.removeComponents(added.results[0].id!);
await engine.api.removeAllComponents();
```

| Method | Description |
| --- | --- |
| `getComponents()` | Registered component templates |
| `getComponentNodes()` | Component nodes of the current page |
| `getComponent(id)` | A single component node |
| `getScreen()` | Whole screen JSON |
| `addComponent(input \| input[])` | Add components |
| `updateComponents(input \| input[])` | Update components |
| `removeComponents(id \| id[])` | Remove components |
| `removeAllComponents()` | Remove all components on the current page, including global components |

Write methods return `WriteResult`: an overall `ok` plus per-item results. If any item in a batch is invalid, nothing is written; the invalid item reports its error code and the others report `batch_aborted`. Methods reject when preconditions fail, such as not being mounted or writing in preview mode.

Write calls do not append history records. Read methods return shallow copies, so mutating them does not affect engine state.

## Examples

- Online demo: https://tangjiahui-cn.github.io/react-big-screen
- Example host: [apps/playground](../../apps/playground/README.md)
- Repository and full documentation: https://github.com/tangjiahui-cn/react-big-screen

## Constraints

- The host provides runtime dependencies such as React 18, ReactDOM, antd, and echarts; the SDK does not bundle them
- The canvas overlay renders only in edit mode
- The screen state API rejects calls before mounting or after destroy; preview mode is read-only
- Write calls do not append history records; read methods return shallow copies

## Contributing

Read [AGENTS.md](../../AGENTS.md) and [docs/principles.md](../../docs/principles.md) before contributing.

## Maintainers

tangjiahui-cn

## License

MIT
