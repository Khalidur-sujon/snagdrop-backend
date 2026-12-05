import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Campaign } from "./entity/campaign.entity";
import { DiscountCode } from "./entity/discount-code.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Campaign, DiscountCode])],
})
export class CampaignsModule {}
