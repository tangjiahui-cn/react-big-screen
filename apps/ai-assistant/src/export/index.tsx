import { createRoot } from "react-dom/client";
import { AiAssistant } from "../components/AiAssistant";

export { AiAssistant } from "../components/AiAssistant";
export type { AiAssistantProps } from "../components/AiAssistant";
export type {
  AssistantMessage,
  AssistantTaskLog,
  AssistantTaskStatus,
  AssistantViewState,
} from "../types";

/** 挂载 AI 助手，返回销毁方法 */
export function mountAssistant(el: HTMLElement): { destroy: () => void } {
  const container = document.createElement("div");
  container.className = "rbs-ai-mount";
  el.appendChild(container);
  const root = createRoot(container);
  root.render(<AiAssistant />);
  return {
    destroy() {
      root.unmount();
      container.remove();
    },
  };
}
