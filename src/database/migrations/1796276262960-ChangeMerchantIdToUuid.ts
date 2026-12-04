import { MigrationInterface, QueryRunner } from "typeorm";

export class ChangeMerchantIdToUuid1796276262960 implements MigrationInterface {
    name = 'ChangeMerchantIdToUuid1796276262960'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "merchants" DROP CONSTRAINT "merchants_pkey"`);
        await queryRunner.query(`ALTER TABLE "merchants" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "merchants" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "merchants" ADD CONSTRAINT "PK_4fd312ef25f8e05ad47bfe7ed25" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "merchants" DROP COLUMN "name"`);
        await queryRunner.query(`ALTER TABLE "merchants" ADD "name" character varying(100) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "merchants" DROP CONSTRAINT "merchants_business_name_key"`);
        await queryRunner.query(`ALTER TABLE "merchants" DROP COLUMN "business_name"`);
        await queryRunner.query(`ALTER TABLE "merchants" ADD "business_name" character varying(150) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "merchants" ADD CONSTRAINT "UQ_c6661f84c3d46f6a686952682bf" UNIQUE ("business_name")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "merchants" DROP CONSTRAINT "UQ_c6661f84c3d46f6a686952682bf"`);
        await queryRunner.query(`ALTER TABLE "merchants" DROP COLUMN "business_name"`);
        await queryRunner.query(`ALTER TABLE "merchants" ADD "business_name" character varying(255) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "merchants" ADD CONSTRAINT "merchants_business_name_key" UNIQUE ("business_name")`);
        await queryRunner.query(`ALTER TABLE "merchants" DROP COLUMN "name"`);
        await queryRunner.query(`ALTER TABLE "merchants" ADD "name" character varying(255) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "merchants" DROP CONSTRAINT "PK_4fd312ef25f8e05ad47bfe7ed25"`);
        await queryRunner.query(`ALTER TABLE "merchants" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "merchants" ADD "id" BIGSERIAL NOT NULL`);
        await queryRunner.query(`ALTER TABLE "merchants" ADD CONSTRAINT "merchants_pkey" PRIMARY KEY ("id")`);
    }

}
