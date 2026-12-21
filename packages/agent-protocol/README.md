# @rbs-ai/agent-protocol

AI 助手流式事件的前后端共享协议类型。

## 事件

```ts
type AgentEvent = {
  type: "agent_text";
  payload: string;
};
```

`agent_text` 的 `payload` 表示本次新增的文本片段，前端按到达顺序追加，不把它当作完整文本。

当前只有这一种事件类型，不包含事件 ID、序号和结束事件。协议包只导出类型，不包含运行时逻辑。

## 使用

```ts
import type { AgentEvent } from "@rbs-ai/agent-protocol";
```

新增事件时扩展 `AgentEvent` 联合类型，不要改变现有事件的字段含义。

## 贡献

提交前先读 [AGENTS.md](../../AGENTS.md) 与 [docs/principles.md](../../docs/principles.md)。
