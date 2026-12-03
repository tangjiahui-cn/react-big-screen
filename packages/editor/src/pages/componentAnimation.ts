/**
 * 组件动画
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import type { ComponentAnimationType } from "@/engine";
import styles from "./componentAnimation.module.less";

/** 默认动画时长（ms） */
export const DEFAULT_COMPONENT_ANIMATION_DURATION = 300;

/** 最小动画时长（ms） */
export const MIN_COMPONENT_ANIMATION_DURATION = 100;

/** 最大动画时长（ms） */
export const MAX_COMPONENT_ANIMATION_DURATION = 99999;

/** 动画方向与类名映射 */
const ANIMATION_CLASS_MAP: Record<ComponentAnimationType, string> = {
  "fly-up": styles.flyUp,
  "fly-down": styles.flyDown,
  "fly-left": styles.flyLeft,
  "fly-right": styles.flyRight,
};

/** 获取动画类名 */
export function getComponentAnimationClass(initial?: ComponentAnimationType): string | undefined {
  return initial ? ANIMATION_CLASS_MAP[initial] : undefined;
}

/** 归一化动画时长（ms） */
export function normalizeComponentAnimationDuration(duration?: number): number {
  if (typeof duration !== "number" || !Number.isFinite(duration)) {
    return DEFAULT_COMPONENT_ANIMATION_DURATION;
  }
  const value = Math.round(duration);
  return Math.min(
    MAX_COMPONENT_ANIMATION_DURATION,
    Math.max(MIN_COMPONENT_ANIMATION_DURATION, value),
  );
}
