# @rbs-ai/playground

[中文](./README.md) | English

The demo application that mounts the `@rbs-ai/editor` SDK, used to demonstrate and debug how the editor and AI assistant are embedded, and the only artifact deployed online from this repository. See [Architecture](../../docs/architecture.md).

## Features

- Mount / destroy the editor SDK
- Mount the AI assistant in the editor canvas overlay slot; the assistant SDK owns its SSE connection and task communication (edit mode only)
- Switch between edit and preview modes
- Load the built-in `classic` and `multiple_components_interactive` examples
- Debug panel: shown by default in development, opened on the deployed site with `?debug=1`

## Install

From the repository root:

```sh
pnpm install
```

This app consumes the two SDKs' build artifacts through `workspace:*`; build them before running.

## Usage

```sh
pnpm dev:playground
```

The command builds the `@rbs-ai/editor` and `@rbs-ai/ai-assistant` SDKs first, then starts the playground at http://localhost:11001 by default.

Build the playground only:

```sh
pnpm build:playground
```

The output is in `apps/playground/dist`.

Run the playground on its own:

```sh
pnpm build:lib
pnpm --filter @rbs-ai/playground dev
```

Start `server/api` (`pnpm dev:api`) before testing AI chat; the dev server proxies `/sse` and `/task` to `http://127.0.0.1:8866`.

The assistant SDK itself opens the SSE connection with `channel=0` and submits the same channel to `/task/start`. Playground only keeps the dev proxy configuration; the backend routes by channel, so multiple pages using the same channel receive the same output, and the backend still runs only one task at a time.

## Examples

- Online playground: https://tangjiahui-cn.github.io/react-big-screen
- Online debug: https://tangjiahui-cn.github.io/react-big-screen?debug=1

## Constraints

- Consumes the `@rbs-ai/editor` and `@rbs-ai/ai-assistant` build artifacts (`es/`, `types/`, `es/style.css`) through `workspace:*`; never references source files directly
- Build both SDKs before running the playground on its own
- The AI assistant is mounted through the editor's `pageCanvasOverlay` slot and shown only in edit mode: it can submit tasks, display streaming `agent_text`, and stop the current task MOCK; it does not create conversation data structures or modify the screen. Its open form and vertical chat rect are saved locally and restored after a refresh

## Contributing

Read [AGENTS.md](../../AGENTS.md) and [docs/principles.md](../../docs/principles.md) before contributing.

## Maintainers

tangjiahui-cn

## License

MIT
