/** 助手形态 */
export type AssistantMode = "closed" | "horizontal" | "vertical";

/** 对话展示消息 */
export interface AssistantMessage {
  /** 展示角色 */
  role: "user" | "assistant";
  /** 展示文本 */
  text: string;
}

/** 任务状态 */
export type AssistantTaskStatus = "running" | "done" | "failed";

/** 任务日志 */
export interface AssistantTaskLog {
  /** 最新记录 */
  text: string;
  /** 任务状态 */
  status: AssistantTaskStatus;
  /** 当前步骤 */
  step?: number;
  /** 总步骤 */
  total?: number;
  /** 已用时间 */
  elapsed?: string;
}

/** 竖向聊天框的位置与尺寸 */
export interface AssistantChatRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** 助手视图状态 */
export interface AssistantViewState {
  /** 是否展开 */
  open: boolean;
  /** 是否竖向 */
  vertical: boolean;
  /** 竖向聊天框位置与尺寸 */
  chat: AssistantChatRect | null;
  /** 任务面板是否展开 */
  taskExpanded?: boolean;
  /** 任务面板高度 */
  taskPanelHeight?: number;
}

/** 缩放方向 */
export type ResizeDirection = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";
