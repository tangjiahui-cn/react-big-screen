/**
 * 组件动画
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import type { ComponentAnimationType, PageAnimationOptions } from "@/engine";
import styles from "./componentAnimation.module.less";

/** 默认动画时长（ms） */
export const DEFAULT_COMPONENT_ANIMATION_DURATION = 300;

/** 最小动画时长（ms） */
export const MIN_COMPONENT_ANIMATION_DURATION = 100;

/** 最大动画时长（ms） */
export const MAX_COMPONENT_ANIMATION_DURATION = 99999;

/** 默认抖动最小偏移（ms） */
export const DEFAULT_ANIMATION_JITTER_MIN = -100;

/** 默认抖动最大偏移（ms） */
export const DEFAULT_ANIMATION_JITTER_MAX = 200;

/** 抖动偏移下限（ms） */
export const MIN_ANIMATION_JITTER = -10000;

/** 抖动偏移上限（ms） */
export const MAX_ANIMATION_JITTER = 10000;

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

/** 归一化抖动值（ms） */
export function normalizeAnimationJitterValue(
  value: number | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** 获取本次加载的抖动偏移（ms） */
export function getAnimationJitterOffset(options?: PageAnimationOptions): number {
  if (!options?.jitterEnabled) {
    return 0;
  }
  const min = normalizeAnimationJitterValue(
    options.jitterMin,
    DEFAULT_ANIMATION_JITTER_MIN,
    MIN_ANIMATION_JITTER,
    0,
  );
  const max = normalizeAnimationJitterValue(
    options.jitterMax,
    DEFAULT_ANIMATION_JITTER_MAX,
    0,
    MAX_ANIMATION_JITTER,
  );
  const span = max - min;
  if (span <= 0) {
    return 0;
  }
  return Math.round(min + Math.random() * span);
}

/** 计算抖动后的动画时长（ms） */
export function getJitteredAnimationDuration(duration?: number, offset: number = 0): number {
  const value = normalizeComponentAnimationDuration(duration) + offset;
  return Math.min(
    MAX_COMPONENT_ANIMATION_DURATION,
    Math.max(MIN_COMPONENT_ANIMATION_DURATION, value),
  );
}
