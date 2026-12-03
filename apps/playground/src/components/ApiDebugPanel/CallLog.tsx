/**
 * API 调用记录
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { Button } from "antd";
import { useState } from "react";
import type { ApiCallRecord } from "./useApiCall";

export interface CallLogProps {
  records: ApiCallRecord[];
  onClear: () => void;
  onReplay: (record: ApiCallRecord) => void;
}

export default function CallLog(props: CallLogProps) {
  const { records, onClear, onReplay } = props;
  const [expandedId, setExpandedId] = useState<string>();

  return (
    <div className='apiDebug__log'>
      <div className='apiDebug__logHead'>
        <span>调用记录</span>
        <Button size='small' onClick={onClear} disabled={!records.length}>
          清空
        </Button>
      </div>
      <div className='apiDebug__logList'>
        {records.length ? (
          records.map((record) => (
            <div key={record.id} className='apiDebug__logItem'>
              <button
                className='apiDebug__logRow'
                onClick={() => setExpandedId(expandedId === record.id ? undefined : record.id)}
              >
                <span>{record.time}</span>
                <span>{record.method}</span>
                <span className={record.ok ? "apiDebug__ok" : "apiDebug__err"}>
                  {record.ok ? "ok" : "error"}
                </span>
                <span>{record.duration}ms</span>
              </button>
              {expandedId === record.id ? (
                <div className='apiDebug__logDetail'>
                  <div className='apiDebug__label'>请求</div>
                  <pre className='apiDebug__json'>{JSON.stringify(record.request, null, 2)}</pre>
                  <div className='apiDebug__label'>响应</div>
                  <pre className='apiDebug__json'>
                    {JSON.stringify(record.error ?? record.response, null, 2)}
                  </pre>
                  <Button size='small' onClick={() => onReplay(record)}>
                    重放
                  </Button>
                </div>
              ) : null}
            </div>
          ))
        ) : (
          <div className='apiDebug__empty'>暂无调用</div>
        )}
      </div>
    </div>
  );
}
