import { MigrationInterface, QueryRunner } from "typeorm";

export class DropMerchantBusinessNameUnique1796291603096 implements MigrationInterface {
    name = 'DropMerchantBusinessNameUnique1796291603096'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "merchants" DROP CONSTRAINT "UQ_c6661f84c3d46f6a686952682bf"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "merchants" ADD CONSTRAINT "UQ_c6661f84c3d46f6a686952682bf" UNIQUE ("business_name")`);
    }

}
