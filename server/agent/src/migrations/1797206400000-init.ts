import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1797206400000 implements MigrationInterface {
  name = "Init1797206400000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE conversation (
        id         CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '会话 id，ULID',
        created_at DATETIME(3) NOT NULL COMMENT '创建时间',
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    );

    await queryRunner.query(
      `CREATE TABLE turn (
        id              CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '轮次 id，ULID',
        conversation_id CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属会话',
        turn_index      INT UNSIGNED NOT NULL COMMENT '会话内轮次序号，从 1 起',
        created_at      DATETIME(3) NOT NULL COMMENT '本轮开始时间',
        finished_at     DATETIME(3) DEFAULT NULL COMMENT '本轮结束时间，NULL 表示进行中',
        PRIMARY KEY (id),
        UNIQUE KEY uk_turn_conversation (conversation_id, turn_index),
        CONSTRAINT fk_turn_conversation FOREIGN KEY (conversation_id)
          REFERENCES conversation (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    );

    await queryRunner.query(
      `CREATE TABLE step (
        id              CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '步骤 id，ULID',
        turn_id         CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属轮次',
        conversation_id CHAR(26) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '所属会话',
        step_index      INT UNSIGNED NOT NULL COMMENT '轮次内步骤序号，从 1 起',
        created_at      DATETIME(3) NOT NULL COMMENT '本次模型调用开始时间',
        finished_at     DATETIME(3) DEFAULT NULL COMMENT '本次模型调用结束时间，NULL 表示进行中',
        PRIMARY KEY (id),
        UNIQUE KEY uk_step_turn (turn_id, step_index),
        KEY idx_step_conversation (conversation_id),
        CONSTRAINT fk_step_turn FOREIGN KEY (turn_id)
          REFERENCES turn (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    );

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

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("DROP TABLE block");
    await queryRunner.query("DROP TABLE step");
    await queryRunner.query("DROP TABLE turn");
    await queryRunner.query("DROP TABLE conversation");
  }
}
