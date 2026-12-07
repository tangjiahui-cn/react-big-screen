/**
 * 编辑页面
 *
 * @author tangjiahui
 * @date 2024/12/19
 */
import React from "react";
import { RbsEngine } from "@/export";
import { JsonType } from "@/engine";
import { getPreviewJSON, setPreviewJSON } from "@/utils/editorStorage";

// 保存本地预览json数据
export function saveLocalPreviewJson(json: JsonType): void {
  setPreviewJSON(json);
}

// 读取本地预览json数据
export async function getLocalPreviewJson(): Promise<JsonType | undefined> {
  return getPreviewJSON();
}

export default function Page() {
  const domRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const rbsEngine = new RbsEngine();
    rbsEngine.enablePreview();
    rbsEngine.mount(domRef.current!).then(async () => {
      const json = await getLocalPreviewJson();
      rbsEngine.importJSON(json as any);
    });
    return () => {
      rbsEngine.destroy();
    };
  }, []);

  return (
    <div
      ref={domRef}
      style={{
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
      }}
    />
  );
}
