# @rbs-ai/agent-protocol

Shared protocol types for AI assistant streaming events between the frontend and backend.

## Event

```ts
type AgentEvent = {
  type: "agent_text";
  payload: string;
};
```

For `agent_text`, `payload` is the newly arrived text fragment. The frontend appends it in arrival order and does not treat it as a full message.

This package currently defines only this event type, with no event ID, sequence number, or end event. It exports types only and contains no runtime logic.

## Usage

```ts
import type { AgentEvent } from "@rbs-ai/agent-protocol";
```

When adding an event, extend the `AgentEvent` union without changing the meaning of existing events.

## Contributing

Read [AGENTS.md](../../AGENTS.md) and [docs/principles.md](../../docs/principles.md) before contributing.
