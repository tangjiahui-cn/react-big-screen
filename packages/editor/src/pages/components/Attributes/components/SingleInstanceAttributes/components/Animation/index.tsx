/**
 * 动画配置
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { Button, InputNumber, Select, Tooltip } from "antd";
import { PlayCircleOutlined } from "@ant-design/icons";
import { useEffect, useState } from "react";
import { Line, LineConfigProvider } from "@/components/Attributes";
import { addHistory } from "@/packages/shortCutKeys";
import { useEngineContext } from "@/export/context";
import type { ComponentAnimationType } from "@/engine";
import {
  MAX_COMPONENT_ANIMATION_DURATION,
  MIN_COMPONENT_ANIMATION_DURATION,
  normalizeComponentAnimationDuration,
} from "@/pages/componentAnimation";
import { useSingleSelectedInstance } from "../..";
import styles from "./index.module.less";

const ANIMATION_OPTIONS = [
  { label: "向上飞入", value: "fly-up" },
  { label: "向下飞入", value: "fly-down" },
  { label: "向左飞入", value: "fly-left" },
  { label: "向右飞入", value: "fly-right" },
];

export default function Animation() {
  const { engine } = useEngineContext();
  const { componentNode, instance } = useSingleSelectedInstance();
  const animation = componentNode?.animation;
  const initial = animation?.initial;
  const duration = normalizeComponentAnimationDuration(animation?.duration);
  const [durationInput, setDurationInput] = useState<number | null>(duration);

  useEffect(() => {
    setDurationInput(normalizeComponentAnimationDuration(componentNode?.animation?.duration));
  }, [componentNode?.id, componentNode?.animation?.duration]);

  function handleAnimationChange(value?: ComponentAnimationType) {
    engine.componentNode.update(componentNode?.id, {
      animation: value ? { initial: value, duration } : undefined,
    });
    addHistory(value ? "设置组件动画" : "取消组件动画");
  }

  function handleDurationCommit() {
    if (!initial) {
      return;
    }
    const nextDuration = normalizeComponentAnimationDuration(durationInput ?? undefined);
    setDurationInput(nextDuration);
    const currentDuration = normalizeComponentAnimationDuration(
      engine.componentNode.get(componentNode?.id)?.animation?.duration,
    );
    if (nextDuration === currentDuration) {
      return;
    }
    engine.componentNode.update(componentNode?.id, {
      animation: { initial, duration: nextDuration },
    });
    addHistory("修改初次动画时长");
  }

  return (
    <LineConfigProvider labelSpan={7}>
      <div className={styles.animation}>
        <Line label='初次出现'>
          <div className={styles.animation_row}>
            <Select
              size='small'
              style={{ flex: 1 }}
              allowClear
              placeholder='关闭'
              value={initial}
              options={ANIMATION_OPTIONS}
              onChange={(value) =>
                handleAnimationChange(value as ComponentAnimationType | undefined)
              }
            />
            <Tooltip title='播放动画'>
              <Button
                size='small'
                type='text'
                aria-label='播放动画'
                icon={<PlayCircleOutlined />}
                disabled={!initial}
                onClick={() => instance?.playAnimation()}
              />
            </Tooltip>
          </div>
        </Line>

        {initial ? (
          <Line label='初次动画时长'>
            <div className={styles.animation_row}>
              <InputNumber
                size='small'
                style={{ flex: 1 }}
                min={MIN_COMPONENT_ANIMATION_DURATION}
                max={MAX_COMPONENT_ANIMATION_DURATION}
                precision={0}
                value={durationInput}
                onChange={(value) => setDurationInput(value === null ? null : Number(value))}
                onBlur={handleDurationCommit}
                onPressEnter={handleDurationCommit}
              />
              <span className={styles.animation_unit}>ms</span>
            </div>
          </Line>
        ) : null}
      </div>
    </LineConfigProvider>
  );
}
