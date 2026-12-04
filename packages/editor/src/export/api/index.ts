/**
 * 大屏状态 API
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import { cloneDeep } from "lodash-es";
import type { ComponentAnimationType, ComponentNodeType, ComponentType, JsonType } from "@/engine";
import {
  RBS_SCREEN_API_VERSION,
  WRITABLE_COMPONENT_NODE_KEYS,
  type AddComponentInput,
  type RegisteredComponent,
  type RemoveResult,
  type RbsScreenApiError,
  type RbsScreenApiErrorCode,
  type RbsScreenApiHost,
  type UpdateComponentInput,
  type WriteResult,
  type WriteResultItem,
} from "./types";

const WRITABLE_KEY_SET = new Set<string>(WRITABLE_COMPONENT_NODE_KEYS);

/** 新增组件的默认入场动画方向 */
const DEFAULT_ANIMATION_INITIAL: ComponentAnimationType = "fly-up";

/** 合法的入场动画方向 */
const ANIMATION_INITIALS = new Set<ComponentAnimationType>([
  "fly-up",
  "fly-down",
  "fly-left",
  "fly-right",
]);

/** 构造 API 错误 */
function createError(
  code: RbsScreenApiErrorCode,
  message: string,
  hint?: RbsScreenApiError["hint"],
): RbsScreenApiError {
  return hint ? { code, message, hint } : { code, message };
}

/** 构造批量中止错误 */
function createBatchAbortedError(): RbsScreenApiError {
  return createError("batch_aborted", "batch aborted because another item is invalid");
}

/** 判断是否有限数字 */
function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** 投影已注册组件 */
function toRegisteredComponent(component: ComponentType): RegisteredComponent {
  return {
    cId: component.cId,
    cName: component.cName,
    category: component.category,
    description: component.description,
    width: component.width,
    height: component.height,
    options: cloneDeep(component.options),
    staticDataSource: cloneDeep(component.staticDataSource),
    panels: cloneDeep(component.panels),
    exposes: cloneDeep(component.exposes),
    triggers: cloneDeep(component.triggers),
  };
}

export class RbsScreenApi {
  /** API 版本 */
  public readonly version: number = RBS_SCREEN_API_VERSION;
  private host: RbsScreenApiHost;

  constructor(host: RbsScreenApiHost) {
    this.host = host;
  }

  /*************************** 查询 ***************************/

  // 获取已注册组件
  public async getComponents(): Promise<RegisteredComponent[]> {
    this.assertReady();
    return this.host.engine.component.getAll().map(toRegisteredComponent);
  }

  // 获取当前页组件节点
  public async getComponentNodes(): Promise<ComponentNodeType[]> {
    this.assertReady();
    return this.host.engine.componentNode.getAll().map((componentNode) => {
      return { ...componentNode };
    });
  }

  // 获取单个组件节点
  public async getComponent(id: string): Promise<ComponentNodeType | undefined> {
    this.assertReady();
    const componentNode = this.host.engine.componentNode.get(id);
    return componentNode ? { ...componentNode } : undefined;
  }

  // 获取整屏 JSON
  public async getScreen(): Promise<JsonType> {
    this.assertReady();
    const json = await this.host.engine.getJSON();
    return {
      ...json,
      config: { ...json.config },
      pages: json.pages?.map((page) => {
        return { ...page };
      }),
      componentNodes: json.componentNodes?.map((componentNode) => {
        return { ...componentNode };
      }),
    };
  }

  /*************************** 新增 ***************************/

  // 新增组件
  public async addComponent(input: AddComponentInput | AddComponentInput[]): Promise<WriteResult> {
    this.assertWritable();
    const inputs = Array.isArray(input) ? input : [input];
    if (!inputs.length) return { ok: true, results: [] };

    const errors = inputs.map((item) => this.validateAdd(item));
    if (errors.some(Boolean)) {
      return {
        ok: false,
        results: this.toAbortedResults(
          inputs.map((item) => item?.id),
          errors,
        ),
      };
    }

    await this.prepareHistoryBaseline();
    const componentNodes = inputs.map((item) => this.createComponentNode(item));
    this.host.engine.componentNode.add(componentNodes);
    await this.commitHistory(`SDK 新增 ${componentNodes.length} 个组件`);

    return {
      ok: true,
      results: componentNodes.map((componentNode) => {
        return {
          ok: true,
          id: componentNode.id,
          componentNode: { ...componentNode },
        };
      }),
    };
  }

  /*************************** 更新 ***************************/

  // 更新组件
  public async updateComponents(
    input: UpdateComponentInput | UpdateComponentInput[],
  ): Promise<WriteResult> {
    this.assertWritable();
    const inputs = Array.isArray(input) ? input : [input];
    if (!inputs.length) return { ok: true, results: [] };

    const errors = inputs.map((item) => this.validateUpdate(item));
    if (errors.some(Boolean)) {
      return {
        ok: false,
        results: this.toAbortedResults(
          inputs.map((item) => item?.id),
          errors,
        ),
      };
    }

    await this.prepareHistoryBaseline();
    const componentNodes = inputs.map((item) => this.applyUpdate(item));
    await this.commitHistory(`SDK 更新 ${componentNodes.length} 个组件`);

    return {
      ok: true,
      results: componentNodes.map((componentNode) => {
        return {
          ok: true,
          id: componentNode.id,
          componentNode: { ...componentNode },
        };
      }),
    };
  }

  /*************************** 删除 ***************************/

  // 删除组件
  public async removeComponents(id: string | string[]): Promise<RemoveResult> {
    this.assertWritable();
    const ids = Array.isArray(id) ? id : [id];
    if (!ids.length) return { ok: true, results: [], removedIds: [] };

    const errors = ids.map((value) => this.validateRemove(value));
    if (errors.some(Boolean)) {
      return {
        ok: false,
        results: this.toAbortedResults(ids, errors),
        removedIds: [],
      };
    }

    await this.prepareHistoryBaseline();
    const beforeIds = new Set(this.host.engine.componentNode.getAll().map((item) => item.id));
    this.host.engine.componentNode.delete(ids);
    const afterIds = new Set(this.host.engine.componentNode.getAll().map((item) => item.id));
    const removedIds = Array.from(beforeIds).filter((value) => !afterIds.has(value));
    await this.commitHistory(`SDK 删除 ${ids.length} 个组件`);

    return {
      ok: true,
      results: ids.map((value) => {
        return { ok: true, id: value };
      }),
      removedIds,
    };
  }

  /** 删除当前页全部组件 */
  public async removeAllComponents(): Promise<RemoveResult> {
    this.assertWritable();
    const ids = this.host.engine.componentNode.getAll().map((componentNode) => componentNode.id);
    return this.removeComponents(ids);
  }

  /*************************** 门禁 ***************************/

  // 校验已就绪
  private assertReady(): void {
    if (!this.host.isReady()) {
      throw createError("not_ready", "screen api is not ready, mount the engine first");
    }
  }

  // 校验可写
  private assertWritable(): void {
    this.assertReady();
    if (this.host.getMode() === "preview") {
      throw createError("readonly_mode", "screen api is read-only in preview mode");
    }
  }

  /*************************** 校验 ***************************/

  // 当前可用组件 cId 列表
  private getCIds(): string[] {
    return this.host.engine.component.getAll().map((component) => component.cId);
  }

  // 校验几何值
  private validateGeometry(values: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    level?: number;
  }): RbsScreenApiError | undefined {
    if (values.width !== undefined && (!isFiniteNumber(values.width) || values.width <= 0)) {
      return createError("invalid_geometry", "width must be a positive number");
    }
    if (values.height !== undefined && (!isFiniteNumber(values.height) || values.height <= 0)) {
      return createError("invalid_geometry", "height must be a positive number");
    }
    if (values.x !== undefined && !isFiniteNumber(values.x)) {
      return createError("invalid_geometry", "x must be a finite number");
    }
    if (values.y !== undefined && !isFiniteNumber(values.y)) {
      return createError("invalid_geometry", "y must be a finite number");
    }
    if (values.level !== undefined && !isFiniteNumber(values.level)) {
      return createError("invalid_geometry", "level must be a finite number");
    }
  }

  // 校验新增入参
  private validateAdd(input: AddComponentInput): RbsScreenApiError | undefined {
    if (!input || typeof input !== "object") {
      return createError("invalid_input", "add input must be an object");
    }
    if (!input.cId || typeof input.cId !== "string") {
      return createError("invalid_input", "cId is required");
    }
    if (!this.host.engine.component.get(input.cId)) {
      return createError("unknown_c_id", `component template not found: ${input.cId}`, {
        cIds: this.getCIds(),
      });
    }
    if (input.id !== undefined && (!input.id || typeof input.id !== "string")) {
      return createError("invalid_input", "id must be a non-empty string");
    }
    if (input.id && this.host.engine.componentNode.get(input.id)) {
      return createError("duplicate_id", `component node already exists: ${input.id}`);
    }
    if (input.options !== undefined && !this.isPlainObject(input.options)) {
      return createError("invalid_input", "options must be an object");
    }
    const animationError = this.validateAnimation(input.animation);
    if (animationError) {
      return animationError;
    }
    return this.validateGeometry(input);
  }

  // 校验入场动画
  private validateAnimation(
    animation: AddComponentInput["animation"],
  ): RbsScreenApiError | undefined {
    if (animation === undefined) return undefined;
    if (!this.isPlainObject(animation)) {
      return createError("invalid_input", "animation must be an object");
    }
    if (animation.initial !== undefined && !ANIMATION_INITIALS.has(animation.initial)) {
      return createError("invalid_input", `animation.initial is invalid: ${animation.initial}`);
    }
    if (
      animation.duration !== undefined &&
      (!isFiniteNumber(animation.duration) || animation.duration <= 0)
    ) {
      return createError("invalid_input", "animation.duration must be a positive number");
    }
    return undefined;
  }

  // 校验更新入参
  private validateUpdate(input: UpdateComponentInput): RbsScreenApiError | undefined {
    if (!input || typeof input !== "object") {
      return createError("invalid_input", "update input must be an object");
    }
    if (!input.id || typeof input.id !== "string") {
      return createError("invalid_input", "id is required");
    }
    if (!this.host.engine.componentNode.get(input.id)) {
      return createError("component_not_found", `component node not found: ${input.id}`);
    }
    const changes = input.changes;
    if (!this.isPlainObject(changes)) {
      return createError("invalid_input", "changes must be an object");
    }
    for (const key of Object.keys(changes)) {
      if (key === "data") continue;
      if (!WRITABLE_KEY_SET.has(key)) {
        return createError("field_not_writable", `field is not writable: ${key}`);
      }
    }
    if (changes.options !== undefined && !this.isPlainObject(changes.options)) {
      return createError("invalid_input", "options must be an object");
    }
    if (changes.events !== undefined && !Array.isArray(changes.events)) {
      return createError("invalid_input", "events must be an array");
    }
    return this.validateGeometry(changes);
  }

  // 校验删除入参
  private validateRemove(id: string): RbsScreenApiError | undefined {
    if (!id || typeof id !== "string") {
      return createError("invalid_input", "id must be a non-empty string");
    }
    if (!this.host.engine.componentNode.get(id)) {
      return createError("component_not_found", `component node not found: ${id}`);
    }
  }

  // 判断是否普通对象
  private isPlainObject(value: unknown): value is Record<string, any> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  // 转换为逐条中止结果
  private toAbortedResults(
    ids: (string | undefined)[],
    errors: (RbsScreenApiError | undefined)[],
  ): WriteResultItem[] {
    return errors.map((error, index) => {
      return {
        ok: false,
        id: ids[index],
        error: error ?? createBatchAbortedError(),
      };
    });
  }

  /*************************** 写入 ***************************/

  // 创建组件节点
  private createComponentNode(input: AddComponentInput): ComponentNodeType {
    const { engine } = this.host;
    const component = engine.component.get(input.cId)!;
    const extComponentNode: Partial<ComponentNodeType> = {
      pageId: engine.config.getCurrentPage(),
    };
    if (input.id !== undefined) extComponentNode.id = input.id;
    if (input.x !== undefined) extComponentNode.x = input.x;
    if (input.y !== undefined) extComponentNode.y = input.y;
    if (input.width !== undefined) extComponentNode.width = input.width;
    if (input.height !== undefined) extComponentNode.height = input.height;
    if (input.level !== undefined) extComponentNode.level = input.level;
    if (input.name !== undefined) extComponentNode.name = input.name;
    if (input.show !== undefined) extComponentNode.show = input.show;
    if (input.options !== undefined) extComponentNode.options = input.options;
    extComponentNode.animation = input.animation
      ? { ...input.animation }
      : { initial: DEFAULT_ANIMATION_INITIAL };

    const componentNode = engine.componentNode.createFromComponent(component, extComponentNode);
    if (input.data !== undefined) {
      componentNode.staticDataSource = input.data;
      componentNode.dataSourceType = "static";
    }
    return componentNode;
  }

  // 应用更新
  private applyUpdate(input: UpdateComponentInput): ComponentNodeType {
    const { engine } = this.host;
    const originComponentNode = engine.componentNode.get(input.id)!;
    const changes = input.changes;

    const extComponentNode: Partial<ComponentNodeType> = {};
    for (const key of WRITABLE_COMPONENT_NODE_KEYS) {
      if (changes[key] === undefined) continue;
      (extComponentNode as any)[key] = changes[key];
    }
    if (changes.options !== undefined) {
      extComponentNode.options = {
        ...(originComponentNode.options || {}),
        ...changes.options,
      };
    }
    if (changes.data !== undefined) {
      extComponentNode.staticDataSource = changes.data;
      extComponentNode.dataSourceType = "static";
    }

    return engine.componentNode.update(input.id, extComponentNode) || originComponentNode;
  }

  // 记录写前基线
  private async prepareHistoryBaseline(): Promise<void> {
    const { engine } = this.host;
    if (engine.history.getAll().length) return;
    const json = await engine.getJSON();
    engine.history.setInitData(cloneDeep(json));
  }

  // 记录写入历史
  private async commitHistory(description: string): Promise<void> {
    const { engine } = this.host;
    const json = await engine.getJSON();
    engine.history.add(cloneDeep(json), description);
  }
}
