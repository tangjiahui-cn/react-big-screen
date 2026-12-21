import { SparkleIcon } from "../icons/SparkleIcon";
import styles from "./index.module.less";

/** 空态引导入参 */
export interface ChatEmptyProps {
  /** 选择一个示例问题 */
  onPick: (prompt: string) => void;
}

const SUGGESTIONS = [
  "生成一张华东区域销售监控大屏",
  "把当前大屏改成深色科技风",
  "添加一个中国地图组件",
];

/**
 * ChatEmpty（空态引导）
 */
export function ChatEmpty(props: ChatEmptyProps) {
  return (
    <div className={`rbs-ai-empty ${styles.component}`}>
      <div className='rbs-ai-empty-icon'>
        <SparkleIcon />
      </div>
      <h3>开始和 AI 一起搭大屏</h3>
      <p>描述你想搭建的大屏，AI 会帮你生成组件和布局</p>
      <div className='rbs-ai-suggestions'>
        <div className='rbs-ai-suggestions-label'>为你推荐</div>
        {SUGGESTIONS.map((prompt) => (
          <button
            key={prompt}
            className='rbs-ai-suggestion'
            type='button'
            onClick={() => props.onPick(prompt)}
          >
            <span>{prompt}</span>
            <span className='rbs-ai-suggestion-arrow'>›</span>
          </button>
        ))}
      </div>
    </div>
  );
}
