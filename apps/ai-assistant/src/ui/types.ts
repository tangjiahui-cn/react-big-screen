/** 助手形态 */
export type AssistantMode = "closed" | "horizontal" | "vertical";

/** 竖向聊天框的位置与尺寸 */
export interface AssistantChatRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** 缩放方向 */
export type ResizeDirection = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";
