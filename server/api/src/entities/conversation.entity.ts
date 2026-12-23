import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity("conversation")
export class ConversationEntity {
  /** 会话主键 */
  @PrimaryColumn({ type: "char", length: 26, charset: "ascii", collation: "ascii_bin" })
  id!: string;

  /** 会话创建时间 */
  @Column({ name: "created_at", type: "datetime", precision: 3 })
  createdAt!: Date;
}
