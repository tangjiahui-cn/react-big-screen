/**
 * 前往指定历史
 *
 * @author tangjiahui
 * @date 2025/3/4
 */
import { RbsEngine } from "@/export";

export function goHistory(stepId: string) {
  const engine = RbsEngine.getActiveEngine();
  if (!engine) return;
  const { data } = engine.history.go(stepId) || {};
  if (data) {
    engine.instance.unselectAll();
    engine.loadJSON(data as any);
  }
}
