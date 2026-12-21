import { Column, Entity, PrimaryColumn } from "typeorm";

export type BlockType = "input" | "text" | "thinking" | "tool_use" | "tool_result";

@Entity("block")
export class BlockEntity {
  @PrimaryColumn({ type: "char", length: 26, charset: "ascii", collation: "ascii_bin" })
  id!: string;

  @Column({
    name: "step_id",
    type: "char",
    length: 26,
    charset: "ascii",
    collation: "ascii_bin",
  })
  stepId!: string;

  @Column({
    name: "turn_id",
    type: "char",
    length: 26,
    charset: "ascii",
    collation: "ascii_bin",
  })
  turnId!: string;

  @Column({
    name: "conversation_id",
    type: "char",
    length: 26,
    charset: "ascii",
    collation: "ascii_bin",
  })
  conversationId!: string;

  @Column({ name: "block_index", type: "int", unsigned: true })
  blockIndex!: number;

  @Column({ type: "enum", enum: ["input", "text", "thinking", "tool_use", "tool_result"] })
  type!: BlockType;

  @Column({ type: "mediumtext" })
  content!: string;

  @Column({ name: "created_at", type: "datetime", precision: 3 })
  createdAt!: Date;

  @Column({ name: "finished_at", type: "datetime", precision: 3 })
  finishedAt!: Date;
}
