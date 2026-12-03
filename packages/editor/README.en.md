# @rbs-ai/editor

[中文](./README.md) | English

A DSL-driven visual editor built with React 18 and TypeScript. It can be embedded into a React application through the `RbsEngine` SDK.

## Install

```sh
pnpm add @rbs-ai/editor
```

## Usage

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

Call `enablePreview()` before importing JSON to switch to the read-only preview mode.

## Links

- Repository and full documentation: https://github.com/tangjiahui-cn/react-big-screen
- Online demo: https://tangjiahui-cn.github.io/react-big-screen
