/**
 * API 调试面板
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { Select } from "antd";
import { useCallback, useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { ComponentNodeType, RegisteredComponent, RbsScreenApi } from "@rbs-ai/editor";
import QueryTab from "./QueryTab";
import AddTab from "./AddTab";
import UpdateTab from "./UpdateTab";
import RemoveTab from "./RemoveTab";
import AiMockTab from "./AiMockTab";
import CallLog from "./CallLog";
import "./index.css";
import { useApiCall, type ApiCallRecord } from "./useApiCall";

const DEFAULT_WIDTH = 320;
const MIN_WIDTH = 320;
const MAX_WIDTH = 720;
const DEFAULT_LOG_HEIGHT = 220;
const MIN_LOG_HEIGHT = 96;
const MIN_CONTENT_HEIGHT = 140;
const EXPANDED_STORAGE_KEY = "rbs.playground.apiDebug.expanded";

type DebugKind = "query" | "add" | "update" | "remove" | "ai_mock";

const KIND_OPTIONS = [
  { value: "ai_mock", label: "AI_MOCK" },
  { value: "query", label: "查询" },
  { value: "add", label: "新增" },
  { value: "update", label: "更新" },
  { value: "remove", label: "删除" },
];

/** 限制面板宽度 */
function clampWidth(width: number): number {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width));
}

/** 读取面板展开状态 */
function readExpanded(): boolean {
  try {
    const value = window.localStorage.getItem(EXPANDED_STORAGE_KEY);
    return value === null ? true : value === "1";
  } catch {
    return true;
  }
}

/** 保存面板展开状态 */
function writeExpanded(expanded: boolean): void {
  try {
    window.localStorage.setItem(EXPANDED_STORAGE_KEY, expanded ? "1" : "0");
  } catch {
    // 本地存储不可用时忽略
  }
}

export interface ApiDebugPanelProps {
  getApi: () => RbsScreenApi | undefined;
  mode: "edit" | "preview";
  ready: boolean;
}

export default function ApiDebugPanel(props: ApiDebugPanelProps) {
  const { getApi, mode, ready } = props;
  const [expanded, setExpanded] = useState(readExpanded);
  const [kind, setKind] = useState<DebugKind>("ai_mock");
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [resizing, setResizing] = useState(false);
  const [logHeight, setLogHeight] = useState(DEFAULT_LOG_HEIGHT);
  const [logResizing, setLogResizing] = useState(false);
  const [templates, setTemplates] = useState<RegisteredComponent[]>([]);
  const [nodes, setNodes] = useState<ComponentNodeType[]>([]);
  const { records, call, clear } = useApiCall();

  const api = getApi();

  const refresh = useCallback(async () => {
    const currentApi = getApi();
    if (!currentApi) {
      setTemplates([]);
      setNodes([]);
      return;
    }
    try {
      const [components, componentNodes] = await Promise.all([
        currentApi.getComponents(),
        currentApi.getComponentNodes(),
      ]);
      setTemplates(components);
      setNodes(componentNodes);
    } catch {
      setTemplates([]);
      setNodes([]);
    }
  }, [getApi]);

  useEffect(() => {
    if (!expanded) return;
    void refresh();
  }, [expanded, mode, ready, refresh]);

  useEffect(() => {
    writeExpanded(expanded);
  }, [expanded]);

  async function handleReplay(record: ApiCallRecord) {
    const currentApi = getApi();
    if (!currentApi) return;
    await call(record.method, record.request, () =>
      (currentApi as any)[record.method](record.request),
    );
    await refresh();
  }

  function handleResizeStart(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const target = event.currentTarget;
    const startX = event.clientX;
    const startWidth = width;
    target.setPointerCapture(event.pointerId);
    setResizing(true);

    const handleMove = (moveEvent: PointerEvent) => {
      setWidth(clampWidth(startWidth - (moveEvent.clientX - startX)));
    };
    const handleEnd = () => {
      setResizing(false);
      if (target.hasPointerCapture(event.pointerId)) {
        target.releasePointerCapture(event.pointerId);
      }
      target.removeEventListener("pointermove", handleMove);
      target.removeEventListener("pointerup", handleEnd);
      target.removeEventListener("pointercancel", handleEnd);
    };

    target.addEventListener("pointermove", handleMove);
    target.addEventListener("pointerup", handleEnd);
    target.addEventListener("pointercancel", handleEnd);
  }

  function handleLogResizeStart(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const target = event.currentTarget;
    const startY = event.clientY;
    const startHeight = logHeight;
    const panel = target.closest(".apiDebug") as HTMLElement | null;
    const content = panel?.querySelector<HTMLElement>(".apiDebug__content");
    const fixedHeight =
      panel && content ? panel.clientHeight - content.clientHeight - startHeight : 0;
    const maxHeight = panel
      ? Math.max(MIN_LOG_HEIGHT, panel.clientHeight - fixedHeight - MIN_CONTENT_HEIGHT)
      : MIN_LOG_HEIGHT;
    target.setPointerCapture(event.pointerId);
    setLogResizing(true);

    const handleMove = (moveEvent: PointerEvent) => {
      const next = startHeight - (moveEvent.clientY - startY);
      setLogHeight(Math.min(maxHeight, Math.max(MIN_LOG_HEIGHT, next)));
    };
    const handleEnd = () => {
      setLogResizing(false);
      if (target.hasPointerCapture(event.pointerId)) {
        target.releasePointerCapture(event.pointerId);
      }
      target.removeEventListener("pointermove", handleMove);
      target.removeEventListener("pointerup", handleEnd);
      target.removeEventListener("pointercancel", handleEnd);
    };

    target.addEventListener("pointermove", handleMove);
    target.addEventListener("pointerup", handleEnd);
    target.addEventListener("pointercancel", handleEnd);
  }

  return (
    <div className='apiDebug__shell'>
      {expanded ? (
        <div
          className={`apiDebug__resizer${resizing ? " apiDebug__resizer--active" : ""}`}
          role='separator'
          aria-orientation='vertical'
          title='拖拽调整宽度，双击复位'
          onPointerDown={handleResizeStart}
          onDoubleClick={() => setWidth(DEFAULT_WIDTH)}
        />
      ) : null}
      <button
        className={`apiDebug__rail ${expanded ? "apiDebug__rail--open" : "apiDebug__rail--closed"}`}
        aria-label={expanded ? "收起调试面板" : "展开调试面板"}
        title={expanded ? "收起调试面板" : "展开调试面板"}
        onClick={() => setExpanded(!expanded)}
      >
        <svg
          width='16'
          height='16'
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2.2'
          strokeLinecap='round'
          strokeLinejoin='round'
        >
          <path d={expanded ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
        </svg>
        <span className='apiDebug__railText'>{expanded ? "收起调试" : "展开调试"}</span>
      </button>
      <aside
        className={`apiDebug ${expanded ? "apiDebug--open" : "apiDebug--closed"}`}
        style={expanded ? { width, transition: resizing ? "none" : undefined } : undefined}
      >
        {expanded ? (
          <>
            <div className='apiDebug__head'>
              <span className='apiDebug__title'>SDK API 调试</span>
            </div>
            <div className='apiDebug__status'>
              mode: {mode} | ready: {ready ? "true" : "false"} | api: v{api?.version ?? "-"}
            </div>
            <div className='apiDebug__kind'>
              <span className='apiDebug__label'>调试类型</span>
              <Select
                size='small'
                style={{ flex: 1 }}
                value={kind}
                options={KIND_OPTIONS}
                onChange={(value) => setKind(value as DebugKind)}
              />
            </div>
            <div className='apiDebug__content'>
              <div className='apiDebug__pane' hidden={kind !== "query"}>
                <QueryTab api={api} nodes={nodes} templates={templates} call={call} />
              </div>
              <div className='apiDebug__pane' hidden={kind !== "add"}>
                <AddTab api={api} templates={templates} call={call} refresh={refresh} />
              </div>
              <div className='apiDebug__pane' hidden={kind !== "update"}>
                <UpdateTab api={api} nodes={nodes} call={call} refresh={refresh} />
              </div>
              <div className='apiDebug__pane' hidden={kind !== "remove"}>
                <RemoveTab api={api} nodes={nodes} call={call} refresh={refresh} />
              </div>
              <div className='apiDebug__pane' hidden={kind !== "ai_mock"}>
                <AiMockTab
                  getApi={getApi}
                  mode={mode}
                  ready={ready}
                  call={call}
                  refresh={refresh}
                />
              </div>
            </div>
            <div className='apiDebug__logArea' style={{ height: logHeight }}>
              <div
                className={`apiDebug__logResizer${
                  logResizing ? " apiDebug__logResizer--active" : ""
                }`}
                role='separator'
                aria-orientation='horizontal'
                title='拖拽调整调用记录高度，双击复位'
                onPointerDown={handleLogResizeStart}
                onDoubleClick={() => setLogHeight(DEFAULT_LOG_HEIGHT)}
              />
              <CallLog records={records} onClear={clear} onReplay={handleReplay} />
            </div>
          </>
        ) : null}
      </aside>
    </div>
  );
}
