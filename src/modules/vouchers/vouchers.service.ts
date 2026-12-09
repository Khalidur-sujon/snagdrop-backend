import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
	DiscountCode,
	DiscountCodeStatus,
} from "../campaigns/entity/discount-code.entity";
import { CampaignStatus } from "../campaigns/entity/campaign.entity";

@Injectable()
export class VouchersService {
	constructor(
		@InjectRepository(DiscountCode)
		private readonly discountCodeRepository: Repository<DiscountCode>,
	) {}

	async searchCode(merchantId: string, code: string) {
		const normalizedCode = code.trim().toUpperCase();

		const discountCode = await this.discountCodeRepository
			.createQueryBuilder("discountCode")
			.innerJoin("discountCode.campaign", "campaign")
			.select([
				"discountCode.code",
				"discountCode.status",
				"discountCode.redeemedAt",
				"campaign.id",
				"campaign.title",
				"campaign.expiresAt",
				"campaign.status",
			])
			.where("discountCode.code = :code", { code: normalizedCode })
			.andWhere("campaign.merchantId = :merchantId", { merchantId })
			.getOne();

		if (!discountCode?.campaign) {
			throw new NotFoundException("Voucher code not found");
		}

		const expiresAt = discountCode.campaign.expiresAt;
		const isCampaignExpired = expiresAt
			? new Date(expiresAt).getTime() <= Date.now()
			: false;

		const { status: resolvedStatus, canRedeem: resolvedCanRedeem } =
			this.resolveVoucherStatus({
				codeStatus: discountCode.status,
				redeemedAt: discountCode.redeemedAt,
				campaignStatus: discountCode.campaign.status,
				isCampaignExpired,
			});

		return {
			code: discountCode.code,
			campaignTitle: discountCode.campaign.title,
			status: resolvedStatus,
			canRedeem: resolvedCanRedeem,
		};
	}

	private resolveVoucherStatus(params: {
		codeStatus: DiscountCodeStatus;
		redeemedAt: Date | null;
		campaignStatus: CampaignStatus;
		isCampaignExpired: boolean;
	}): { status: string; canRedeem: boolean } {
		const { codeStatus, redeemedAt, campaignStatus, isCampaignExpired } =
			params;

		// Gate 1: Code already used?
		if (codeStatus === "redeemed") {
			const redeemedOn = redeemedAt
				? ` on ${this.formatRedemptionDate(new Date(redeemedAt))}`
				: "";
			return {
				status: `REDEEMED (Already redeemed${redeemedOn})`,
				canRedeem: false,
			};
		}

		// Gate 2: Campaign valid? (cancelled -> paused -> expired)
		if (campaignStatus === "cancelled") {
			return {
				status: "CANCELLED (Campaign has been cancelled)",
				canRedeem: false,
			};
		}

		if (campaignStatus === "paused") {
			return {
				status: "PAUSED (Campaign is temporarily paused)",
				canRedeem: false,
			};
		}

		if (isCampaignExpired) {
			return {
				status: "EXPIRED (Campaign has expired)",
				canRedeem: false,
			};
		}

		// Gate 3: Customer claimed the code?
		if (codeStatus === "available") {
			return {
				status: "UNCLAIMED (Not yet claimed by a customer)",
				canRedeem: false,
			};
		}

		// Gate 4: Explicitly valid & claimed
		if (codeStatus === "claimed") {
			return {
				status: "REDEEMABLE (Ready to redeem)",
				canRedeem: true,
			};
		}

		// Defensive fallback for unexpected or unsupported code statuses
		return {
			status: "INVALID (Unsupported voucher status)",
			canRedeem: false,
		};
	}

	private formatRedemptionDate(date: Date): string {
		const day = date.getUTCDate();
		const ordinal =
			day % 100 >= 11 && day % 100 <= 13
				? "th"
				: day % 10 === 1
					? "st"
					: day % 10 === 2
						? "nd"
						: day % 10 === 3
							? "rd"
							: "th";
		const month = date
			.toLocaleString("en", { month: "short", timeZone: "UTC" })
			.toLowerCase();

		return `${day}${ordinal} ${month}`;
	}
}
