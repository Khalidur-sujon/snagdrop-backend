import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCampaignAndDiscountCode1796467011579 implements MigrationInterface {
    name = 'CreateCampaignAndDiscountCode1796467011579'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "campaigns" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "merchant_id" uuid NOT NULL, "title" character varying(150) NOT NULL, "description" text, "discount_type" character varying(20) NOT NULL, "discount_value" integer NOT NULL, "slug" character varying(140) NOT NULL, "total_quantity" integer NOT NULL, "claimed_count" integer NOT NULL DEFAULT '0', "starts_at" TIMESTAMP WITH TIME ZONE NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'active', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_campaigns_slug" UNIQUE ("slug"), CONSTRAINT "CHK_campaigns_status" CHECK ("status" IN ('active', 'paused', 'cancelled')), CONSTRAINT "CHK_campaigns_discount_value_range" CHECK (("discount_type" <> 'percentage') OR ("discount_value" <= 100)), CONSTRAINT "CHK_campaigns_discount_type" CHECK ("discount_type" IN ('percentage', 'fixed')), CONSTRAINT "CHK_campaigns_discount_value_positive" CHECK ("discount_value" > 0), CONSTRAINT "CHK_campaigns_claimed_count_range" CHECK ("claimed_count" >= 0 AND "claimed_count" <= "total_quantity"), CONSTRAINT "CHK_campaigns_total_quantity_positive" CHECK ("total_quantity" > 0), CONSTRAINT "CHK_campaigns_expires_after_starts" CHECK ("expires_at" > "starts_at"), CONSTRAINT "PK_831e3fcd4fc45b4e4c3f57a9ee4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_campaigns_merchant_id" ON "campaigns" ("merchant_id") `);
        await queryRunner.query(`CREATE TABLE "discount_codes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "campaign_id" uuid NOT NULL, "code" character varying(64) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'available', "claimed_at" TIMESTAMP WITH TIME ZONE, "redeemed_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_discount_codes_code" UNIQUE ("code"), CONSTRAINT "CHK_discount_codes_status" CHECK ("status" IN ('available', 'claimed', 'redeemed')), CONSTRAINT "PK_c0170a28d937472e9ce50fdce17" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_discount_codes_campaign_status" ON "discount_codes" ("campaign_id", "status") `);
        await queryRunner.query(`ALTER TABLE "campaigns" ADD CONSTRAINT "FK_campaigns_merchant_id" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "discount_codes" ADD CONSTRAINT "FK_discount_codes_campaign_id" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "discount_codes" DROP CONSTRAINT "FK_discount_codes_campaign_id"`);
        await queryRunner.query(`ALTER TABLE "campaigns" DROP CONSTRAINT "FK_campaigns_merchant_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_discount_codes_campaign_status"`);
        await queryRunner.query(`DROP TABLE "discount_codes"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_campaigns_merchant_id"`);
        await queryRunner.query(`DROP TABLE "campaigns"`);
    }

}
