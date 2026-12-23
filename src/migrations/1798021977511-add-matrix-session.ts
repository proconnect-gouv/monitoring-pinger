import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMatrixSession1798021977511 implements MigrationInterface {
  name = "AddMatrixSession1798021977511";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "matrix_session" ("id" integer NOT NULL, "accessToken" character varying NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_matrix_session_id" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "matrix_session"`);
  }
}
