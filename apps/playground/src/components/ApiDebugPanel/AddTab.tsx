/**
 * 新增调试
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { Button, Input, Select } from "antd";
import { useState } from "react";
import type { RegisteredComponent, RbsScreenApi } from "@rbs-ai/editor";
import type { RunApiCall } from "./useApiCall";

const INITIAL_BODY = JSON.stringify({ cId: "" }, null, 2);

export interface AddTabProps {
  api?: RbsScreenApi;
  templates: RegisteredComponent[];
  call: RunApiCall;
  refresh: () => Promise<void> | void;
}

export default function AddTab(props: AddTabProps) {
  const { api, templates, call, refresh } = props;
  const [cId, setCId] = useState<string>();
  const [body, setBody] = useState(INITIAL_BODY);
  const [parseError, setParseError] = useState<string>();
  const [rejected, setRejected] = useState<any>();
  const [result, setResult] = useState<any>();

  const templateOptions = templates.map((component) => ({
    label: `${component.cName}（${component.cId}）${component.panels?.length ? " · 容器" : ""}`,
    value: component.cId,
  }));

  function insertTemplate() {
    const template = templates.find((item) => item.cId === cId);
    if (!template) return;
    const input: Record<string, any> = {
      cId: template.cId,
      x: 40,
      y: 40,
      width: template.width,
      height: template.height,
    };
    if (template.staticDataSource !== undefined) input.data = template.staticDataSource;
    setBody(JSON.stringify(input, null, 2));
  }

  function insertBatch() {
    const list = templates.slice(0, 2).map((template) => ({
      cId: template.cId,
      x: 40,
      y: 40,
      width: template.width,
      height: template.height,
    }));
    setBody(JSON.stringify(list, null, 2));
  }

  async function handleCall() {
    if (!api) return;
    let payload: any;
    try {
      payload = JSON.parse(body);
    } catch (error) {
      setParseError(String(error));
      return;
    }
    setParseError(undefined);
    const outcome = await call("addComponent", payload, () => api.addComponent(payload));
    setRejected(outcome.error);
    setResult(outcome.error ? undefined : outcome.response);
    if (!outcome.error) await refresh();
  }

  const hintCodes = result?.results?.find?.((item: any) => item.error?.hint?.cIds)?.error?.hint
    ?.cIds;

  return (
    <div className='apiDebug__tab'>
      <div className='apiDebug__row'>
        <Select
          size='small'
          style={{ width: 170 }}
          placeholder='选择组件模板'
          value={cId}
          options={templateOptions}
          onChange={(value) => setCId(value as string)}
        />
        <Button size='small' onClick={insertTemplate} disabled={!cId}>
          插入模板
        </Button>
        <Button size='small' onClick={insertBatch} disabled={!templates.length}>
          批量示例
        </Button>
      </div>

      <Input.TextArea
        className='apiDebug__editor'
        value={body}
        onChange={(event) => setBody(event.target.value)}
        autoSize={{ minRows: 6, maxRows: 12 }}
        spellCheck={false}
      />

      {parseError ? <div className='apiDebug__error'>{parseError}</div> : null}

      <div className='apiDebug__row'>
        <span className='apiDebug__label'>请求体即 addComponent 入参</span>
        <Button size='small' type='primary' onClick={handleCall} disabled={!api}>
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
          {hintCodes ? (
            <div className='apiDebug__hint'>可用 cId：{hintCodes.join(", ")}</div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
