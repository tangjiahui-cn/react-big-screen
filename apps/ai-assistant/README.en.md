# @rbs-ai/ai-assistant

[中文](./README.md) | English

The AI assistant UI SDK (empty shell) for the RBS big-screen editor. It only provides the three UI forms and their interaction shell; it does not connect to a backend, send messages, or modify the canvas.

## Features

- Circular AI entry at the bottom-right of the parent container; click to expand.
- Horizontal input bar: width follows the parent (parent width minus 24px), height 126px.
- Vertical chat box: 420×520 by default; drag the title to move, resize from eight directions, switch between horizontal/vertical.
- Empty state, example prompts, input card, and send button — all UI shell only.
- React component and imperative `mountAssistant` entry.

## Startup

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

The build script matches `@rbs-ai/editor`: `build` → `build:lib` → `build:esm`, producing `es/index.mjs`, `es/style.css`, and `types/`.

## Use in a host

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

The host can persist the assistant's open form and vertical chat rect:

```tsx
<AiAssistant
  defaultViewState={savedState}
  onViewStateChange={saveState}
/>
```

The SDK itself does not read or write browser storage.

The host parent must be `position: relative`; the horizontal bar reads that parent's width, and the vertical chat box uses `fixed` positioning.

## Constraints

- UI shell only: no backend, model, sending, or canvas changes.
- No dependency on `@rbs-ai/editor`; can mount into any React host.
- All styles are isolated with the `rbs-ai-` prefix and do not import antd global styles.
- The playground consumes this package through a workspace dependency; see `apps/playground`.
