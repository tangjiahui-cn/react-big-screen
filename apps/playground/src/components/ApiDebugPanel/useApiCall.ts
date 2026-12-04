/**
 * API 调用记录
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { useCallback, useState } from "react";

/** 可调试的 API 方法名 */
export type ApiMethodName =
  | "getComponents"
  | "getComponentNodes"
  | "getComponent"
  | "getScreen"
  | "addComponent"
  | "updateComponents"
  | "removeComponents"
  | "removeAllComponents";

/** 单次调用记录 */
export interface ApiCallRecord {
  id: string;
  time: string;
  method: ApiMethodName;
  ok: boolean;
  duration: number;
  request: any;
  response?: any;
  error?: any;
}

/** 执行一次 API 调用并记录 */
export type RunApiCall = (
  method: ApiMethodName,
  request: any,
  runner: () => Promise<any>,
) => Promise<{ response?: any; error?: any; ok: boolean }>;

/** 记录 API 调用 */
export function useApiCall() {
  const [records, setRecords] = useState<ApiCallRecord[]>([]);

  const call: RunApiCall = useCallback(async (method, request, runner) => {
    const startTime = performance.now();
    let response: any;
    let error: any;
    try {
      response = await runner();
    } catch (e) {
      error = e;
    }
    const ok = !error && response?.ok !== false;
    const record: ApiCallRecord = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      time: new Date().toLocaleTimeString(),
      method,
      ok,
      duration: Math.round(performance.now() - startTime),
      request,
      response,
      error,
    };
    setRecords((list) => [record, ...list].slice(0, 50));
    return { response, error, ok };
  }, []);

  const clear = useCallback(() => {
    setRecords([]);
  }, []);

  return { records, call, clear };
}
