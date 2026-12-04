/** 助手形态 */
export type AssistantMode = "closed" | "horizontal" | "vertical";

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
}

/** 缩放方向 */
export type ResizeDirection = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";
