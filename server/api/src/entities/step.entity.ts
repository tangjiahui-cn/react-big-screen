import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity("step")
export class StepEntity {
  @PrimaryColumn({ type: "char", length: 26, charset: "ascii", collation: "ascii_bin" })
  id!: string;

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

  @Column({ name: "step_index", type: "int", unsigned: true })
  stepIndex!: number;

  @Column({ name: "created_at", type: "datetime", precision: 3 })
  createdAt!: Date;

  @Column({ name: "finished_at", type: "datetime", precision: 3, nullable: true })
  finishedAt!: Date | null;
}
