import { useCallback, useEffect, useRef } from "react";

interface PointerDragHandlers {
  onMove: (event: PointerEvent) => void;
  onEnd?: () => void;
}

/** 在 window 上监听一次指针拖拽 */
export function usePointerDrag(): (handlers: PointerDragHandlers) => void {
  const cleanupRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    cleanupRef.current?.();
    cleanupRef.current = null;
  }, []);

  const start = useCallback(
    (handlers: PointerDragHandlers) => {
      stop();
      const onMove = (event: PointerEvent) => handlers.onMove(event);
      const onEnd = () => {
        stop();
        handlers.onEnd?.();
      };
      cleanupRef.current = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onEnd);
        window.removeEventListener("pointercancel", onEnd);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onEnd);
      window.addEventListener("pointercancel", onEnd);
    },
    [stop],
  );

  useEffect(() => () => stop(), [stop]);

  return start;
}
