import { Transform, Type } from "class-transformer";
import {
  IsDate,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";
import { CampaignDiscountType } from "../entity/campaign.entity";


export class CreateCampaignDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @Transform(({ value }) => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
  }
  return value;
})
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @IsIn(["percentage", "fixed"])
  discountType!: CampaignDiscountType;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  discountValue!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  totalQuantity!: number;

  @IsNotEmpty()
  @Type(() => Date)
  @IsDate()
  startsAt!: Date;

  @IsNotEmpty()
  @Type(() => Date)
  @IsDate()
  expiresAt!: Date;
}