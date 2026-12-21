import type { PointerEvent as ReactPointerEvent } from "react";
import { ChevronIcon } from "../icons/ChevronIcon";
import type { AssistantTaskLog } from "../../types";
import styles from "./index.module.less";

/** 任务面板入参 */
export interface TaskPanelProps {
  /** 任务日志 */
  taskLog: AssistantTaskLog;
  /** 是否展开 */
  expanded: boolean;
  /** 切换展开状态 */
  onToggle: () => void;
  /** 开始拖拽调整高度 */
  onResizeStart: (event: ReactPointerEvent<HTMLElement>) => void;
}

/** 任务日志面板 */
export function TaskPanel(props: TaskPanelProps) {
  const taskMeta = [
    typeof props.taskLog.step === "number" && typeof props.taskLog.total === "number"
      ? `步骤 ${props.taskLog.step}/${props.taskLog.total}`
      : "",
    props.taskLog.elapsed ?? "",
  ].filter(Boolean);

  return (
    <div className={`rbs-ai-task${props.expanded ? " is-expanded" : ""} ${styles.component}`}>
      <button
        className='rbs-ai-task-head'
        type='button'
        aria-expanded={props.expanded}
        aria-label={props.expanded ? "收起任务详情" : "查看完整对话"}
        onClick={props.onToggle}
      >
        <span
          className='rbs-ai-task-handle'
          role='separator'
          aria-orientation='horizontal'
          aria-label='拖拽调整任务面板高度'
          onPointerDown={props.onResizeStart}
          onClick={(event) => event.stopPropagation()}
        >
          <span className='rbs-ai-task-handle-bar' />
        </span>
        <span className='rbs-ai-task-status' aria-hidden='true'>
          {props.taskLog.status === "running" ? (
            <span className={styles.spinner} />
          ) : props.taskLog.status === "failed" ? (
            <span className='rbs-ai-task-failed'>!</span>
          ) : (
            <span className='rbs-ai-task-done'>
              <svg viewBox='0 0 24 24' aria-hidden='true'>
                <path d='M4 12l6 6L20 6' />
              </svg>
            </span>
          )}
        </span>
        <span className='rbs-ai-task-text'>{props.taskLog.text}</span>
        {taskMeta.map((item, index) => (
          <span key={item} className='rbs-ai-task-meta'>
            {index > 0 ? <span className='rbs-ai-task-sep'>·</span> : null}
            {item}
          </span>
        ))}
        <span className='rbs-ai-task-arrow' aria-hidden='true'>
          <ChevronIcon />
        </span>
      </button>
      <div className='rbs-ai-task-body' />
    </div>
  );
}
