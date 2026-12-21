import { useEffect, useRef } from "react";
import { ChatEmpty } from "../ChatEmpty";
import type { AssistantMessage } from "../../types";
import styles from "./index.module.less";

/** 消息区入参 */
export interface MessageAreaProps {
  /** 展示消息 */
  messages: AssistantMessage[];
  /** 选择示例问题 */
  onPickPrompt: (prompt: string) => void;
}

/** 对话消息区 */
export function MessageArea(props: MessageAreaProps) {
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    body.scrollTop = body.scrollHeight;
  }, [props.messages]);

  return (
    <div className={`rbs-ai-body ${styles.component}`} ref={bodyRef}>
      {props.messages.length === 0 ? (
        <ChatEmpty onPick={props.onPickPrompt} />
      ) : (
        <div className='rbs-ai-messages' role='log' aria-label='对话消息' aria-live='polite'>
          {props.messages.map((message, index) => (
            <div key={`${message.role}-${index}`} className={`rbs-ai-message is-${message.role}`}>
              <div className='rbs-ai-message-bubble'>{message.text}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
