import type { PointerEvent as ReactPointerEvent } from "react";
import type { ResizeDirection } from "../../types";
import styles from "./index.module.less";

const DIRECTIONS: ResizeDirection[] = ["n", "s", "e", "w", "nw", "ne", "sw", "se"];

/** 缩放手柄入参 */
export interface ResizeHandlesProps {
  /** 当前激活的方向 */
  activeDir: ResizeDirection | null;
  /** 开始缩放 */
  onResizeStart: (event: ReactPointerEvent<HTMLDivElement>, dir: ResizeDirection) => void;
}

/**
 * ResizeHandles（八向缩放手柄）
 */
export function ResizeHandles(props: ResizeHandlesProps) {
  return (
    <>
      {DIRECTIONS.map((dir) => (
        <div
          key={dir}
          className={[
            "rbs-ai-rz",
            `rbs-ai-rz-${dir}`,
            styles.component,
            props.activeDir === dir ? "is-active" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onPointerDown={(event) => props.onResizeStart(event, dir)}
        />
      ))}
    </>
  );
}
