import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentEvent } from "@rbs-ai/agent-protocol";
import type { AssistantMessage } from "../types";

interface ApiResponse<T> {
  success: boolean;
  errorMsg: string;
  data: T | null;
}

const AGENT_CHANNEL = "0";

function parseAgentEvent(data: string): AgentEvent | null {
  try {
    const event = JSON.parse(data) as AgentEvent | null;
    if (!event || event.type !== "agent_text" || typeof event.payload !== "string") return null;
    return event;
  } catch {
    return null;
  }
}

/** 管理 AI 助手 SSE 连接与展示消息 */
export function useAgentStream() {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const isStreamingRef = useRef(false);
  const taskIdRef = useRef<string | null>(null);
  const pendingStartRef = useRef(false);

  useEffect(() => {
    const source = new EventSource(`/sse/events?channel=${AGENT_CHANNEL}`);

    source.onmessage = (message) => {
      const event = parseAgentEvent(message.data);
      if (!event) return;

      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (!last || last.role === "user") {
          return [...prev, { role: "assistant", text: event.payload }];
        }
        return [...prev.slice(0, -1), { ...last, text: last.text + event.payload }];
      });
    };

    source.onerror = (error) => {
      console.error("[assistant] SSE error:", error);
    };

    return () => source.close();
  }, []);

  const send = useCallback(async (input: string) => {
    if (pendingStartRef.current || isStreamingRef.current) return;
    pendingStartRef.current = true;
    isStreamingRef.current = true;
    setIsStreaming(true);
    setMessages((prev) => [...prev, { role: "user", text: input }]);

    try {
      const response = await fetch("/task/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ input, channel: AGENT_CHANNEL }),
      });
      const result = (await response.json()) as ApiResponse<{ taskId: string }>;

      if (!response.ok || !result.success || !result.data) {
        console.error("[assistant] start task failed:", result.errorMsg);
        taskIdRef.current = null;
        isStreamingRef.current = false;
        setIsStreaming(false);
        return;
      }

      taskIdRef.current = result.data.taskId;
    } catch (error) {
      console.error("[assistant] start task failed:", error);
      taskIdRef.current = null;
      isStreamingRef.current = false;
      setIsStreaming(false);
    } finally {
      pendingStartRef.current = false;
    }
  }, []);

  const stop = useCallback(async () => {
    const taskId = taskIdRef.current;
    if (!taskId) return;

    try {
      const response = await fetch("/task/stop", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ taskId }),
      });
      const result = (await response.json()) as ApiResponse<{ stopped: boolean }>;

      if (!response.ok || !result.success) {
        console.error("[assistant] stop task failed:", result.errorMsg);
        return;
      }

      taskIdRef.current = null;
      isStreamingRef.current = false;
      setIsStreaming(false);
    } catch (error) {
      console.error("[assistant] stop task failed:", error);
    }
  }, []);

  return { messages, isStreaming, onSend: send, onStop: stop };
}
