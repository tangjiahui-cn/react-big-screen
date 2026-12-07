import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Button, Select, Space, Tooltip } from "antd";
import { EXAMPLE, RbsEngine, startDriver } from "@rbs-ai/editor";
import { AiAssistant } from "@rbs-ai/ai-assistant";
import type { AssistantTaskLog, AssistantViewState } from "@rbs-ai/ai-assistant";
import type { JsonType } from "@rbs-ai/editor";
import { savePreviewJSON } from "./PreviewPage";

type Mode = "edit" | "preview";
type ExampleKey = keyof typeof EXAMPLE;

const EXAMPLES: { value: ExampleKey; label: string }[] = [
  { value: "classic", label: "经典大屏" },
  { value: "multiple_components_interactive", label: "多组件联动" },
];

/** 编辑/预览模式选项 */
const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: "edit", label: "编辑" },
  { value: "preview", label: "预览" },
];

const SAVED_JSON_KEY = "json";
const EXAMPLE_STORAGE_KEY = "rbs.playground.example";
const ASSISTANT_STATE_KEY = "rbs.playground.assistant";

/** 演示任务日志 */
const DEMO_TASK_LOG: AssistantTaskLog = {
  status: "running",
  text: "正在添加 6 个组件…",
  step: 3,
  total: 5,
  elapsed: "12s",
};

/** 读取编辑器保存的大屏 JSON */
function readSavedJSON(): JsonType | undefined {
  try {
    const text = window.localStorage.getItem(SAVED_JSON_KEY);
    if (!text) return undefined;
    const json = JSON.parse(text);
    return json && typeof json === "object" ? (json as JsonType) : undefined;
  } catch {
    return undefined;
  }
}

/** 读取上次选择的示例 */
function readSavedExample(): ExampleKey | undefined {
  try {
    const value = window.localStorage.getItem(EXAMPLE_STORAGE_KEY);
    return EXAMPLES.some((item) => item.value === value) ? (value as ExampleKey) : undefined;
  } catch {
    return undefined;
  }
}

/** 保存选择的示例 */
function writeSavedExample(key: ExampleKey): void {
  try {
    window.localStorage.setItem(EXAMPLE_STORAGE_KEY, key);
  } catch {
    // 本地存储不可用时忽略
  }
}

/** 清除已保存的大屏 JSON */
function clearSavedJSON(): void {
  try {
    window.localStorage.removeItem(SAVED_JSON_KEY);
  } catch {
    // 本地存储不可用时忽略
  }
}

/** 读取 AI 助手视图状态 */
function readAssistantState(): AssistantViewState | undefined {
  try {
    const text = window.localStorage.getItem(ASSISTANT_STATE_KEY);
    if (!text) return undefined;
    const value = JSON.parse(text);
    if (!value || typeof value !== "object") return undefined;
    if (typeof value.open !== "boolean" || typeof value.vertical !== "boolean") return undefined;
    const chat = value.chat;
    const validChat =
      chat &&
      typeof chat === "object" &&
      ["left", "top", "width", "height"].every((key) => typeof chat[key] === "number");
    const taskExpanded = typeof value.taskExpanded === "boolean" ? value.taskExpanded : undefined;
    const taskPanelHeight =
      typeof value.taskPanelHeight === "number" ? value.taskPanelHeight : undefined;
    return {
      open: value.open,
      vertical: value.vertical,
      chat: validChat
        ? { left: chat.left, top: chat.top, width: chat.width, height: chat.height }
        : null,
      taskExpanded,
      taskPanelHeight,
    };
  } catch {
    return undefined;
  }
}

/** 保存 AI 助手视图状态 */
function writeAssistantState(state: AssistantViewState): void {
  try {
    window.localStorage.setItem(ASSISTANT_STATE_KEY, JSON.stringify(state));
  } catch {
    // 本地存储不可用时忽略
  }
}

const DEBUG_FLAG = "debug";
const DEBUG_EXPANDED_KEY = "rbs.playground.apiDebug.expanded";
const PREVIEW_WINDOW_NAME = "rbs-playground-preview";

/** 读取调试面板展开状态 */
function readDebugExpanded(): boolean {
  try {
    const value = window.localStorage.getItem(DEBUG_EXPANDED_KEY);
    return value === null ? true : value === "1";
  } catch {
    return true;
  }
}

/** 保存调试面板展开状态 */
function writeDebugExpanded(expanded: boolean): void {
  try {
    window.localStorage.setItem(DEBUG_EXPANDED_KEY, expanded ? "1" : "0");
  } catch {
    // 本地存储不可用时忽略
  }
}

/** 在新窗口打开预览页 */
function openPreviewPage(): void {
  const url = `${window.location.origin}${window.location.pathname}#/preview`;
  const preview = window.open(url, PREVIEW_WINDOW_NAME);
  if (!preview) return;
  try {
    if (preview.location.href === url) preview.location.reload();
  } catch {
    // 新窗口尚未就绪时忽略
  }
}

/** 地址栏是否带 debug=1 */
function hasDebugFlag(): boolean {
  try {
    return new URLSearchParams(window.location.search).get(DEBUG_FLAG) === "1";
  } catch {
    return false;
  }
}

const ApiDebugPanel =
  import.meta.env.DEV || hasDebugFlag() ? lazy(() => import("./components/ApiDebugPanel")) : null;

/**
 * RBS SDK 演示应用
 */
export default function App() {
  const [mode, setMode] = useState<Mode>("edit");
  const [exampleKey, setExampleKey] = useState<ExampleKey>(() => readSavedExample() ?? "classic");
  const [mounted, setMounted] = useState(false);
  const [debugExpanded, setDebugExpanded] = useState(readDebugExpanded);
  const [initialJSON] = useState<JsonType>(() => readSavedJSON() ?? EXAMPLE[exampleKey]);
  const jsonRef = useRef<JsonType>(initialJSON);
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RbsEngine | null>(null);
  const destroyPromiseRef = useRef<Promise<void>>(Promise.resolve());
  const [initialAssistantState] = useState<AssistantViewState | undefined>(() =>
    readAssistantState(),
  );
  const assistantStateRef = useRef<AssistantViewState | undefined>(initialAssistantState);
  const assistantSaveTimerRef = useRef<number | null>(null);

  const handleAssistantStateChange = useCallback((state: AssistantViewState) => {
    assistantStateRef.current = state;
    if (assistantSaveTimerRef.current) {
      window.clearTimeout(assistantSaveTimerRef.current);
    }
    assistantSaveTimerRef.current = window.setTimeout(() => {
      assistantSaveTimerRef.current = null;
      writeAssistantState(state);
    }, 200);
  }, []);

  useEffect(() => {
    return () => {
      if (assistantSaveTimerRef.current) {
        window.clearTimeout(assistantSaveTimerRef.current);
        if (assistantStateRef.current) {
          writeAssistantState(assistantStateRef.current);
        }
      }
    };
  }, []);

  useEffect(() => {
    writeDebugExpanded(debugExpanded);
  }, [debugExpanded]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const hostElement: HTMLDivElement = host;

    let cancelled = false;
    let engine: RbsEngine | null = null;

    async function start() {
      // 旧引擎的组件注册表是全局的，必须销毁完成后再创建新引擎
      await destroyPromiseRef.current;
      if (cancelled) return;

      engine = new RbsEngine({
        pageCanvasOverlay: (
          <AiAssistant
            defaultViewState={assistantStateRef.current}
            onViewStateChange={handleAssistantStateChange}
            taskLog={DEMO_TASK_LOG}
          />
        ),
      });
      engineRef.current = engine;

      if (mode === "preview") {
        engine.enablePreview();
      }

      engine.on("startPreview", () => {
        engine?.exportJSON().then((json) => {
          savePreviewJSON(json);
          openPreviewPage();
        });
      });

      await engine.mount(hostElement);
      if (cancelled) return;
      await engine.importJSON(jsonRef.current);
      if (cancelled) return;
      if (mode === "edit") startDriver();
      setMounted(true);
    }

    start().catch((error) => console.error("[playground] mount failed:", error));

    return () => {
      cancelled = true;
      if (!engine || engineRef.current !== engine) return;
      engineRef.current = null;
      destroyPromiseRef.current = engine.destroy();
    };
  }, [mode, exampleKey, handleAssistantStateChange]);

  async function stopEngine() {
    const engine = engineRef.current;
    if (!engine) return;
    engineRef.current = null;
    setMounted(false);
    const destroyPromise = engine.destroy();
    destroyPromiseRef.current = destroyPromise;
    await destroyPromise;
  }

  async function switchMode(next: Mode) {
    if (next === mode) return;
    if (next === "preview" && engineRef.current) {
      try {
        jsonRef.current = await engineRef.current.exportJSON();
        console.log("zz -> ", jsonRef.current);
      } catch (error) {
        console.error("[playground] export json failed:", error);
      }
    }
    await stopEngine();
    setMode(next);
  }

  async function switchExample(key: ExampleKey) {
    await stopEngine();
    writeSavedExample(key);
    clearSavedJSON();
    jsonRef.current = EXAMPLE[key];
    setExampleKey(key);
  }

  return (
    <div className='playground'>
      {import.meta.env.DEV && (
        <header className='playground__bar'>
          <div className='playground__brand'>RBS SDK Playground</div>
          <Space size={8}>
            <Select
              size='small'
              style={{ width: 180 }}
              value={exampleKey}
              options={EXAMPLES}
              dropdownClassName='playground__selectDropdown'
              onChange={(value) => switchExample(value as ExampleKey)}
            />
            <div
              className={`playground__modeSwitch${mode === "preview" ? " is-preview" : ""}`}
              role='group'
              aria-label='编辑或预览'
            >
              <span className='playground__modeThumb' aria-hidden='true' />
              {MODE_OPTIONS.map((item) => (
                <button
                  key={item.value}
                  type='button'
                  className={`playground__modeItem${mode === item.value ? " is-active" : ""}`}
                  aria-pressed={mode === item.value}
                  onClick={() => switchMode(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {ApiDebugPanel ? <span className='playground__divider' /> : null}
            {ApiDebugPanel ? (
              <Tooltip title={debugExpanded ? "关闭调试" : "打开调试"}>
                <Button
                  type='text'
                  className={`playground__debugToggle${debugExpanded ? " is-active" : ""}`}
                  aria-label={debugExpanded ? "关闭调试" : "打开调试"}
                  aria-pressed={debugExpanded}
                  onClick={() => setDebugExpanded((prev) => !prev)}
                >
                  <svg viewBox='0 0 24 24' aria-hidden='true'>
                    <rect x='3' y='5' width='18' height='14' rx='2' />
                    <path d='M7 9l3 3-3 3' />
                    <path d='M12 15h5' />
                  </svg>
                </Button>
              </Tooltip>
            ) : null}
          </Space>
        </header>
      )}
      <div className='playground__body'>
        <div className='playground__stage'>
          <div className='playground__host' key={`${mode}-${exampleKey}`} ref={hostRef} />
        </div>
        {ApiDebugPanel ? (
          <Suspense fallback={<div className='playground__debugFallback'>加载调试面板…</div>}>
            <ApiDebugPanel
              getApi={() => engineRef.current?.api}
              mode={mode}
              ready={mounted}
              expanded={debugExpanded}
              onExpandedChange={setDebugExpanded}
              showRail={!import.meta.env.DEV}
              hidden={mode === "preview"}
            />
          </Suspense>
        ) : null}
      </div>
    </div>
  );
}
