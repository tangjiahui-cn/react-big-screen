import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { ChatEmpty } from "./ChatEmpty";
import { ResizeHandles } from "./ResizeHandles";
import { ChevronIcon } from "./icons/ChevronIcon";
import { CollapseIcon } from "./icons/CollapseIcon";
import { SwitchIcon } from "./icons/SwitchIcon";
import { SendIcon } from "./icons/SendIcon";
import { StopIcon } from "./icons/StopIcon";
import { ChatPlusIcon } from "./icons/ChatPlusIcon";
import { useAgentStream } from "./useAgentStream";
import type {
  AssistantChatRect,
  AssistantMode,
  AssistantTaskLog,
  AssistantViewState,
  ResizeDirection,
} from "./types";
import "./styles.css";

const VERTICAL_WIDTH = 420;
const VERTICAL_HEIGHT = 520;
const MIN_SIZE = 320;
const EDGE = 12;
/** 横向输入条高度 */
const BAR_HEIGHT = 105;
/** 任务日志行可见高度 */
const TASK_ROW_VISIBLE = 32;
/** 任务面板最小高度 */
const TASK_PANEL_MIN_HEIGHT = 160;
/** 任务面板默认高度 */
const TASK_PANEL_DEFAULT_HEIGHT = 350;
const SUGGESTIONS = ["生成销售监控大屏", "改成深色科技风", "添加中国地图", "把图表换成柱状图"];

/** AI 助手入参 */
export interface AiAssistantProps {
  /** 附加类名 */
  className?: string;
  /** 初始视图状态 */
  defaultViewState?: AssistantViewState;
  /** 视图状态变化回调 */
  onViewStateChange?: (state: AssistantViewState) => void;
  /** 任务日志 */
  taskLog?: AssistantTaskLog;
  /** 新建对话回调 */
  onNewConversation?: () => void;
}

type AssistantStyle = CSSProperties & {
  "--rbs-ai-open-width": string;
  "--rbs-ai-chat-left"?: string;
  "--rbs-ai-chat-top"?: string;
  "--rbs-ai-chat-width"?: string;
  "--rbs-ai-chat-height"?: string;
  "--rbs-ai-task-height": string;
};

/**
 * AI 助手
 */
export function AiAssistant(props: AiAssistantProps) {
  const [open, setOpen] = useState(!!props.defaultViewState?.open);
  const [vertical, setVertical] = useState(!!props.defaultViewState?.vertical);
  const [chat, setChat] = useState<AssistantChatRect | null>(props.defaultViewState?.chat ?? null);
  const [input, setInput] = useState("");
  const [openWidth, setOpenWidth] = useState(0);
  const [switching, setSwitching] = useState(false);
  const [morphing, setMorphing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [activeDir, setActiveDir] = useState<ResizeDirection | null>(null);
  const [taskExpanded, setTaskExpanded] = useState(!!props.defaultViewState?.taskExpanded);
  const [taskPanelHeight, setTaskPanelHeight] = useState(
    props.defaultViewState?.taskPanelHeight ?? TASK_PANEL_DEFAULT_HEIGHT,
  );
  const [taskResizing, setTaskResizing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const newChatRef = useRef<HTMLDivElement>(null);
  const newChatButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuItemRef = useRef<HTMLButtonElement>(null);
  const morphingTimerRef = useRef<number | null>(null);
  const onViewStateChangeRef = useRef(props.onViewStateChange);
  const initializedViewStateRef = useRef(false);

  onViewStateChangeRef.current = props.onViewStateChange;

  const { messages, isStreaming, onSend, onStop } = useAgentStream();
  const mode: AssistantMode = open ? (vertical ? "vertical" : "horizontal") : "closed";

  const clampChat = useCallback((next: AssistantChatRect): AssistantChatRect => {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.max(MIN_SIZE, Math.min(next.width, viewportWidth - EDGE * 2));
    const height = Math.max(MIN_SIZE, Math.min(next.height, viewportHeight - EDGE * 2));
    const left = Math.max(EDGE, Math.min(next.left, viewportWidth - width - EDGE));
    const top = Math.max(EDGE, Math.min(next.top, viewportHeight - height - EDGE));
    return {
      left: Math.round(left),
      top: Math.round(top),
      width: Math.round(width),
      height: Math.round(height),
    };
  }, []);

  /** 限制任务面板高度 */
  const clampTaskPanelHeight = useCallback((next: number): number => {
    const rootHeight = rootRef.current?.clientHeight ?? window.innerHeight;
    const maxHeight = Math.max(TASK_PANEL_MIN_HEIGHT, rootHeight - (EDGE + BAR_HEIGHT) - 24);
    return Math.round(Math.max(TASK_PANEL_MIN_HEIGHT, Math.min(next, maxHeight)));
  }, []);

  const initChat = useCallback((): AssistantChatRect => {
    const rect = rootRef.current?.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(VERTICAL_WIDTH, viewportWidth - EDGE * 2);
    const height = Math.min(VERTICAL_HEIGHT, viewportHeight - EDGE * 2);
    const next = clampChat({
      width,
      height,
      left: (rect?.right ?? viewportWidth) - EDGE - width,
      top: (rect?.bottom ?? viewportHeight) - EDGE - height,
    });
    setChat(next);
    return next;
  }, [clampChat]);

  const syncWidth = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    setOpenWidth(Math.max(0, root.clientWidth - EDGE * 2));
    setChat((prev) => (prev ? clampChat(prev) : prev));
    setTaskPanelHeight((prev) => clampTaskPanelHeight(prev));
  }, [clampChat, clampTaskPanelHeight]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    syncWidth();
    const observer = new ResizeObserver(syncWidth);
    observer.observe(root);
    window.addEventListener("resize", syncWidth);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncWidth);
    };
  }, [syncWidth]);

  useEffect(() => {
    if (initializedViewStateRef.current) return;
    initializedViewStateRef.current = true;
    const viewState = props.defaultViewState;
    if (!viewState) return;
    if (viewState.chat) {
      setChat(clampChat(viewState.chat));
    } else if (viewState.open && viewState.vertical) {
      initChat();
    }
  }, [clampChat, initChat, props.defaultViewState]);

  useEffect(() => {
    onViewStateChangeRef.current?.({ open, vertical, chat, taskExpanded, taskPanelHeight });
  }, [open, vertical, chat, taskExpanded, taskPanelHeight]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
    }, 360);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open || !vertical) return;
    const body = bodyRef.current;
    if (!body) return;
    body.scrollTop = body.scrollHeight;
  }, [messages, open, vertical]);

  useEffect(() => {
    return () => {
      if (morphingTimerRef.current) {
        window.clearTimeout(morphingTimerRef.current);
      }
    };
  }, []);

  const withSwitching = useCallback((action: () => void) => {
    setSwitching(true);
    action();
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setSwitching(false));
    });
    window.setTimeout(() => setSwitching(false), 80);
  }, []);

  const startMorphing = useCallback(() => {
    setMorphing(true);
    if (morphingTimerRef.current) {
      window.clearTimeout(morphingTimerRef.current);
    }
    morphingTimerRef.current = window.setTimeout(() => {
      morphingTimerRef.current = null;
      setMorphing(false);
    }, 360);
  }, []);

  const openAssistant = useCallback(() => {
    if (open) return;
    if (vertical) {
      if (!chat) initChat();
      withSwitching(() => setOpen(true));
    } else {
      startMorphing();
      setOpen(true);
    }
  }, [open, vertical, chat, initChat, withSwitching, startMorphing]);

  const collapse = useCallback(() => {
    if (!open) return;
    withSwitching(() => setOpen(false));
    window.setTimeout(() => fabRef.current?.focus({ preventScroll: true }), 40);
  }, [open, withSwitching]);

  const toggleLayout = useCallback(() => {
    withSwitching(() => {
      if (vertical) {
        setVertical(false);
        return;
      }
      initChat();
      setVertical(true);
    });
  }, [vertical, initChat, withSwitching]);

  /** 切换任务面板 */
  const toggleTaskPanel = useCallback(() => {
    setTaskExpanded((prev) => !prev);
  }, []);

  /** 开始拖拽调整任务面板高度 */
  const onTaskResizeStart = (event: ReactPointerEvent<HTMLElement>) => {
    if (!taskExpanded) return;
    event.preventDefault();
    const startY = event.clientY;
    const startHeight = taskPanelHeight;
    setTaskResizing(true);

    const onMove = (moveEvent: PointerEvent) => {
      setTaskPanelHeight(clampTaskPanelHeight(startHeight + startY - moveEvent.clientY));
    };

    const onUp = () => {
      setTaskResizing(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const pickPrompt = useCallback((prompt: string) => {
    setInput(prompt);
    textareaRef.current?.focus({ preventScroll: true });
  }, []);

  const submitInput = useCallback(() => {
    const text = input.trim();
    if (!text || isStreaming || !onSend) return;
    onSend(text);
    setInput("");
  }, [input, isStreaming, onSend]);

  const stopTask = useCallback(() => {
    if (!isStreaming || !onStop) return;
    onStop();
  }, [isStreaming, onStop]);

  /** 切换新建对话菜单 */
  const toggleMenu = useCallback(() => {
    setMenuOpen((prev) => !prev);
  }, []);

  /** 开始新对话 */
  const handleNewConversation = useCallback(() => {
    setMenuOpen(false);
    setInput("");
    props.onNewConversation?.();
    window.requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }));
  }, [props.onNewConversation]);

  useEffect(() => {
    if (!open || vertical) setMenuOpen(false);
  }, [open, vertical]);

  useEffect(() => {
    if (!menuOpen) return;
    menuItemRef.current?.focus({ preventScroll: true });

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || newChatRef.current?.contains(target)) return;
      setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      newChatButtonRef.current?.focus({ preventScroll: true });
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  /** 滚动推荐提问 */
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

  const onHeaderPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!open || !vertical) return;
    event.preventDefault();
    const start = chat ?? initChat();
    const startX = event.clientX;
    const startY = event.clientY;
    setDragging(true);

    const onMove = (moveEvent: PointerEvent) => {
      setChat(
        clampChat({
          ...start,
          left: start.left + moveEvent.clientX - startX,
          top: start.top + moveEvent.clientY - startY,
        }),
      );
    };

    const onUp = () => {
      setDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const onResizeStart = (event: ReactPointerEvent<HTMLDivElement>, dir: ResizeDirection) => {
    if (!open || !vertical) return;
    event.preventDefault();
    const start = chat ?? initChat();
    const startX = event.clientX;
    const startY = event.clientY;
    const right = start.left + start.width;
    const bottom = start.top + start.height;
    setResizing(true);
    setActiveDir(dir);

    const onMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      let left = start.left;
      let top = start.top;
      let width = start.width;
      let height = start.height;

      if (dir.includes("e")) {
        width = Math.max(
          MIN_SIZE,
          Math.min(start.width + dx, window.innerWidth - start.left - EDGE),
        );
      }
      if (dir.includes("w")) {
        left = Math.max(EDGE, Math.min(start.left + dx, right - MIN_SIZE));
        width = right - left;
      }
      if (dir.includes("s")) {
        height = Math.max(
          MIN_SIZE,
          Math.min(start.height + dy, window.innerHeight - start.top - EDGE),
        );
      }
      if (dir.includes("n")) {
        top = Math.max(EDGE, Math.min(start.top + dy, bottom - MIN_SIZE));
        height = bottom - top;
      }

      setChat(clampChat({ left, top, width, height }));
    };

    const onUp = () => {
      setResizing(false);
      setActiveDir(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const layoutLabel = vertical ? "切换为横向输入条" : "切换为竖向聊天框";
  const className = [
    "rbs-ai-root",
    open ? "is-open" : "",
    vertical ? "is-vertical" : "",
    switching ? "is-switching" : "",
    morphing ? "is-morphing" : "",
    dragging ? "is-dragging" : "",
    resizing ? "is-resizing" : "",
    taskResizing ? "is-task-resizing" : "",
    menuOpen ? "is-menu-open" : "",
    props.className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const style: AssistantStyle = {
    "--rbs-ai-open-width": `${openWidth}px`,
    "--rbs-ai-task-height": taskExpanded ? `${taskPanelHeight}px` : `${TASK_ROW_VISIBLE}px`,
    ...(chat
      ? {
          "--rbs-ai-chat-left": `${chat.left}px`,
          "--rbs-ai-chat-top": `${chat.top}px`,
          "--rbs-ai-chat-width": `${chat.width}px`,
          "--rbs-ai-chat-height": `${chat.height}px`,
        }
      : {}),
  };

  const taskLog = props.taskLog;
  const showTask = open && !vertical && !morphing && !!taskLog;
  const taskMeta = taskLog
    ? [
        typeof taskLog.step === "number" && typeof taskLog.total === "number"
          ? `步骤 ${taskLog.step}/${taskLog.total}`
          : "",
        taskLog.elapsed ?? "",
      ].filter(Boolean)
    : [];

  const actions = (
    <div className='rbs-ai-actions'>
      <button
        className='rbs-ai-icon-btn'
        type='button'
        aria-label={layoutLabel}
        data-tooltip={vertical ? "切换输入框" : "切换聊天框"}
        onClick={toggleLayout}
      >
        <SwitchIcon />
      </button>
      <button
        className='rbs-ai-icon-btn'
        type='button'
        aria-label='收起'
        data-tooltip='收起'
        onClick={collapse}
      >
        <CollapseIcon />
      </button>
    </div>
  );

  return (
    <div ref={rootRef} className={className} style={style} data-mode={mode}>
      {showTask && taskLog ? (
        <div className={`rbs-ai-task${taskExpanded ? " is-expanded" : ""}`}>
          <button
            className='rbs-ai-task-head'
            type='button'
            aria-expanded={taskExpanded}
            aria-label={taskExpanded ? "收起任务详情" : "查看完整对话"}
            onClick={toggleTaskPanel}
          >
            <span
              className='rbs-ai-task-handle'
              role='separator'
              aria-orientation='horizontal'
              aria-label='拖拽调整任务面板高度'
              onPointerDown={onTaskResizeStart}
              onClick={(event) => event.stopPropagation()}
            >
              <span className='rbs-ai-task-handle-bar' />
            </span>
            <span className='rbs-ai-task-status' aria-hidden='true'>
              {taskLog.status === "running" ? (
                <span className='rbs-ai-task-spinner' />
              ) : taskLog.status === "failed" ? (
                <span className='rbs-ai-task-failed'>!</span>
              ) : (
                <span className='rbs-ai-task-done'>
                  <svg viewBox='0 0 24 24' aria-hidden='true'>
                    <path d='M4 12l6 6L20 6' />
                  </svg>
                </span>
              )}
            </span>
            <span className='rbs-ai-task-text'>{taskLog.text}</span>
            {taskMeta.map((item, index) => (
              <span key={item} className='rbs-ai-task-meta'>
                {index > 0 ? <span className='rbs-ai-task-sep'>·</span> : null}
                {item}
              </span>
            ))}
            <span className='rbs-ai-task-arrow' aria-hidden='true'>
              <ChevronIcon />
            </span>
          </button>
          <div className='rbs-ai-task-body' />
        </div>
      ) : null}
      <section className='rbs-ai-panel' aria-label='AI 助手' aria-hidden={!open}>
        <div className='rbs-ai-content'>
          {vertical ? actions : null}
          {vertical ? (
            <>
              <header
                className='rbs-ai-header'
                title='按住拖动'
                onPointerDown={onHeaderPointerDown}
              >
                Assistant
              </header>
              <div className='rbs-ai-body' ref={bodyRef}>
                {messages.length === 0 ? (
                  <ChatEmpty onPick={pickPrompt} />
                ) : (
                  <div
                    className='rbs-ai-messages'
                    role='log'
                    aria-label='对话消息'
                    aria-live='polite'
                  >
                    {messages.map((message, index) => (
                      <div
                        key={`${message.role}-${index}`}
                        className={`rbs-ai-message is-${message.role}`}
                      >
                        <div className='rbs-ai-message-bubble'>{message.text}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
          <div className='rbs-ai-input'>
            <textarea
              ref={textareaRef}
              className='rbs-ai-textarea'
              rows={2}
              value={input}
              spellCheck={false}
              placeholder='描述你想搭建的大屏，例如：生成一张华东区域销售监控大屏…'
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing)
                  return;
                event.preventDefault();
                submitInput();
              }}
            />
            <div className='rbs-ai-bar'>
              {!vertical ? (
                <div
                  ref={newChatRef}
                  className={`rbs-ai-new-chat-wrap${menuOpen ? " is-open" : ""}`}
                >
                  <button
                    ref={newChatButtonRef}
                    className='rbs-ai-new-chat'
                    type='button'
                    aria-label='创建新对话'
                    aria-haspopup='menu'
                    aria-expanded={menuOpen}
                    onClick={toggleMenu}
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
              {!vertical ? (
                <div className='rbs-ai-prompts'>
                  <div className='rbs-ai-prompts-left'>
                    <div ref={suggestionsRef} className='rbs-ai-prompts-scroll'>
                      {SUGGESTIONS.map((prompt) => (
                        <button
                          key={prompt}
                          className='rbs-ai-prompt'
                          type='button'
                          onClick={() => pickPrompt(prompt)}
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
                {!vertical ? actions : null}
                {vertical ? (
                  <span className='rbs-ai-hint'>{isStreaming ? "生成中…" : "Enter 发送"}</span>
                ) : null}
                <span className='rbs-ai-send-wrap'>
                  <button
                    className={`rbs-ai-send${isStreaming ? " is-stop" : ""}`}
                    type='button'
                    aria-label={isStreaming ? "停止生成" : "发送消息"}
                    disabled={isStreaming ? !onStop : !input.trim() || !onSend}
                    onClick={isStreaming ? stopTask : submitInput}
                  >
                    {isStreaming ? <StopIcon /> : <SendIcon />}
                  </button>
                  <span className='rbs-ai-tooltip rbs-ai-tooltip-right' role='tooltip'>
                    {isStreaming ? "停止生成" : "发送消息"}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
        {vertical ? <ResizeHandles activeDir={activeDir} onResizeStart={onResizeStart} /> : null}
      </section>
      {open && !vertical ? (
        <div
          ref={menuRef}
          className={`rbs-ai-menu${menuOpen ? " is-open" : ""}`}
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
      <button
        ref={fabRef}
        className='rbs-ai-fab'
        type='button'
        aria-label='打开 AI 助手'
        aria-expanded={open}
        onClick={openAssistant}
      >
        AI
      </button>
    </div>
  );
}
