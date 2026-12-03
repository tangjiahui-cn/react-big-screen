/**
 * API 调试面板
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { Button, Tabs } from "antd";
import { useCallback, useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { ComponentNodeType, RegisteredComponent, RbsScreenApi } from "@rbs-ai/editor";
import QueryTab from "./QueryTab";
import AddTab from "./AddTab";
import UpdateTab from "./UpdateTab";
import RemoveTab from "./RemoveTab";
import CallLog from "./CallLog";
import "./index.css";
import { useApiCall, type ApiCallRecord } from "./useApiCall";

const DEFAULT_WIDTH = 420;
const MIN_WIDTH = 320;
const MAX_WIDTH = 720;

/** 限制面板宽度 */
function clampWidth(width: number): number {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width));
}

export interface ApiDebugPanelProps {
  getApi: () => RbsScreenApi | undefined;
  mode: "edit" | "preview";
  ready: boolean;
}

export default function ApiDebugPanel(props: ApiDebugPanelProps) {
  const { getApi, mode, ready } = props;
  const [expanded, setExpanded] = useState(true);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [resizing, setResizing] = useState(false);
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

  return (
    <>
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
      <aside
        className={`apiDebug ${expanded ? "apiDebug--open" : "apiDebug--closed"}`}
        style={expanded ? { width, transition: resizing ? "none" : undefined } : undefined}
      >
        {!expanded ? (
          <button className='apiDebug__rail' onClick={() => setExpanded(true)}>
            API 调试
          </button>
        ) : (
          <>
            <div className='apiDebug__head'>
              <span className='apiDebug__title'>SDK API 调试</span>
              <Button size='small' onClick={() => setExpanded(false)}>
                收起
              </Button>
            </div>
            <div className='apiDebug__status'>
              mode: {mode} | ready: {ready ? "true" : "false"} | api: v{api?.version ?? "-"}
            </div>
            <Tabs
              className='apiDebug__tabs'
              size='small'
              items={[
                {
                  key: "query",
                  label: "查",
                  children: <QueryTab api={api} nodes={nodes} templates={templates} call={call} />,
                },
                {
                  key: "add",
                  label: "增",
                  children: (
                    <AddTab api={api} templates={templates} call={call} refresh={refresh} />
                  ),
                },
                {
                  key: "update",
                  label: "改",
                  children: <UpdateTab api={api} nodes={nodes} call={call} refresh={refresh} />,
                },
                {
                  key: "remove",
                  label: "删",
                  children: <RemoveTab api={api} nodes={nodes} call={call} refresh={refresh} />,
                },
              ]}
            />
            <CallLog records={records} onClear={clear} onReplay={handleReplay} />
          </>
        )}
      </aside>
    </>
  );
}
