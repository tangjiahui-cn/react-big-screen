import { MigrationInterface, QueryRunner } from "typeorm";

export class ReplaceBlockWithMessage1798000000000 implements MigrationInterface {
  name = "ReplaceBlockWithMessage1798000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("DROP TABLE block");

    await queryRunner.query(
      `CREATE TABLE message (
        id                 CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
        conversation_id    CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
        turn_id            CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NULL,
        step_id            CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NULL,
        message_index      INT UNSIGNED NOT NULL,
        type               VARCHAR(32) NOT NULL,
        content            JSON NULL,
        tool_calls         JSON NULL,
        tool_call_id       VARCHAR(128) NULL,
        name               VARCHAR(128) NULL,
        status             VARCHAR(16) NULL,
        started_at         DATETIME(3) NOT NULL,
        finished_at        DATETIME(3) NOT NULL,
        invalid_tool_calls JSON NULL,
        additional_kwargs  JSON NULL,
        response_metadata  JSON NULL,
        artifact           JSON NULL,
        usage_metadata     JSON NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uk_message_conversation_index (conversation_id, message_index),
        KEY idx_message_turn (turn_id),
        KEY idx_message_step (step_id),
        CONSTRAINT fk_message_conversation FOREIGN KEY (conversation_id)
          REFERENCES conversation (id) ON DELETE CASCADE,
        CONSTRAINT fk_message_turn FOREIGN KEY (turn_id)
          REFERENCES turn (id) ON DELETE CASCADE,
        CONSTRAINT fk_message_step FOREIGN KEY (step_id)
          REFERENCES step (id) ON DELETE CASCADE,
        CONSTRAINT chk_message_index CHECK (message_index >= 1),
        CONSTRAINT chk_message_time CHECK (finished_at >= started_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='LangChain 消息表'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("DROP TABLE message");

    await queryRunner.query(
      `CREATE TABLE block (
        id              CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '内容块 id，ULID',
        step_id         CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属步骤',
        turn_id         CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属轮次',
        conversation_id CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属会话',
        block_index     INT UNSIGNED NOT NULL COMMENT '步骤内块序号，从 1 起',
        type            ENUM('input','text','thinking','tool_use','tool_result') NOT NULL
                        COMMENT '块类型：input 用户输入、text 正文、thinking 思考、tool_use 工具调用、tool_result 工具结果',
        content         MEDIUMTEXT NOT NULL COMMENT '原始字符串',
        created_at      DATETIME(3) NOT NULL COMMENT '块开始时间',
        finished_at     DATETIME(3) NOT NULL COMMENT '块结束时间',
        PRIMARY KEY (id),
        UNIQUE KEY uk_block_step (step_id, block_index),
        KEY idx_block_turn (turn_id),
        KEY idx_block_conversation (conversation_id),
        CONSTRAINT fk_block_step FOREIGN KEY (step_id)
          REFERENCES step (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    );
  }
}
