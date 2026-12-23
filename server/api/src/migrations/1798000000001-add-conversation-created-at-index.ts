import { MigrationInterface, QueryRunner } from "typeorm";

export class AddConversationCreatedAtIndex1798000000001 implements MigrationInterface {
  name = "AddConversationCreatedAtIndex1798000000001";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "ALTER TABLE conversation ADD KEY idx_conversation_created_at (created_at)",
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("ALTER TABLE conversation DROP INDEX idx_conversation_created_at");
  }
}
