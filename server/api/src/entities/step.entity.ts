import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity("step")
export class StepEntity {
  /** 步骤主键 */
  @PrimaryColumn({ type: "char", length: 26, charset: "ascii", collation: "ascii_bin" })
  id!: string;

  /** 所属轮次 */
  @Column({
    name: "turn_id",
    type: "char",
    length: 26,
    charset: "ascii",
    collation: "ascii_bin",
  })
  turnId!: string;

  /** 所属会话 */
  @Column({
    name: "conversation_id",
    type: "char",
    length: 26,
    charset: "ascii",
    collation: "ascii_bin",
  })
  conversationId!: string;

  /** 轮次内步骤序号 */
  @Column({ name: "step_index", type: "int", unsigned: true })
  stepIndex!: number;

  /** 本次模型调用开始时间 */
  @Column({ name: "created_at", type: "datetime", precision: 3 })
  createdAt!: Date;

  /** 本次模型调用结束时间 */
  @Column({ name: "finished_at", type: "datetime", precision: 3, nullable: true })
  finishedAt!: Date | null;
}
