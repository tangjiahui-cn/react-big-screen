# @rbs-ai/editor

中文 | [English](./README.en.md)

基于 React 18 与 TypeScript 的 DSL 驱动可视化编辑器，可通过 `RbsEngine` SDK 嵌入 React 应用。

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

## 画布浮层插槽

`new RbsEngine({ pageCanvasOverlay })` 可以在画布面板内挂载宿主自定义 UI，例如 AI 助手入口或浮动工具条。浮层只在编辑态渲染，不进入预览、不写入 JSON，也不随画布缩放或平移。

```tsx
const engine = new RbsEngine({
  pageCanvasOverlay: <MyOverlay />,
});
```

浮层铺满画布面板且默认不接收指针事件；交互内容需自行设置 `pointer-events: auto`。浮层在创建引擎时传入，挂载后不支持替换。

## 大屏状态 API

在 `mount` 与 `importJSON` 之后，通过 `engine.api` 读写当前大屏状态。未挂载或已销毁时调用会被拒绝，预览模式下只允许读。

```ts
await engine.mount(hostRef.current!);
await engine.importJSON(EXAMPLE.classic);

const screen = await engine.api.getScreen();
const added = await engine.api.addComponent({ cId: "title", x: 40, y: 32 });
await engine.api.updateComponents({ id: added.results[0].id!, changes: { x: 80 } });
await engine.api.removeComponents(added.results[0].id!);
await engine.api.removeAllComponents();
```

| 方法 | 说明 |
| --- | --- |
| `getComponents()` | 已注册的组件模板 |
| `getComponentNodes()` | 当前页组件节点 |
| `getComponent(id)` | 单个组件节点 |
| `getScreen()` | 整屏 JSON |
| `addComponent(input \| input[])` | 新增组件 |
| `updateComponents(input \| input[])` | 更新组件 |
| `removeComponents(id \| id[])` | 删除组件 |
| `removeAllComponents()` | 删除当前页全部组件（含全页面组件） |

写操作返回 `WriteResult`：整体 `ok` 加逐条结果。批量中任一条不合法则整批不写入，不合法条目返回具体错误码，其余返回 `batch_aborted`。未挂载、预览态写等前置条件失败时方法 reject。

写调用不追加历史记录；读接口返回浅拷贝，修改返回对象不会影响引擎状态。

## 链接

- 仓库与完整文档：https://github.com/tangjiahui-cn/react-big-screen
- 在线示例：https://tangjiahui-cn.github.io/react-big-screen
