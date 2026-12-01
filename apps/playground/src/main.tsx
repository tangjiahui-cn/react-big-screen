import { createRoot } from "react-dom/client";
import "antd/dist/antd.min.css";
import "@rbs-ai/editor/es/style.css";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
