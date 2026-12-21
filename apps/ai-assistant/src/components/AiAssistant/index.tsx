import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { AssistantActions } from "../AssistantActions";
import { Composer } from "../Composer";
import type { ComposerHandle } from "../Composer";
import { MessageArea } from "../MessageArea";
import { ResizeHandles } from "../ResizeHandles";
import { TaskPanel } from "../TaskPanel";
import { useAgentStream, usePointerDrag } from "../../hooks";
import type {
  AssistantChatRect,
  AssistantMode,
  AssistantTaskLog,
  AssistantViewState,
  ResizeDirection,
} from "../../types";
import styles from "./index.module.less";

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
  const composerRef = useRef<ComposerHandle>(null);
  const morphingTimerRef = useRef<number | null>(null);
  const onViewStateChangeRef = useRef(props.onViewStateChange);
  const initializedViewStateRef = useRef(false);

  onViewStateChangeRef.current = props.onViewStateChange;

  const { messages, isStreaming, onSend, onStop } = useAgentStream();
  const startPointerDrag = usePointerDrag();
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

    startPointerDrag({
      onMove: (moveEvent) => {
        setTaskPanelHeight(clampTaskPanelHeight(startHeight + startY - moveEvent.clientY));
      },
      onEnd: () => setTaskResizing(false),
    });
  };

  const pickPrompt = useCallback((prompt: string) => {
    composerRef.current?.fillInput(prompt);
  }, []);

  const onHeaderPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!open || !vertical) return;
    event.preventDefault();
    const start = chat ?? initChat();
    const startX = event.clientX;
    const startY = event.clientY;
    setDragging(true);

    startPointerDrag({
      onMove: (moveEvent) => {
        setChat(
          clampChat({
            ...start,
            left: start.left + moveEvent.clientX - startX,
            top: start.top + moveEvent.clientY - startY,
          }),
        );
      },
      onEnd: () => setDragging(false),
    });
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

    startPointerDrag({
      onMove: (moveEvent) => {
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
      },
      onEnd: () => {
        setResizing(false);
        setActiveDir(null);
      },
    });
  };

  const className = [
    "rbs-ai-root",
    styles.component,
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
  const actions = (
    <AssistantActions vertical={vertical} onToggleLayout={toggleLayout} onCollapse={collapse} />
  );

  return (
    <div ref={rootRef} className={className} style={style} data-mode={mode}>
      {showTask && taskLog ? (
        <TaskPanel
          taskLog={taskLog}
          expanded={taskExpanded}
          onToggle={toggleTaskPanel}
          onResizeStart={onTaskResizeStart}
        />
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
              <MessageArea messages={messages} onPickPrompt={pickPrompt} />
            </>
          ) : null}
          <Composer
            ref={composerRef}
            open={open}
            vertical={vertical}
            isStreaming={isStreaming}
            menuOpen={menuOpen}
            onMenuOpenChange={setMenuOpen}
            onSend={onSend}
            onStop={onStop}
            onNewConversation={props.onNewConversation}
            actions={actions}
          />
        </div>
        {vertical ? <ResizeHandles activeDir={activeDir} onResizeStart={onResizeStart} /> : null}
      </section>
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
