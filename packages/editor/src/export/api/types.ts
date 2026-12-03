/**
 * 大屏状态 API 类型
 *
 * @author tangjiahui
 * @date 2026/12/3
 */
import type {
  ComponentAnimationConfig,
  ComponentNodeType,
  Engine,
  EventData,
  PanelData,
} from "@/engine";

/** API 版本 */
export const RBS_SCREEN_API_VERSION = 1;

/** 可写字段名 */
export const WRITABLE_COMPONENT_NODE_KEYS = [
  "x",
  "y",
  "width",
  "height",
  "level",
  "name",
  "show",
  "lock",
  "options",
  "events",
] as const;

/** 错误码 */
export type RbsScreenApiErrorCode =
  | "not_ready"
  | "readonly_mode"
  | "unknown_c_id"
  | "component_not_found"
  | "duplicate_id"
  | "invalid_geometry"
  | "field_not_writable"
  | "invalid_input"
  | "batch_aborted";

/** 错误附加提示 */
export interface RbsScreenApiErrorHint {
  /** 当前可用组件 cId 列表 */
  cIds?: string[];
}

/** API 错误 */
export interface RbsScreenApiError {
  code: RbsScreenApiErrorCode;
  message: string;
  hint?: RbsScreenApiErrorHint;
}

/** 新增组件入参 */
export interface AddComponentInput {
  cId: string;
  id?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  level?: number;
  name?: string;
  show?: boolean;
  options?: Record<string, any>;
  /** 静态数据 */
  data?: any;
  /** 入场动画 */
  animation?: ComponentAnimationConfig;
}

/** 更新组件入参 */
export interface UpdateComponentInput {
  id: string;
  changes: ComponentNodeChanges;
}

/** 组件可写字段 */
export type ComponentNodeChanges = Partial<
  Pick<ComponentNodeType, (typeof WRITABLE_COMPONENT_NODE_KEYS)[number]>
> & {
  /** 静态数据 */
  data?: any;
};

/** 单条写结果 */
export interface WriteResultItem {
  ok: boolean;
  id?: string;
  /** 写入后的组件节点 */
  componentNode?: ComponentNodeType;
  error?: RbsScreenApiError;
}

/** 批量写结果 */
export interface WriteResult {
  ok: boolean;
  results: WriteResultItem[];
}

/** 删除结果 */
export interface RemoveResult extends WriteResult {
  /** 实际被删除的组件 id */
  removedIds: string[];
}

/** 已注册组件信息 */
export interface RegisteredComponent {
  cId: string;
  cName: string;
  category: string;
  description?: string;
  width: number;
  height: number;
  options?: Record<string, any>;
  staticDataSource?: any;
  panels?: PanelData[];
  exposes?: EventData[];
  triggers?: EventData[];
}

/** 状态 API 的运行时依赖 */
export interface RbsScreenApiHost {
  engine: Engine;
  /** 当前模式 */
  getMode(): "edit" | "preview";
  /** 是否已挂载 */
  isReady(): boolean;
}
