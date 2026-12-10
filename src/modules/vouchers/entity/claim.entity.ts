import {
	CreateDateColumn,
	Entity,
	Index,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
	Unique,
	Column,
} from "typeorm";
import { Campaign } from "../../campaigns/entity/campaign.entity";
import { DiscountCode } from "../../campaigns/entity/discount-code.entity";
import { Customer } from "../../customers/customer.entity";

@Entity({ name: "claims" })
@Unique("UQ_claims_campaign_customer", ["campaignId", "customerId"])
@Unique("UQ_claims_code_id", ["codeId"])
@Index("IDX_claims_campaign_id", ["campaignId"])
@Index("IDX_claims_customer_id", ["customerId"])
export class Claim {
	@PrimaryGeneratedColumn("uuid")
	id!: string;

	@Column({ name: "campaign_id", type: "uuid" })
	campaignId!: string;

	@ManyToOne(() => Campaign, { onDelete: "CASCADE" })
	@JoinColumn({
		name: "campaign_id",
		foreignKeyConstraintName: "FK_claims_campaign_id",
	})
	campaign?: Campaign;

	@Column({ name: "code_id", type: "uuid" })
	codeId!: string;

	@ManyToOne(() => DiscountCode, { onDelete: "RESTRICT" })
	@JoinColumn({
		name: "code_id",
		foreignKeyConstraintName: "FK_claims_code_id",
	})
	code?: DiscountCode;

	@Column({ name: "customer_id", type: "uuid" })
	customerId!: string;

	@ManyToOne(() => Customer, { onDelete: "RESTRICT" })
	@JoinColumn({
		name: "customer_id",
		foreignKeyConstraintName: "FK_claims_customer_id",
	})
	customer?: Customer;

	@CreateDateColumn({ name: "claimed_at", type: "timestamptz" })
	claimedAt!: Date;

	@Column({ name: "redeemed_at", type: "timestamptz", nullable: true })
	redeemedAt!: Date | null;
}
