/**
 * AI 模拟场景
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { EXAMPLE } from "@rbs-ai/editor";
import type { AddComponentInput, ComponentNodeType, JsonType, RbsScreenApi } from "@rbs-ai/editor";
import type { ApiMethodName } from "./useApiCall";

/** 经典大屏背景图层级（新增流程会把层级 0 改写为自增值） */
const MIN_LEVEL = 1;

/** 行扫描的纵向容差（px） */
const ROW_TOLERANCE = 40;

/** 模拟步骤 */
interface AiMockStep {
  /** 步骤标题 */
  title: string;
  /** 调用的 API 方法 */
  method: ApiMethodName;
  /** 生成调用入参 */
  getRequest(api: RbsScreenApi): Promise<any> | any;
  /** 执行调用 */
  run(api: RbsScreenApi, request: any): Promise<any>;
}

/** 组件节点转新增入参 */
function toAddInput(node: ComponentNodeType): AddComponentInput {
  const input: AddComponentInput = {
    cId: node.cId,
    id: node.id,
    x: node.x,
    y: node.y,
    width: node.width,
    height: node.height,
    level: Math.max(node.level ?? MIN_LEVEL, MIN_LEVEL),
    name: node.name,
    show: node.show,
    options: node.options,
  };
  if (node.staticDataSource !== undefined) {
    input.data = node.staticDataSource;
  }
  return input;
}

/** 按行扫描排序（从上到下、从左到右） */
function sortByRowScan(nodes: ComponentNodeType[]): ComponentNodeType[] {
  const rows: ComponentNodeType[][] = [];
  [...nodes]
    .sort((a, b) => a.y - b.y)
    .forEach((node) => {
      const currentRow = rows[rows.length - 1];
      if (currentRow && node.y - currentRow[0].y <= ROW_TOLERANCE) {
        currentRow.push(node);
      } else {
        rows.push([node]);
      }
    });
  return rows.flatMap((row) => row.sort((a, b) => a.x - b.x));
}

/** 清空画布步骤 */
const CLEAR_CANVAS_STEP: AiMockStep = {
  title: "清空画布",
  method: "removeComponents",
  getRequest: async (api) => (await api.getComponentNodes()).map((node) => node.id),
  run: (api, ids: string[]) => api.removeComponents(ids),
};

/** 创建经典大屏搭建步骤 */
function createClassicSteps(json: JsonType): AiMockStep[] {
  const nodes = sortByRowScan(json.componentNodes ?? []);
  return [
    CLEAR_CANVAS_STEP,
    ...nodes.map((node, index): AiMockStep => {
      const payload = toAddInput(node);
      return {
        title: `新增 ${index + 1}/${nodes.length}：${node.cName}`,
        method: "addComponent",
        getRequest: () => payload,
        run: (api, request: AddComponentInput) => api.addComponent(request),
      };
    }),
  ];
}

/** 经典大屏模拟步骤 */
export const AI_MOCK_STEPS: AiMockStep[] = createClassicSteps(EXAMPLE.classic);

/** 校验经典大屏组件是否全部就位 */
export async function verifyClassicNodes(
  api: RbsScreenApi,
): Promise<{ total: number; missing: string[] }> {
  const expectedIds = (EXAMPLE.classic.componentNodes ?? []).map((node) => node.id);
  const currentIds = new Set((await api.getComponentNodes()).map((node) => node.id));
  return {
    total: expectedIds.length,
    missing: expectedIds.filter((id) => !currentIds.has(id)),
  };
}
