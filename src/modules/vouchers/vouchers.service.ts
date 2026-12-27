import {
	BadRequestException,
	ConflictException,
	HttpException,
	Injectable,
	InternalServerErrorException,
	NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { Campaign } from "../campaigns/entity/campaign.entity";
import {
	DiscountCode,
	DiscountCodeStatus,
} from "../campaigns/entity/discount-code.entity";
import { CampaignStatus } from "../campaigns/entity/campaign.entity";
import { Customer } from "../customers/customer.entity";
import { ClaimVoucherDto } from "./dto/claim-voucher.dto";
import { RedeemVoucherDto } from "./dto/redeem-voucher.dto";
import { Claim } from "./entity/claim.entity";

@Injectable()
export class VouchersService {
	constructor(
		private readonly dataSource: DataSource,
		@InjectRepository(DiscountCode)
		private readonly discountCodeRepository: Repository<DiscountCode>,
	) {}

	async redeem(merchantId: string, dto: RedeemVoucherDto) {
		try {
			return this.dataSource.transaction(async (manager) => {
				const discountCodeRepository =
					manager.getRepository(DiscountCode);

				const discountCode = await discountCodeRepository.findOne({
					where: { code: dto.code },
					lock: { mode: "pessimistic_write" },
				});

				if (!discountCode) {
					throw new NotFoundException("Invalid voucher code.");
				}

				const campaign = await manager.getRepository(Campaign).findOne({
					where: { id: discountCode.campaignId },
				});

				if (!campaign || campaign.merchantId !== merchantId) {
					throw new NotFoundException("Invalid voucher code.");
				}

				if (discountCode.status === "redeemed") {
					throw new ConflictException(
						"This voucher has already been redeemed.",
					);
				}

				if (discountCode.status === "available") {
					throw new BadRequestException(
						"This voucher has not been claimed yet.",
					);
				}

				const now = new Date();
				if (
					campaign.status !== "active" ||
					campaign.expiresAt.getTime() <= now.getTime() ||
					campaign.startsAt.getTime() > now.getTime()
				) {
					throw new ConflictException(
						"This campaign is inactive or has expired.",
					);
				}

				const claimRepository = manager.getRepository(Claim);
				const claim = await claimRepository.findOne({
					where: { codeId: discountCode.id },
				});

				if (!claim) {
					throw new ConflictException(
						"Claim record for this voucher was not found.",
					);
				}

				claim.redeemedAt = now;
				discountCode.status = "redeemed";

				await claimRepository.save(claim);
				await discountCodeRepository.save(discountCode);

				return {
					code: discountCode.code,
					status: discountCode.status,
					redeemedAt: claim.redeemedAt,
				};
			});
		} catch (error) {
			if (error instanceof HttpException) {
				throw error;
			}

			throw new InternalServerErrorException(
				"Unable to redeem voucher right now. Please try again.",
			);
		}
	}

	async claim(dto: ClaimVoucherDto) {
		const normalizedEmail = dto.email.trim().toLowerCase();

		return this.dataSource.transaction(async (manager) => {
			const campaignRepo = manager.getRepository(Campaign);
			const campaign = await campaignRepo.findOne({
				where: { id: dto.campaignId },
				lock: { mode: "pessimistic_write" },
			});

			if (!campaign) {
				throw new NotFoundException("Campaign not found.");
			}

			const now = Date.now();

			const campaignStartsAt =
				campaign.startsAt != null
					? new Date(campaign.startsAt).getTime()
					: null;

			const campaignExpiresAt =
				campaign.expiresAt != null
					? new Date(campaign.expiresAt).getTime()
					: null;

			if (
				campaign.status !== "active" ||
				(campaignStartsAt !== null &&
					(Number.isNaN(campaignStartsAt) ||
						campaignStartsAt > now)) ||
				(campaignExpiresAt !== null &&
					(Number.isNaN(campaignExpiresAt) ||
						campaignExpiresAt <= now))
			) {
				throw new ConflictException(
					"Campaign is not active or has expired.",
				);
			}

			if (campaign.claimedCount >= campaign.totalQuantity) {
				throw new ConflictException("All vouchers have been claimed.");
			}

			const customerRepo = manager.getRepository(Customer);

			let customer = await customerRepo.findOne({
				where: { phone: dto.phone },
			});

			if (!customer) {
				customer = await customerRepo.save(
					customerRepo.create({
						phone: dto.phone,
						name: dto.name,
						email: normalizedEmail,
					}),
				);
			}

			const claimRepo = manager.getRepository(Claim);
			const existingClaim = await claimRepo.findOne({
				where: {
					campaignId: campaign.id,
					customerId: customer.id,
				},
			});

			if (existingClaim) {
				throw new ConflictException(
					"You have already claimed a voucher for this campaign.",
				);
			}

			const discountCodeRepo = manager.getRepository(DiscountCode);
			const discountCode = await discountCodeRepo
				.createQueryBuilder("dc")
				.setLock("pessimistic_write")
				.setOnLocked("skip_locked")
				.where("dc.campaignId = :campaignId", {
					campaignId: campaign.id,
				})
				.andWhere("dc.status = :status", { status: "available" })
				.getOne();

			if (!discountCode) {
				throw new ConflictException("No available voucher codes left.");
			}

			await claimRepo.save({
				campaignId: campaign.id,
				codeId: discountCode.id,
				customerId: customer.id,
			});

			discountCode.status = "claimed";
			await discountCodeRepo.save(discountCode);

			campaign.claimedCount += 1;
			await campaignRepo.save(campaign);

			return {
				code: discountCode.code,
				campaignTitle: campaign.title,
				expiresAt: campaign.expiresAt,
			};
		});
	}
	async searchCode(merchantId: string, code: string) {
		const normalizedCode = code.trim().toUpperCase();

		const discountCode = await this.discountCodeRepository
			.createQueryBuilder("discountCode")
			.innerJoin("discountCode.campaign", "campaign")
			.select([
				"discountCode.code",
				"discountCode.id",
				"discountCode.status",
				"campaign.id",
				"campaign.title",
				"campaign.discountType",
				"campaign.discountValue",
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

		let redeemedAt: Date | null = null;

		if (discountCode.status === "redeemed") {
			const claim = await this.dataSource.getRepository(Claim).findOne({
				where: { codeId: discountCode.id },
				select: ["redeemedAt"],
			});
			redeemedAt = claim?.redeemedAt ?? null;
		}

		const { status: resolvedStatus, canRedeem: resolvedCanRedeem } =
			this.resolveVoucherStatus({
				codeStatus: discountCode.status,
				redeemedAt: redeemedAt,
				campaignStatus: discountCode.campaign.status,
				isCampaignExpired,
			});

		return {
			code: discountCode.code,
			campaignTitle: discountCode.campaign.title,
			discountType: discountCode.campaign.discountType,
			discountValue: discountCode.campaign.discountValue,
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
