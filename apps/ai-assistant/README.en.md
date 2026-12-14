# @rbs-ai/ai-assistant

[中文](./README.md) | English

The AI assistant UI SDK (empty shell) for the RBS big-screen editor, providing an independent assistant entry. It currently provides only the three UI forms and their interaction shell: no backend, no sending messages, and no canvas changes; conversations, SSE, and canvas operations will be added later through the separate Agent service. See [Architecture](../../docs/architecture.md).

## Features

- Circular AI entry at the bottom-right of the parent container; click to expand.
- Horizontal input bar: width follows the parent (parent width minus 24px), height 126px.
- Vertical chat box: 420×520 by default; drag the title to move, resize from eight directions, switch between horizontal/vertical.
- Empty state, example prompts, input card, and send button — all UI shell only.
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

Exported types: `AiAssistantProps`, `AssistantTaskLog`, `AssistantTaskStatus`, `AssistantViewState`.

The host parent must be `position: relative`; the horizontal bar reads that parent's width, and the vertical chat box uses `fixed` positioning. The SDK itself does not read or write browser storage.

## Examples

The host can persist the assistant's open form and vertical chat rect:

```tsx
<AiAssistant
  defaultViewState={savedState}
  onViewStateChange={saveState}
/>
```

## Constraints

- UI shell only: no backend, model, sending, or canvas changes.
- No dependency on `@rbs-ai/editor`; can mount into any React host.
- All styles are isolated with the `rbs-ai-` prefix and do not import antd global styles.
- The playground consumes this package through a workspace dependency; see [apps/playground](../playground/README.md).

## Contributing

Read [AGENTS.md](../../AGENTS.md) and [docs/principles.md](../../docs/principles.md) before contributing.

## Maintainers

tangjiahui-cn

## License

MIT
