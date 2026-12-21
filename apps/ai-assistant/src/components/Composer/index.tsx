import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ChatPlusIcon } from "../icons/ChatPlusIcon";
import { SendIcon } from "../icons/SendIcon";
import { StopIcon } from "../icons/StopIcon";
import styles from "./index.module.less";

const SUGGESTIONS = ["生成销售监控大屏", "改成深色科技风", "添加中国地图", "把图表换成柱状图"];

/** 输入区命令 */
export interface ComposerHandle {
  /** 填入提示词并聚焦输入框 */
  fillInput: (prompt: string) => void;
}

/** 输入区入参 */
export interface ComposerProps {
  /** 助手是否展开 */
  open: boolean;
  /** 是否竖向聊天框 */
  vertical: boolean;
  /** 是否正在流式生成 */
  isStreaming: boolean;
  /** 新建对话菜单是否展开 */
  menuOpen: boolean;
  /** 新建对话菜单展开状态变化 */
  onMenuOpenChange: (open: boolean) => void;
  /** 提交用户输入 */
  onSend: (input: string) => void;
  /** 停止当前生成 */
  onStop: () => void;
  /** 新建对话回调 */
  onNewConversation?: () => void;
  /** 横向输入条右侧操作区 */
  actions?: ReactNode;
}

/** 助手输入区与新建对话菜单 */
export const Composer = forwardRef<ComposerHandle, ComposerProps>(function Composer(props, ref) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const newChatRef = useRef<HTMLDivElement>(null);
  const newChatButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuItemRef = useRef<HTMLButtonElement>(null);

  const fillInput = useCallback((prompt: string) => {
    setInput(prompt);
    textareaRef.current?.focus({ preventScroll: true });
  }, []);

  useImperativeHandle(ref, () => ({ fillInput }), [fillInput]);

  useEffect(() => {
    if (!props.open) return;
    const timer = window.setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
    }, 360);
    return () => window.clearTimeout(timer);
  }, [props.open]);

  useEffect(() => {
    if (props.menuOpen && (!props.open || props.vertical)) {
      props.onMenuOpenChange(false);
    }
  }, [props.menuOpen, props.open, props.vertical, props.onMenuOpenChange]);

  useEffect(() => {
    if (!props.menuOpen) return;
    menuItemRef.current?.focus({ preventScroll: true });

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || newChatRef.current?.contains(target)) return;
      props.onMenuOpenChange(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      props.onMenuOpenChange(false);
      newChatButtonRef.current?.focus({ preventScroll: true });
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [props.menuOpen, props.onMenuOpenChange]);

  const submitInput = useCallback(() => {
    const text = input.trim();
    if (!text || props.isStreaming) return;
    props.onSend(text);
    setInput("");
  }, [input, props.isStreaming, props.onSend]);

  const stopTask = useCallback(() => {
    if (!props.isStreaming) return;
    props.onStop();
  }, [props.isStreaming, props.onStop]);

  const handleNewConversation = useCallback(() => {
    props.onMenuOpenChange(false);
    setInput("");
    props.onNewConversation?.();
    window.requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }));
  }, [props.onMenuOpenChange, props.onNewConversation]);

  const scrollSuggestions = useCallback(() => {
    const el = suggestionsRef.current;
    if (!el) return;
    const maxLeft = el.scrollWidth - el.clientWidth;
    if (maxLeft <= 0) return;
    if (el.scrollLeft >= maxLeft - 1) {
      el.scrollTo({ left: 0, behavior: "smooth" });
      return;
    }
    el.scrollTo({
      left: Math.min(el.scrollLeft + el.clientWidth * 0.8, maxLeft),
      behavior: "smooth",
    });
  }, []);

  return (
    <>
      <div className={`rbs-ai-input ${styles.component}`}>
        <textarea
          ref={textareaRef}
          className='rbs-ai-textarea'
          rows={2}
          value={input}
          spellCheck={false}
          placeholder='描述你想搭建的大屏，例如：生成一张华东区域销售监控大屏…'
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            submitInput();
          }}
        />
        <div className='rbs-ai-bar'>
          {!props.vertical ? (
            <div
              ref={newChatRef}
              className={`rbs-ai-new-chat-wrap${props.menuOpen ? " is-open" : ""}`}
            >
              <button
                ref={newChatButtonRef}
                className='rbs-ai-new-chat'
                type='button'
                aria-label='创建新对话'
                aria-haspopup='menu'
                aria-expanded={props.menuOpen}
                onClick={() => props.onMenuOpenChange(!props.menuOpen)}
              >
                <svg className='rbs-ai-icon' viewBox='0 0 24 24' aria-hidden='true'>
                  <path d='M12 5v14M5 12h14' />
                </svg>
              </button>
              <span className='rbs-ai-tooltip' role='tooltip'>
                创建新对话
              </span>
            </div>
          ) : null}
          {!props.vertical ? (
            <div className='rbs-ai-prompts'>
              <div className='rbs-ai-prompts-left'>
                <div ref={suggestionsRef} className='rbs-ai-prompts-scroll'>
                  {SUGGESTIONS.map((prompt) => (
                    <button
                      key={prompt}
                      className='rbs-ai-prompt'
                      type='button'
                      onClick={() => fillInput(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
                <button
                  className='rbs-ai-prompts-next'
                  type='button'
                  aria-label='查看更多推荐'
                  onClick={scrollSuggestions}
                >
                  ›
                </button>
              </div>
            </div>
          ) : null}
          <div className='rbs-ai-bar-right'>
            {!props.vertical ? props.actions : null}
            {props.vertical ? (
              <span className='rbs-ai-hint'>{props.isStreaming ? "生成中…" : "Enter 发送"}</span>
            ) : null}
            <span className='rbs-ai-send-wrap'>
              <button
                className={`rbs-ai-send${props.isStreaming ? " is-stop" : ""}`}
                type='button'
                aria-label={props.isStreaming ? "停止生成" : "发送消息"}
                disabled={!props.isStreaming && !input.trim()}
                onClick={props.isStreaming ? stopTask : submitInput}
              >
                {props.isStreaming ? <StopIcon /> : <SendIcon />}
              </button>
              <span className='rbs-ai-tooltip rbs-ai-tooltip-right' role='tooltip'>
                {props.isStreaming ? "停止生成" : "发送消息"}
              </span>
            </span>
          </div>
        </div>
      </div>
      {props.open && !props.vertical ? (
        <div
          ref={menuRef}
          className={`rbs-ai-menu${props.menuOpen ? " is-open" : ""}`}
          role='menu'
          aria-label='对话操作'
        >
          <button
            ref={menuItemRef}
            className='rbs-ai-menu-item'
            type='button'
            role='menuitem'
            onClick={handleNewConversation}
          >
            <ChatPlusIcon />
            <span className='rbs-ai-menu-item-label'>创建新对话</span>
            <span className='rbs-ai-menu-item-en'>new chat</span>
            <span className='rbs-ai-menu-item-hint'>开始一个全新的对话</span>
          </button>
        </div>
      ) : null}
    </>
  );
});
