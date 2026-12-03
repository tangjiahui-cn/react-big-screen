/**
 * 更新调试
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { Button, Input, Select } from "antd";
import { useState } from "react";
import { WRITABLE_COMPONENT_NODE_KEYS } from "@rbs-ai/editor";
import type { ComponentNodeType, RbsScreenApi } from "@rbs-ai/editor";
import type { RunApiCall } from "./useApiCall";

const FIELD_OPTIONS = [
  { value: "position", label: "位置" },
  { value: "size", label: "尺寸" },
  { value: "visible", label: "显隐" },
  { value: "options", label: "options" },
  { value: "data", label: "data" },
];

const FIELD_TEMPLATES: Record<string, Record<string, any>> = {
  position: { x: 0, y: 0 },
  size: { width: 200, height: 100 },
  visible: { show: false },
  options: { options: {} },
  data: { data: [] },
};

export interface UpdateTabProps {
  api?: RbsScreenApi;
  nodes: ComponentNodeType[];
  call: RunApiCall;
  refresh: () => Promise<void> | void;
}

export default function UpdateTab(props: UpdateTabProps) {
  const { api, nodes, call, refresh } = props;
  const [nodeId, setNodeId] = useState<string>();
  const [changes, setChanges] = useState("{}");
  const [parseError, setParseError] = useState<string>();
  const [rejected, setRejected] = useState<any>();
  const [result, setResult] = useState<any>();

  async function loadCurrent() {
    const id = nodeId;
    if (!api || !id) return;
    const node = await api.getComponent(id);
    if (!node) return;
    const current: Record<string, any> = {};
    WRITABLE_COMPONENT_NODE_KEYS.forEach((key) => {
      if (node[key] !== undefined) current[key] = node[key];
    });
    if (node.staticDataSource !== undefined) current.data = node.staticDataSource;
    setChanges(JSON.stringify(current, null, 2));
  }

  function insertField(key: string) {
    let current: Record<string, any> = {};
    try {
      current = JSON.parse(changes);
    } catch {
      current = {};
    }
    setChanges(JSON.stringify({ ...current, ...FIELD_TEMPLATES[key] }, null, 2));
  }

  async function handleCall() {
    const id = nodeId;
    if (!api || !id) return;
    let payload: any;
    try {
      payload = JSON.parse(changes);
    } catch (error) {
      setParseError(String(error));
      return;
    }
    setParseError(undefined);
    const outcome = await call("updateComponents", { id, changes: payload }, () =>
      api.updateComponents({ id, changes: payload }),
    );
    setRejected(outcome.error);
    setResult(outcome.error ? undefined : outcome.response);
    if (!outcome.error) await refresh();
  }

  const writtenNode = result?.results?.[0]?.componentNode;

  return (
    <div className='apiDebug__tab'>
      <div className='apiDebug__row'>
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
        <Button size='small' onClick={loadCurrent} disabled={!api || !nodeId}>
          读取当前值
        </Button>
        <Select
          size='small'
          style={{ width: 110 }}
          placeholder='插入字段'
          options={FIELD_OPTIONS}
          onChange={(value) => insertField(value as string)}
        />
      </div>

      <Input.TextArea
        className='apiDebug__editor'
        value={changes}
        onChange={(event) => setChanges(event.target.value)}
        autoSize={{ minRows: 6, maxRows: 14 }}
        spellCheck={false}
      />

      {parseError ? <div className='apiDebug__error'>{parseError}</div> : null}

      <div className='apiDebug__row'>
        <span className='apiDebug__label'>changes 即 updateComponents 入参</span>
        <Button size='small' type='primary' onClick={handleCall} disabled={!api || !nodeId}>
          调用
        </Button>
      </div>

      {rejected ? (
        <div className='apiDebug__error'>
          {rejected.code}: {rejected.message}
        </div>
      ) : null}

      {result ? (
        <>
          <div className='apiDebug__label'>结果：{result.ok ? "全部成功" : "存在失败"}</div>
          <table className='apiDebug__table'>
            <thead>
              <tr>
                <th>#</th>
                <th>ok</th>
                <th>id</th>
                <th>错误</th>
              </tr>
            </thead>
            <tbody>
              {(result.results ?? []).map((item: any, index: number) => (
                <tr key={index}>
                  <td>{index}</td>
                  <td>{item.ok ? "是" : "否"}</td>
                  <td>{item.id ?? "-"}</td>
                  <td>{item.error ? `${item.error.code}: ${item.error.message}` : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {writtenNode?.options ? (
            <>
              <div className='apiDebug__label'>合并后 options</div>
              <pre className='apiDebug__json'>{JSON.stringify(writtenNode.options, null, 2)}</pre>
            </>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
