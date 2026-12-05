import { randomBytes } from "node:crypto";
import {
  BeforeInsert,
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { Merchant } from "../../merchants/merchant.entity";
import { DiscountCode } from "./discount-code.entity";

export type CampaignDiscountType = "percentage" | "fixed";
export type CampaignStatus = "active" | "paused" | "cancelled";

@Entity({ name: "campaigns" })
@Index("IDX_campaigns_merchant_id", ["merchantId"])
@Unique("UQ_campaigns_slug", ["slug"])

@Check("CHK_campaigns_expires_after_starts", '"expires_at" > "starts_at"')
@Check("CHK_campaigns_total_quantity_positive", '"total_quantity" > 0')
@Check(
  "CHK_campaigns_claimed_count_range",
  '"claimed_count" >= 0 AND "claimed_count" <= "total_quantity"',
)
@Check("CHK_campaigns_discount_value_positive", '"discount_value" > 0')
@Check(
  "CHK_campaigns_discount_type",
  `"discount_type" IN ('percentage', 'fixed')`,
)
@Check(
  "CHK_campaigns_discount_value_range",
  `("discount_type" <> 'percentage') OR ("discount_value" <= 100)`,
)
@Check("CHK_campaigns_status", `"status" IN ('active', 'paused', 'cancelled')`)

export class Campaign {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "merchant_id", type: "uuid" })
  merchantId!: string;

  @ManyToOne(() => Merchant, { onDelete: "CASCADE" })
  @JoinColumn({
    name: "merchant_id",
    foreignKeyConstraintName: "FK_campaigns_merchant_id",
  })
  merchant?: Merchant;

  @Column({ type: "varchar", length: 150 })
  title!: string;

  @Column({ type: "text", nullable: true })
  description!: string | null;

  @Column({ name: "discount_type", type: "varchar", length: 20 })
  discountType!: CampaignDiscountType;

  @Column({ name: "discount_value", type: "integer" })
  discountValue!: number;

  @Column({ type: "varchar", length: 140 })
  slug!: string;

  @Column({ name: "total_quantity", type: "integer" })
  totalQuantity!: number;

  @Column({ name: "claimed_count", type: "integer", default: 0 })
  claimedCount!: number;

  @Column({ name: "starts_at", type: "timestamptz" })
  startsAt!: Date;

  @Column({ name: "expires_at", type: "timestamptz" })
  expiresAt!: Date;

  @Column({ type: "varchar", length: 20, default: "active" })
  status!: CampaignStatus;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;


  @BeforeInsert()
  generateSlug(): void {
    if (this.slug) {
      return;
    }

    const base = this.title
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 131)
      .replace(/-$/g, "");

    this.slug = `${base || "campaign"}-${randomBytes(4).toString("hex")}`;
  }
}