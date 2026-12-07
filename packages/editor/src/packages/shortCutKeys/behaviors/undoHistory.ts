/**
 * 撤销到上一个历史
 *
 * @author tangjiahui
 * @date 2025/3/4
 */
import { RbsEngine } from "@/export";

export function undoHistory() {
  const engine = RbsEngine.getActiveEngine();
  if (!engine) return;
  const { data } = engine.history.goBack() || {};
  if (data) {
    engine.loadJSON(data);
  }
}
