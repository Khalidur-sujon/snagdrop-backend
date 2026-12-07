import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { randomBytes } from "crypto";
import { DataSource } from "typeorm";
import { CreateCampaignDto } from "./dto/create-campaign.dto";
import { validateCampaignRules } from "./validators/campaign-rules.validator";
import { throwMappedPgError } from "../../common/helpers/db-error.helper";
import { Campaign } from "./entity/campaign.entity";
import { DiscountCode } from "./entity/discount-code.entity";

const CODE_BYTE_SIZE = 4;
const CODE_LENGTH = 7;
const INSERT_CHUNK_SIZE = 1000;

@Injectable()
export class CampaignsService {
	constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

	async create(
		merchantId: string,
		dto: CreateCampaignDto,
	): Promise<Campaign> {
		const startsAt = new Date(dto.startsAt);
		const expiresAt = new Date(dto.expiresAt);
		const cleanTitle = dto.title.trim();

		validateCampaignRules(dto, startsAt, expiresAt, cleanTitle);

		try {
			return await this.dataSource.transaction(async (manager) => {
				const campaignRepo = manager.getRepository(Campaign);
				const discountCodeRepo = manager.getRepository(DiscountCode);

				const campaign = campaignRepo.create({
					merchantId,
					title: cleanTitle,
					description: dto.description?.trim() || null,
					discountType: dto.discountType,
					discountValue: dto.discountValue,
					slug: this.generateSlug(cleanTitle),
					totalQuantity: dto.totalQuantity,
					startsAt,
					expiresAt,
				});

				const savedCampaign = await campaignRepo.save(campaign);

				const uniqueCodes = this.generateUniqueCodes(dto.totalQuantity);
				const rows = Array.from(uniqueCodes, (code) =>
					discountCodeRepo.create({
						campaignId: savedCampaign.id,
						code,
						status: "available",
						claimedAt: null,
						redeemedAt: null,
					}),
				);

				for (let i = 0; i < rows.length; i += INSERT_CHUNK_SIZE) {
					await discountCodeRepo.insert(
						rows.slice(i, i + INSERT_CHUNK_SIZE),
					);
				}

				return savedCampaign;
			});
		} catch (error) {
			this.handleCreateError(error);
		}
	}
	private handleCreateError(error: unknown): never {
		throwMappedPgError(
			error,
			{
				// Catches unique constraint violations (e.g., campaign slug or discount code)
				"23505": {
					message: "Duplicate key violation. ",
					type: "DUPLICATE_KEY_VIOLATION",
				},
				"23503": {
					message: "Invalid merchant account",
					type: "INVALID_MERCHANT",
				},
			},
			{
				message:
					"Could not create campaign right now. Please try again.",
				type: "CAMPAIGN_CREATE_FAILED",
			},
		);
	}

	private generateSlug(title: string): string {
		const base = title
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-+|-+$/g, "")
			.slice(0, 120);

		const suffix = randomBytes(4).toString("hex");
		return `${base || "campaign"}-${suffix}`;
	}
	private generateUniqueCodes(quantity: number): Set<string> {
		const uniqueCodes = new Set<string>();
		let buffer = randomBytes(CODE_BYTE_SIZE * quantity);
		let offset = 0;

		while (uniqueCodes.size < quantity) {
			if (offset + CODE_BYTE_SIZE > buffer.length) {
				const remaining = quantity - uniqueCodes.size;
				buffer = randomBytes(
					CODE_BYTE_SIZE * Math.max(remaining * 2, 64),
				);
				offset = 0;
			}

			const code = buffer
				.subarray(offset, offset + CODE_BYTE_SIZE)
				.toString("hex")
				.toUpperCase()
				.slice(0, CODE_LENGTH);

			offset += CODE_BYTE_SIZE;
			uniqueCodes.add(code);
		}

		return uniqueCodes;
	}
}
