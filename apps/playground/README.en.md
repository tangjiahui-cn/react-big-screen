# @rbs-ai/playground

[中文](./README.md) | English

The demo application that mounts the `@rbs-ai/editor` SDK, and the only artifact deployed online from this repository.

## Features

- Mount / destroy the editor SDK
- Mount the AI assistant shell in the editor canvas overlay slot (`@rbs-ai/ai-assistant`; UI only, no business logic, edit mode only)
- Switch between edit and preview modes
- Load the built-in `classic` and `multiple_components_interactive` examples
- Debug panel: shown by default in development, opened on the deployed site with `?debug=1`

## Startup

From the repository root:

```sh
pnpm dev:playground
```

The command builds the `@rbs-ai/editor` and `@rbs-ai/ai-assistant` SDKs first, then starts the playground at http://localhost:11001 by default.

Build the playground only:

```sh
pnpm build:playground
```

The output is in `apps/playground/dist`.

## Constraints

The playground consumes the `@rbs-ai/editor` and `@rbs-ai/ai-assistant` build artifacts (`es/`, `types/`, `es/style.css`) through `workspace:*`; it never references source files directly. Therefore, build both SDKs before running the playground on its own:

```sh
pnpm build:lib
pnpm --filter @rbs-ai/playground dev
```

The AI assistant is a shell demo mounted through the editor's `pageCanvasOverlay` slot inside the canvas panel and shown only in edit mode: it can expand, switch, drag, and resize, but it does not send messages, read or write conversation state, or modify the screen. Its open form and vertical chat rect are saved locally and restored after a refresh.
