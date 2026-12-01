# @rbs-ai/editor

A DSL-driven visual editor built with React 18 and TypeScript. It can be embedded into a React application through the `RbsEngine` SDK.

## 安装

```sh
pnpm add @rbs-ai/editor
```

## 使用

```tsx
import { useEffect, useRef } from "react";
import { EXAMPLE, RbsEngine } from "@rbs-ai/editor";
import "antd/dist/antd.min.css";
import "@rbs-ai/editor/es/style.css";

export default function Screen() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const engine = new RbsEngine();
    engine.mount(hostRef.current!).then(() => {
      engine.importJSON(EXAMPLE.classic);
    });

    return () => {
      engine.destroy();
    };
  }, []);

  return <div ref={hostRef} style={{ width: "100vw", height: "100vh" }} />;
}
```

调用 `enablePreview()` 可在导入 JSON 前切换到只读预览模式。

## 链接

- 仓库与完整文档：https://github.com/tangjiahui-cn/react-big-screen
- 在线示例：https://tangjiahui-cn.github.io/react-big-screen
