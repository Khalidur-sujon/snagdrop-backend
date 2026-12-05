import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { Campaign } from "./campaign.entity";

export type DiscountCodeStatus = "available" | "claimed" | "redeemed";

@Entity({ name: "discount_codes" })
@Index("IDX_discount_codes_campaign_status", ["campaignId", "status"])
@Unique("UQ_discount_codes_code", ["code"])
@Check(
  "CHK_discount_codes_status",
  `"status" IN ('available', 'claimed', 'redeemed')`,
)
export class DiscountCode {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "campaign_id", type: "uuid" })
  campaignId!: string;

  @ManyToOne(() => Campaign, { onDelete: "CASCADE" })
  @JoinColumn({
    name: "campaign_id",
    foreignKeyConstraintName: "FK_discount_codes_campaign_id",
  })
  campaign?: Campaign;

  @Column({ type: "varchar", length: 64 })
  code!: string;

  @Column({ type: "varchar", length: 20, default: "available" })
  status!: DiscountCodeStatus;

  @Column({ name: "claimed_at", type: "timestamptz", nullable: true })
  claimedAt!: Date | null;

  @Column({ name: "redeemed_at", type: "timestamptz", nullable: true })
  redeemedAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}