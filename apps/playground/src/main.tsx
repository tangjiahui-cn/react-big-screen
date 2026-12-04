import { createRoot } from "react-dom/client";
import "antd/dist/antd.min.css";
import "@rbs-ai/editor/es/style.css";
import "@rbs-ai/ai-assistant/es/style.css";
import "./index.css";
import App from "./App";
import PreviewPage from "./PreviewPage";

/** 地址栏 hash 是否指向预览页 */
function isPreviewRoute(): boolean {
  return window.location.hash.startsWith("#/preview");
}

createRoot(document.getElementById("root")!).render(isPreviewRoute() ? <PreviewPage /> : <App />);
