import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity("conversation")
export class ConversationEntity {
  @PrimaryColumn({ type: "char", length: 26, charset: "ascii", collation: "ascii_bin" })
  id!: string;

  @Column({ name: "created_at", type: "datetime", precision: 3 })
  createdAt!: Date;
}
