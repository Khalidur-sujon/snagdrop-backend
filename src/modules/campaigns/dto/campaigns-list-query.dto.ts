import { Transform, Type } from "class-transformer";
import {
	IsIn,
	IsInt,
	IsOptional,
	IsString,
	Max,
	MaxLength,
	Min,
} from "class-validator";
import {
	CampaignDiscountType,
	CampaignStatus,
} from "../entity/campaign.entity";

export class CampaignsListQueryDto {
	@IsOptional()
	@IsIn(["active", "paused", "cancelled"])
	status?: CampaignStatus;

	@IsOptional()
	@Transform(({ value }) => normalizeSearchTitle(value))
	@IsString()
	@MaxLength(150)
	title?: string;

	@IsOptional()
	@IsIn(["percentage", "fixed"])
	discountType?: CampaignDiscountType;

	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page: number = 1;

	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	size: number = 10;
}

function normalizeSearchTitle(value: unknown): unknown {
	if (typeof value !== "string") {
		return value;
	}

	return value.trim().replace(/[\\%_]/g, "\\$&");
}
