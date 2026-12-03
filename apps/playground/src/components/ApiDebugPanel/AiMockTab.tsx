/**
 * AI 模拟调试
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { Button, InputNumber } from "antd";
import { useEffect, useRef, useState } from "react";
import type { RbsScreenApi } from "@rbs-ai/editor";
import { AI_MOCK_STEPS, verifyClassicNodes } from "./aiMockScenario";
import type { RunApiCall } from "./useApiCall";

const DEFAULT_INTERVAL = 100;
const TOTAL_STEPS = AI_MOCK_STEPS.length;

/** 步骤状态 */
type StepStatus = "idle" | "running" | "success" | "error" | "skipped";

const STATUS_TEXT: Record<StepStatus, string> = {
  idle: "待执行",
  running: "执行中",
  success: "成功",
  error: "失败",
  skipped: "已跳过",
};

/** 等待指定毫秒 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** 取调用失败原因 */
function describeFailure(outcome: { response?: any; error?: any }): string {
  const failed = outcome.response?.results?.find?.((item: any) => !item.ok);
  if (failed?.error) {
    return `${failed.error.code}: ${failed.error.message}`;
  }
  if (outcome.error) {
    return outcome.error.code
      ? `${outcome.error.code}: ${outcome.error.message}`
      : String(outcome.error);
  }
  return "调用失败";
}

/** 重置执行中的步骤状态 */
function resetRunningStatus(list: StepStatus[]): StepStatus[] {
  return list.map((status) => (status === "running" ? "idle" : status));
}

export interface AiMockTabProps {
  getApi: () => RbsScreenApi | undefined;
  mode: "edit" | "preview";
  ready: boolean;
  call: RunApiCall;
  refresh: () => Promise<void>;
}

export default function AiMockTab(props: AiMockTabProps) {
  const { getApi, mode, ready, call, refresh } = props;
  const [stepInterval, setStepInterval] = useState(DEFAULT_INTERVAL);
  const [statuses, setStatuses] = useState<StepStatus[]>(() => AI_MOCK_STEPS.map(() => "idle"));
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const runIdRef = useRef(0);
  const runningRef = useRef(false);

  const editable = mode === "edit" && ready && !!getApi() && !running;
  const hint =
    mode === "preview"
      ? "预览模式只读，无法执行模拟"
      : ready
      ? "清空画布后，逐个调用 addComponent 重建经典大屏"
      : "编辑器未就绪";

  function setStepStatus(index: number, status: StepStatus) {
    setStatuses((list) => list.map((item, itemIndex) => (itemIndex === index ? status : item)));
  }

  function stop() {
    if (!runningRef.current) return;
    runIdRef.current += 1;
    runningRef.current = false;
    setRunning(false);
    setStatuses(resetRunningStatus);
    setMessage("已停止");
  }

  async function start() {
    if (runningRef.current) return;
    const runId = ++runIdRef.current;
    runningRef.current = true;
    setRunning(true);
    setFailure(undefined);
    setMessage("执行中…");
    setStatuses(AI_MOCK_STEPS.map(() => "idle"));

    let completed = 0;
    let failedIndex = -1;
    let aborted = false;

    try {
      for (let index = 0; index < TOTAL_STEPS; index++) {
        if (index > 0) {
          await delay(stepInterval);
        }
        const api = getApi();
        if (runIdRef.current !== runId) return;
        if (!api) {
          aborted = true;
          break;
        }

        const step = AI_MOCK_STEPS[index];
        setStepStatus(index, "running");
        const request = await step.getRequest(api);
        if (runIdRef.current !== runId) return;

        if (Array.isArray(request) && !request.length) {
          completed += 1;
          setStepStatus(index, "success");
          continue;
        }

        const outcome = await call(step.method, request, () => step.run(api, request));
        if (runIdRef.current !== runId) return;

        if (!outcome.ok) {
          failedIndex = index;
          setStepStatus(index, "error");
          setFailure(describeFailure(outcome));
          setStatuses((list) => list.map((status, i) => (i > index ? "skipped" : status)));
          break;
        }

        completed += 1;
        setStepStatus(index, "success");
      }
    } catch (error) {
      if (runIdRef.current !== runId) return;
      failedIndex = completed;
      setStepStatus(completed, "error");
      setFailure(String(error));
      setStatuses((list) => list.map((status, i) => (i > completed ? "skipped" : status)));
    }

    if (runIdRef.current !== runId) return;
    runningRef.current = false;
    setRunning(false);

    if (aborted) {
      setMessage(`编辑器未就绪，执行中止（${completed}/${TOTAL_STEPS}）`);
    } else if (failedIndex >= 0) {
      setMessage(`第 ${failedIndex + 1} 步失败（${completed}/${TOTAL_STEPS}）`);
    } else if (completed === TOTAL_STEPS) {
      setMessage(`搭建完成（${TOTAL_STEPS - 1} 个组件）`);
      const api = getApi();
      if (api) {
        try {
          const result = await verifyClassicNodes(api);
          setMessage(
            result.missing.length
              ? `已搭建 ${result.total - result.missing.length}/${
                  result.total
                } 个组件，缺少：${result.missing.join(", ")}`
              : `搭建完成：${result.total} 个组件全部就位`,
          );
        } catch {
          // 校验失败时保留搭建完成文案
        }
      }
    } else {
      setMessage(`已执行 ${completed}/${TOTAL_STEPS} 步`);
    }
    await refresh();
  }

  useEffect(() => {
    if (mode === "edit" && ready) return;
    if (!runningRef.current) return;
    runIdRef.current += 1;
    runningRef.current = false;
    setRunning(false);
    setStatuses(resetRunningStatus);
    setMessage("编辑器状态变化，执行已中止");
  }, [mode, ready]);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      runningRef.current = false;
    };
  }, []);

  return (
    <div className='apiDebug__tab'>
      <div className='apiDebug__row'>
        <span className='apiDebug__label'>步骤间隔</span>
        <InputNumber
          size='small'
          min={0}
          max={5000}
          step={100}
          value={stepInterval}
          disabled={running}
          onChange={(value) => setStepInterval(Number(value ?? DEFAULT_INTERVAL))}
        />
        <span className='apiDebug__label'>ms</span>
        <Button size='small' type='primary' disabled={!editable} onClick={start}>
          开始模拟
        </Button>
        <Button size='small' disabled={!running} onClick={stop}>
          停止
        </Button>
      </div>

      <div className='apiDebug__label'>{message ?? hint}</div>

      <table className='apiDebug__table'>
        <thead>
          <tr>
            <th>#</th>
            <th>状态</th>
            <th>步骤</th>
            <th>方法</th>
          </tr>
        </thead>
        <tbody>
          {AI_MOCK_STEPS.map((step, index) => {
            const status = statuses[index] ?? "idle";
            return (
              <tr key={index}>
                <td>{index + 1}</td>
                <td
                  className={
                    status === "success"
                      ? "apiDebug__ok"
                      : status === "error"
                      ? "apiDebug__err"
                      : undefined
                  }
                >
                  {STATUS_TEXT[status]}
                </td>
                <td>{step.title}</td>
                <td>{step.method}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {failure ? <div className='apiDebug__error'>{failure}</div> : null}
    </div>
  );
}
