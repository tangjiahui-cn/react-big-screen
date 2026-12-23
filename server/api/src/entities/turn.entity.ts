import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity("turn")
export class TurnEntity {
  /** 轮次主键 */
  @PrimaryColumn({ type: "char", length: 26, charset: "ascii", collation: "ascii_bin" })
  id!: string;

  /** 所属会话 */
  @Column({
    name: "conversation_id",
    type: "char",
    length: 26,
    charset: "ascii",
    collation: "ascii_bin",
  })
  conversationId!: string;

  /** 会话内轮次序号 */
  @Column({ name: "turn_index", type: "int", unsigned: true })
  turnIndex!: number;

  /** 本轮开始时间 */
  @Column({ name: "created_at", type: "datetime", precision: 3 })
  createdAt!: Date;

  /** 本轮结束时间 */
  @Column({ name: "finished_at", type: "datetime", precision: 3, nullable: true })
  finishedAt!: Date | null;
}
