/**
 * playground 预览页
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { useEffect, useRef } from "react";
import { RbsEngine } from "@rbs-ai/editor";
import type { JsonType } from "@rbs-ai/editor";

const PREVIEW_JSON_KEY = "rbs.playground.preview";

/** 保存待预览的大屏 JSON */
export function savePreviewJSON(json: JsonType): void {
  try {
    window.localStorage.setItem(PREVIEW_JSON_KEY, JSON.stringify(json));
  } catch {
    // 本地存储不可用时忽略
  }
}

/** 读取待预览的大屏 JSON */
function readPreviewJSON(): JsonType | undefined {
  try {
    const text = window.localStorage.getItem(PREVIEW_JSON_KEY);
    return text ? (JSON.parse(text) as JsonType) : undefined;
  } catch {
    return undefined;
  }
}

export default function PreviewPage() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const engine = new RbsEngine();
    engine.enablePreview();
    engine
      .mount(host)
      .then(async () => {
        const json = readPreviewJSON();
        if (json) await engine.importJSON(json);
      })
      .catch((error) => console.error("[playground] preview mount failed:", error));
    return () => {
      engine.destroy();
    };
  }, []);

  return <div className='playground__preview' ref={hostRef} />;
}
