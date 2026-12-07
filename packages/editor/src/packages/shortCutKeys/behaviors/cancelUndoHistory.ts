/**
 * 取消撤销历史
 *
 * @author tangjiahui
 * @date 2025/3/4
 */
import { RbsEngine } from "@/export";

export function cancelUndoHistory() {
  const engine = RbsEngine.getActiveEngine();
  if (!engine) return;
  const { data } = engine.history.goForward() || {};
  if (data) {
    engine.loadJSON(data as any);
  }
}
