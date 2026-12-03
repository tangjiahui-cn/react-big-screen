/**
 * 查询调试
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { Button, Select } from "antd";
import { useState } from "react";
import type { ComponentNodeType, RegisteredComponent, RbsScreenApi } from "@rbs-ai/editor";
import type { RunApiCall } from "./useApiCall";

type QueryMethod = "getScreen" | "getComponents" | "getComponentNodes" | "getComponent";

const METHOD_OPTIONS = [
  { value: "getComponentNodes", label: "当前页节点" },
  { value: "getComponents", label: "组件模板" },
  { value: "getScreen", label: "整屏 JSON" },
  { value: "getComponent", label: "单个组件" },
];

export interface QueryTabProps {
  api?: RbsScreenApi;
  nodes: ComponentNodeType[];
  templates: RegisteredComponent[];
  call: RunApiCall;
}

export default function QueryTab(props: QueryTabProps) {
  const { api, nodes, call } = props;
  const [method, setMethod] = useState<QueryMethod>("getComponentNodes");
  const [nodeId, setNodeId] = useState<string>();
  const [result, setResult] = useState<any>();
  const [rejected, setRejected] = useState<any>();

  async function handleCall() {
    if (!api) return;
    let outcome: { response?: any; error?: any } = {};
    switch (method) {
      case "getScreen":
        outcome = await call(method, undefined, () => api.getScreen());
        break;
      case "getComponents":
        outcome = await call(method, undefined, () => api.getComponents());
        break;
      case "getComponentNodes":
        outcome = await call(method, undefined, () => api.getComponentNodes());
        break;
      case "getComponent": {
        const id = nodeId;
        if (!id) return;
        outcome = await call(method, id, () => api.getComponent(id));
        break;
      }
    }
    setRejected(outcome.error);
    setResult(outcome.error ? undefined : outcome.response);
  }

  const isNodeList =
    Array.isArray(result) && result.length > 0 && "id" in result[0] && "cId" in result[0];
  const isTemplateList =
    Array.isArray(result) && result.length > 0 && "cId" in result[0] && !("id" in result[0]);

  return (
    <div className='apiDebug__tab'>
      <div className='apiDebug__row'>
        <Select
          size='small'
          style={{ width: 130 }}
          value={method}
          options={METHOD_OPTIONS}
          onChange={(value) => setMethod(value as QueryMethod)}
        />
        {method === "getComponent" ? (
          <Select
            size='small'
            style={{ width: 160 }}
            placeholder='选择组件'
            value={nodeId}
            onChange={(value) => setNodeId(value as string)}
            options={nodes.map((node) => ({
              label: `${node.name || node.cId}（${node.cId}）`,
              value: node.id,
            }))}
          />
        ) : null}
        <Button size='small' type='primary' onClick={handleCall} disabled={!api}>
          调用
        </Button>
      </div>

      {rejected ? (
        <div className='apiDebug__error'>
          {rejected.code}: {rejected.message}
          {rejected.hint?.cIds ? `（可用 cId：${rejected.hint.cIds.join(", ")}）` : ""}
        </div>
      ) : null}

      {isNodeList ? (
        <table className='apiDebug__table'>
          <thead>
            <tr>
              <th>id</th>
              <th>cId</th>
              <th>名称</th>
              <th>x</th>
              <th>y</th>
              <th>w</th>
              <th>h</th>
              <th>show</th>
            </tr>
          </thead>
          <tbody>
            {(result as ComponentNodeType[]).map((node) => (
              <tr key={node.id}>
                <td>{node.id}</td>
                <td>{node.cId}</td>
                <td>{node.name}</td>
                <td>{node.x}</td>
                <td>{node.y}</td>
                <td>{node.width}</td>
                <td>{node.height}</td>
                <td>{node.show === false ? "false" : "true"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : isTemplateList ? (
        <table className='apiDebug__table'>
          <thead>
            <tr>
              <th>cId</th>
              <th>名称</th>
              <th>分类</th>
              <th>w</th>
              <th>h</th>
              <th>面板</th>
            </tr>
          </thead>
          <tbody>
            {(result as RegisteredComponent[]).map((component) => (
              <tr key={component.cId}>
                <td>{component.cId}</td>
                <td>{component.cName}</td>
                <td>{component.category}</td>
                <td>{component.width}</td>
                <td>{component.height}</td>
                <td>{component.panels?.length ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : result === undefined ? (
        <div className='apiDebug__empty'>选择查询后点击调用</div>
      ) : (
        <pre className='apiDebug__json apiDebug__json--fill'>{JSON.stringify(result, null, 2)}</pre>
      )}
    </div>
  );
}
