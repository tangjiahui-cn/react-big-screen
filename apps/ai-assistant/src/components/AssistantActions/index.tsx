import { CollapseIcon } from "../icons/CollapseIcon";
import { SwitchIcon } from "../icons/SwitchIcon";
import styles from "./index.module.less";

/** 助手操作按钮入参 */
export interface AssistantActionsProps {
  /** 是否竖向聊天框 */
  vertical: boolean;
  /** 切换横竖布局 */
  onToggleLayout: () => void;
  /** 收起助手 */
  onCollapse: () => void;
}

/** 助手布局操作按钮 */
export function AssistantActions(props: AssistantActionsProps) {
  const layoutLabel = props.vertical ? "切换为横向输入条" : "切换为竖向聊天框";

  return (
    <div className={`rbs-ai-actions ${styles.component}`}>
      <button
        className='rbs-ai-icon-btn'
        type='button'
        aria-label={layoutLabel}
        data-tooltip={props.vertical ? "切换输入框" : "切换聊天框"}
        onClick={props.onToggleLayout}
      >
        <SwitchIcon />
      </button>
      <button
        className='rbs-ai-icon-btn'
        type='button'
        aria-label='收起'
        data-tooltip='收起'
        onClick={props.onCollapse}
      >
        <CollapseIcon />
      </button>
    </div>
  );
}
