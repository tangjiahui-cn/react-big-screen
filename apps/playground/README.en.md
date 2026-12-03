# @rbs-ai/playground

[中文](./README.md) | English

The demo application that mounts the `@rbs-ai/editor` SDK, and the only artifact deployed online from this repository.

## Features

- Mount / destroy the editor SDK
- Switch between edit and preview modes
- Load the built-in `classic` and `multiple_components_interactive` examples
- Debug panel: shown by default in development, opened on the deployed site with `?debug=1`

## Startup

From the repository root:

```sh
pnpm dev:playground
```

The command builds the `@rbs-ai/editor` SDK first, then starts the playground at http://localhost:11001 by default.

Build the playground only:

```sh
pnpm build:playground
```

The output is in `apps/playground/dist`.

## Constraints

The playground consumes the `@rbs-ai/editor` build artifacts (`es/`, `types/`, `es/style.css`) through `workspace:*`; it never references `packages/editor/src` directly. Therefore, build the editor SDK before running the playground on its own:

```sh
pnpm build:lib
pnpm --filter @rbs-ai/playground dev
```
