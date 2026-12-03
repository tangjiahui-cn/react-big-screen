/**
 * 删除调试
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { Button, Select } from "antd";
import { useState } from "react";
import type { ComponentNodeType, RbsScreenApi } from "@rbs-ai/editor";
import type { RunApiCall } from "./useApiCall";

export interface RemoveTabProps {
  api?: RbsScreenApi;
  nodes: ComponentNodeType[];
  call: RunApiCall;
  refresh: () => Promise<void> | void;
}

export default function RemoveTab(props: RemoveTabProps) {
  const { api, nodes, call, refresh } = props;
  const [ids, setIds] = useState<string[]>([]);
  const [requested, setRequested] = useState<string[]>([]);
  const [rejected, setRejected] = useState<any>();
  const [result, setResult] = useState<any>();

  async function handleCall() {
    if (!api || !ids.length) return;
    const selectedIds = [...ids];
    const outcome = await call("removeComponents", selectedIds, () =>
      api.removeComponents(selectedIds),
    );
    setRejected(outcome.error);
    setResult(outcome.error ? undefined : outcome.response);
    setRequested(selectedIds);
    if (!outcome.error) {
      setIds([]);
      await refresh();
    }
  }

  const cascadeIds = (result?.removedIds ?? []).filter((id: string) => !requested.includes(id));

  return (
    <div className='apiDebug__tab'>
      <div className='apiDebug__row'>
        <Select
          size='small'
          mode='multiple'
          style={{ flex: 1, minWidth: 180 }}
          placeholder='选择组件'
          value={ids}
          onChange={(value) => setIds(value as string[])}
          options={nodes.map((node) => ({
            label: `${node.name || node.cId}（${node.cId}）${node.isAllPage ? " · 全局" : ""}`,
            value: node.id,
          }))}
        />
        <Button size='small' type='primary' onClick={handleCall} disabled={!api || !ids.length}>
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
          <div className='apiDebug__label'>实际删除 {result.removedIds?.length ?? 0} 个</div>
          <div className='apiDebug__hint'>
            removedIds：{(result.removedIds ?? []).join(", ") || "-"}
          </div>
          {cascadeIds.length ? (
            <div className='apiDebug__hint'>
              级联删除 {cascadeIds.length} 个：{cascadeIds.join(", ")}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
