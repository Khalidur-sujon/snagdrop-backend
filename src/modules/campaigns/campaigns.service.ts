import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { randomBytes } from "crypto";
import { DataSource } from "typeorm";
import { CampaignsListQueryDto } from "./dto/campaigns-list-query.dto";
import { CreateCampaignDto } from "./dto/create-campaign.dto";
import { validateCampaignRules } from "./validators/campaign-rules.validator";
import { throwMappedPgError } from "../../common/helpers/db-error.helper";
import { Campaign } from "./entity/campaign.entity";
import { DiscountCode } from "./entity/discount-code.entity";

const CODE_BYTE_SIZE = 4;
const CODE_LENGTH = 7;
const INSERT_CHUNK_SIZE = 1000;

interface CampaignListItem {
	id: string;
	slug: string;
	title: string;
	discountType: Campaign["discountType"];
	discountValue: number;
	totalQuantity: number;
	claimedCount: number;
	remainingCount: number;
	status: Campaign["status"];
	startsAt: Date;
	expiresAt: Date;
	createdAt: Date;
}

export interface CampaignListResponse {
	data: CampaignListItem[];
	meta: {
		page: number;
		size: number;
		totalItems: number;
		totalPages: number;
	};
}

export interface CampaignDetailResponse {
	id: string;
	slug: string;
	title: string;
	description: string | null;
	discountType: Campaign["discountType"];
	discountValue: number;
	totalQuantity: number;
	claimedCount: number;
	remainingCount: number;
	status: Campaign["status"];
	startsAt: Date;
	expiresAt: Date;
	createdAt: Date;
}

export interface ActiveCampaignsSummary {
	totalActiveCampaigns: number;
	totalClaimed: number;
	totalRedeemed: number;
}

@Injectable()
export class CampaignsService {
	constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

	async getActiveCampaignsSummary(
		merchantId: string,
	): Promise<ActiveCampaignsSummary> {
		const raw = await this.dataSource
			.getRepository(Campaign)
			.createQueryBuilder("campaign")
			.select("COUNT(campaign.id)", "totalCampaigns")
			.addSelect(
				"COALESCE(SUM(campaign.claimedCount), 0)",
				"totalClaimed",
			)
			.addSelect(
				(subQuery) =>
					subQuery
						.select("COUNT(discountCode.id)")
						.from(DiscountCode, "discountCode")
						.innerJoin("discountCode.campaign", "activeCampaign")
						.where("activeCampaign.merchantId = :merchantId")
						.andWhere("activeCampaign.status = :status")
						.andWhere("activeCampaign.expiresAt > :now")
						.andWhere("discountCode.status = :codeStatus"),
				"totalRedeemed",
			)
			.where("campaign.merchantId = :merchantId", { merchantId })
			.andWhere("campaign.status = :status", { status: "active" })
			.andWhere("campaign.expiresAt > :now", { now: new Date() })
			.setParameter("codeStatus", "redeemed")
			.getRawOne<{
				totalCampaigns: string | number | null;
				totalClaimed: string | number | null;
				totalRedeemed: string | number | null;
			}>();

		console.log("raw active campgains-->", raw);

		return {
			totalActiveCampaigns: Number(raw?.totalCampaigns ?? 0),
			totalClaimed: Number(raw?.totalClaimed ?? 0),
			totalRedeemed: Number(raw?.totalRedeemed ?? 0),
		};
	}

	async findCampaignById(
		merchantId: string,
		campaignId: string,
	): Promise<CampaignDetailResponse> {
		let campaign: Campaign | null;

		try {
			campaign = await this.dataSource
				.getRepository(Campaign)
				.createQueryBuilder("campaign")
				.select([
					"campaign.id",
					"campaign.slug",
					"campaign.title",
					"campaign.description",
					"campaign.discountType",
					"campaign.discountValue",
					"campaign.totalQuantity",
					"campaign.claimedCount",
					"campaign.status",
					"campaign.startsAt",
					"campaign.expiresAt",
					"campaign.createdAt",
				])
				.where("campaign.id = :campaignId", { campaignId })
				.andWhere("campaign.merchantId = :merchantId", { merchantId })
				.getOne();
		} catch (error) {
			throwMappedPgError(
				error,
				{},
				{
					message:
						"Could not fetch campaign right now. Please try again.",
					type: "CAMPAIGN_FETCH_FAILED",
				},
			);
		}

		if (!campaign) {
			throw new NotFoundException("Campaign not found");
		}

		return {
			id: campaign.id,
			slug: campaign.slug,
			title: campaign.title,
			description: campaign.description,
			discountType: campaign.discountType,
			discountValue: campaign.discountValue,
			totalQuantity: campaign.totalQuantity,
			claimedCount: campaign.claimedCount,
			remainingCount: campaign.totalQuantity - campaign.claimedCount,
			status: campaign.status,
			startsAt: campaign.startsAt,
			expiresAt: campaign.expiresAt,
			createdAt: campaign.createdAt,
		};
	}

	async getPublicCampaignBySlug(slug: string) {
		const normalizedSlug = slug.trim().toLowerCase();

		const campaign = await this.dataSource
			.getRepository(Campaign)
			.createQueryBuilder("campaign")
			.innerJoin("campaign.merchant", "merchant")
			.select([
				"campaign.id",
				"campaign.title",
				"campaign.description",
				"campaign.discountType",
				"campaign.discountValue",
				"campaign.startsAt",
				"campaign.expiresAt",
				"campaign.totalQuantity",
				"campaign.claimedCount",
				"campaign.status",
				"merchant.businessName",
			])
			.where("campaign.slug = :slug", { slug: normalizedSlug })
			.getOne();

		if (!campaign) {
			throw new NotFoundException("Campaign not found.");
		}
		if (!campaign?.merchant) {
			throw new NotFoundException("Campaign not found.");
		}

		const remainingVouchers = Math.max(
			0,
			campaign.totalQuantity - campaign.claimedCount,
		);

		const now = Date.now();
		const isStarted =
			!campaign.startsAt || new Date(campaign.startsAt).getTime() <= now;
		const isExpired =
			!!campaign.expiresAt &&
			new Date(campaign.expiresAt).getTime() <= now;

		const canClaim =
			campaign.status === "active" &&
			isStarted &&
			!isExpired &&
			remainingVouchers > 0;

		return {
			campaignId: campaign.id,
			merchantBusinessName: campaign.merchant.businessName,
			title: campaign.title,
			description: campaign.description,
			discountType: campaign.discountType,
			discountValue: campaign.discountValue,
			expiresAt: campaign.expiresAt,
			remainingVouchers,
			status: campaign.status,
			canClaim,
		};
	}

	async findAllCampaigns(
		merchantId: string,
		query: CampaignsListQueryDto,
	): Promise<CampaignListResponse> {
		const page = Math.max(1, query.page ?? 1);
		const size = Math.max(1, query.size ?? 10);
		const skip = (page - 1) * size;
		const { status, title, discountType } = query;

		const campaignQuery = this.dataSource
			.getRepository(Campaign)
			.createQueryBuilder("campaign")
			.select([
				"campaign.id",
				"campaign.slug",
				"campaign.title",
				"campaign.discountType",
				"campaign.discountValue",
				"campaign.totalQuantity",
				"campaign.claimedCount",
				"campaign.status",
				"campaign.startsAt",
				"campaign.expiresAt",
				"campaign.createdAt",
			])
			.where("campaign.merchantId = :merchantId", { merchantId });

		if (status) {
			campaignQuery.andWhere("campaign.status = :status", { status });
		}

		if (title) {
			campaignQuery.andWhere("campaign.title ILIKE :titleQuery", {
				titleQuery: `%${title}%`,
			});
		}

		if (discountType) {
			campaignQuery.andWhere("campaign.discountType = :discountType", {
				discountType,
			});
		}

		let campaigns: Campaign[];
		let totalItems: number;

		try {
			[campaigns, totalItems] = await campaignQuery
				.orderBy("campaign.createdAt", "DESC")
				.addOrderBy("campaign.id", "DESC")
				.skip(skip)
				.take(size)
				.getManyAndCount();
		} catch (error) {
			throwMappedPgError(
				error,
				{},
				{
					message:
						"Could not fetch campaigns right now. Please try again.",
					type: "CAMPAIGNS_FETCH_FAILED",
				},
			);
		}

		const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / size);

		const response: CampaignListResponse = {
			data: campaigns.map((campaign) => ({
				id: campaign.id,
				slug: campaign.slug,
				title: campaign.title,
				discountType: campaign.discountType,
				discountValue: campaign.discountValue,
				totalQuantity: campaign.totalQuantity,
				claimedCount: campaign.claimedCount,
				remainingCount: campaign.totalQuantity - campaign.claimedCount,
				status: campaign.status,
				startsAt: campaign.startsAt,
				expiresAt: campaign.expiresAt,
				createdAt: campaign.createdAt,
			})),
			meta: { page, size, totalItems, totalPages },
		};

		return response;
	}

	async create(
		merchantId: string,
		dto: CreateCampaignDto,
	): Promise<Campaign> {
		const startsAt = new Date(dto.startsAt);
		const expiresAt = new Date(dto.expiresAt);
		const cleanTitle = dto.title.trim();

		validateCampaignRules(dto, startsAt, expiresAt, cleanTitle);

		try {
			const campaign = await this.dataSource.transaction(
				async (manager) => {
					const campaignRepo = manager.getRepository(Campaign);
					const discountCodeRepo =
						manager.getRepository(DiscountCode);

					const newCampaign = campaignRepo.create({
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

					const savedCampaign = await campaignRepo.save(newCampaign);

					const uniqueCodes = this.generateUniqueCodes(
						dto.totalQuantity,
					);
					const rows = Array.from(uniqueCodes, (code) =>
						discountCodeRepo.create({
							campaignId: savedCampaign.id,
							code,
							status: "available",
						}),
					);

					for (let i = 0; i < rows.length; i += INSERT_CHUNK_SIZE) {
						await discountCodeRepo.insert(
							rows.slice(i, i + INSERT_CHUNK_SIZE),
						);
					}

					return savedCampaign;
				},
			);
			return campaign;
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
