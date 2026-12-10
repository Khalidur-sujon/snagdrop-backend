import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateClaimsAndCustomersTables1796887727234 implements MigrationInterface {
    name = 'CreateClaimsAndCustomersTables1796887727234'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "customers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(120) NOT NULL, "phone" character varying(20) NOT NULL, "email" character varying(255) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_customers_phone" UNIQUE ("phone"), CONSTRAINT "PK_133ec679a801fab5e070f73d3ea" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_customers_email" ON "customers" ("email") `);
        await queryRunner.query(`CREATE TABLE "claims" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "campaign_id" uuid NOT NULL, "code_id" uuid NOT NULL, "customer_id" uuid NOT NULL, "claimed_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "redeemed_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "UQ_claims_code_id" UNIQUE ("code_id"), CONSTRAINT "UQ_claims_campaign_customer" UNIQUE ("campaign_id", "customer_id"), CONSTRAINT "PK_96c91970c0dcb2f69fdccd0a698" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_claims_customer_id" ON "claims" ("customer_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_claims_campaign_id" ON "claims" ("campaign_id") `);
        await queryRunner.query(`ALTER TABLE "discount_codes" DROP COLUMN "claimed_at"`);
        await queryRunner.query(`ALTER TABLE "discount_codes" DROP COLUMN "redeemed_at"`);
        await queryRunner.query(`ALTER TABLE "claims" ADD CONSTRAINT "FK_claims_campaign_id" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "claims" ADD CONSTRAINT "FK_claims_code_id" FOREIGN KEY ("code_id") REFERENCES "discount_codes"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "claims" ADD CONSTRAINT "FK_claims_customer_id" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "claims" DROP CONSTRAINT "FK_claims_customer_id"`);
        await queryRunner.query(`ALTER TABLE "claims" DROP CONSTRAINT "FK_claims_code_id"`);
        await queryRunner.query(`ALTER TABLE "claims" DROP CONSTRAINT "FK_claims_campaign_id"`);
        await queryRunner.query(`ALTER TABLE "discount_codes" ADD "redeemed_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "discount_codes" ADD "claimed_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`DROP INDEX "public"."IDX_claims_campaign_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_claims_customer_id"`);
        await queryRunner.query(`DROP TABLE "claims"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_customers_email"`);
        await queryRunner.query(`DROP TABLE "customers"`);
    }

}
