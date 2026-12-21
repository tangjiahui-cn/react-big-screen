# @rbs-ai/ai-assistant

[中文](./README.md) | English

The AI assistant SDK for the RBS big-screen editor, providing an independent assistant entry. The assistant component owns SSE and HTTP communication with the agent backend and manages display messages and task state; the host only mounts the component and saves view state. See [Architecture](../../docs/architecture.md).

## Features

- Circular AI entry at the bottom-right of the parent container; click to expand.
- Horizontal input bar: width follows the parent (parent width minus 24px), height 126px.
- Vertical chat box: 420×520 by default; drag the title to move, resize from eight directions, switch between horizontal/vertical.
- Empty state, message area, example prompts, input card, and send/stop control.
- Receives `agent_text` from `GET /sse/events?channel=0` and controls tasks through `/task/start` and `/task/stop`.
- React component and imperative `mountAssistant` entry.

## Install

This package is not published to npm; consume it as a workspace dependency:

```sh
pnpm install
```

Add `"@rbs-ai/ai-assistant": "workspace:*"` to the host's `package.json` and build the package first.

## Usage

From the repository root:

```sh
pnpm dev:ai
```

Default URL: http://localhost:11002.

Start `server/api` (`pnpm dev:api`) before local testing; this package's dev server proxies `/sse` and `/task` to `http://127.0.0.1:8866`.

Build all SDKs (editor + assistant):

```sh
pnpm build:lib
```

Build the assistant package only:

```sh
pnpm --filter @rbs-ai/ai-assistant build:lib
```

The build scripts match `@rbs-ai/editor`: `build` → `build:lib` → `build:esm`, producing `es/index.mjs`, `es/style.css`, and `types/`.

In a host:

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

Imperative mount:

```ts
import { mountAssistant } from "@rbs-ai/ai-assistant";
import "@rbs-ai/ai-assistant/es/style.css";

const assistant = mountAssistant(document.getElementById("host")!);
assistant.destroy();
```

## API / Configuration

`AiAssistant` props:

| Prop | Type | Description |
| --- | --- | --- |
| `className` | `string` | Extra class name |
| `defaultViewState` | `AssistantViewState` | Initial view state |
| `onViewStateChange` | `(state: AssistantViewState) => void` | View state change callback |
| `taskLog` | `AssistantTaskLog` | Task log |
| `onNewConversation` | `() => void` | New conversation callback |

`mountAssistant(el: HTMLElement): { destroy: () => void }` mounts the assistant into `el` and returns a destroy function.

Exported types: `AiAssistantProps`, `AssistantMessage`, `AssistantTaskLog`, `AssistantTaskStatus`, `AssistantViewState`.

The host parent must be `position: relative`; the horizontal bar reads that parent's width, and the vertical chat box uses `fixed` positioning. The SDK itself does not read or write browser storage.

The assistant SDK owns the SSE connection, task `taskId`, and display messages; the host does not provide send/stop callbacks. It currently uses `channel=0`; recovery after an SSE disconnect or browser refresh is out of scope.

## Examples

The host can persist the assistant's open form and vertical chat rect:

```tsx
<AiAssistant
  defaultViewState={savedState}
  onViewStateChange={saveState}
/>
```

## Constraints

- The assistant SDK owns its SSE connection and task API calls; it does not connect to a real model or modify the canvas.
- No dependency on `@rbs-ai/editor`; can mount into any React host.
- All styles are isolated with the `rbs-ai-` prefix and do not import antd global styles.
- The playground consumes this package through a workspace dependency; see [apps/playground](../playground/README.md).

## Contributing

Read [AGENTS.md](../../AGENTS.md) and [docs/principles.md](../../docs/principles.md) before contributing.

## Maintainers

tangjiahui-cn

## License

MIT
