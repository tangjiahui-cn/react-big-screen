import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity("message")
export class MessageEntity {
  /** 消息主键 */
  @PrimaryColumn({ type: "char", length: 26, charset: "ascii", collation: "ascii_bin" })
  id!: string;

  /** 所属对话 */
  @Column({
    name: "conversation_id",
    type: "char",
    length: 26,
    charset: "ascii",
    collation: "ascii_bin",
  })
  conversationId!: string;

  /** 所属用户请求轮次 */
  @Column({
    name: "turn_id",
    type: "char",
    length: 26,
    charset: "ascii",
    collation: "ascii_bin",
    nullable: true,
  })
  turnId!: string | null;

  /** 产生消息的 agent 执行步骤 */
  @Column({
    name: "step_id",
    type: "char",
    length: 26,
    charset: "ascii",
    collation: "ascii_bin",
    nullable: true,
  })
  stepId!: string | null;

  /** 对话内消息顺序 */
  @Column({ name: "message_index", type: "int", unsigned: true })
  messageIndex!: number;

  /** LangChain 消息类型 */
  @Column({ type: "varchar", length: 32 })
  type!: string;

  /** 消息原始内容 */
  @Column({ type: "json", nullable: true })
  content!: unknown;

  /** AI 消息的工具调用 */
  @Column({ name: "tool_calls", type: "json", nullable: true })
  toolCalls!: unknown;

  /** Tool 消息对应的工具调用标识 */
  @Column({ name: "tool_call_id", type: "varchar", length: 128, nullable: true })
  toolCallId!: string | null;

  /** 消息名称 */
  @Column({ type: "varchar", length: 128, nullable: true })
  name!: string | null;

  /** Tool 消息执行状态 */
  @Column({ type: "varchar", length: 16, nullable: true })
  status!: string | null;

  /** 消息开始时间 */
  @Column({ name: "started_at", type: "datetime", precision: 3 })
  startedAt!: Date;

  /** 消息结束时间 */
  @Column({ name: "finished_at", type: "datetime", precision: 3 })
  finishedAt!: Date;

  /** 模型返回但无法解析的工具调用 */
  @Column({ name: "invalid_tool_calls", type: "json", nullable: true })
  invalidToolCalls!: unknown;

  /** 模型或厂商附加数据 */
  @Column({ name: "additional_kwargs", type: "json", nullable: true })
  additionalKwargs!: unknown;

  /** 模型响应元数据 */
  @Column({ name: "response_metadata", type: "json", nullable: true })
  responseMetadata!: unknown;

  /** Tool 消息不发给模型的附加数据 */
  @Column({ type: "json", nullable: true })
  artifact!: unknown;

  /** LangChain 标准化的 token 使用量 */
  @Column({ name: "usage_metadata", type: "json", nullable: true })
  usageMetadata!: unknown;
}
