import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "../auth/auth.module";
import { Campaign } from "../campaigns/entity/campaign.entity";
import { DiscountCode } from "../campaigns/entity/discount-code.entity";
import { Customer } from "../customers/customer.entity";
import { Claim } from "./entity/claim.entity";
import { VouchersController } from "./vouchers.controller";
import { VouchersService } from "./vouchers.service";

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([Campaign, DiscountCode, Customer, Claim]),
  ],
  controllers: [VouchersController],
  providers: [VouchersService],
})
export class VouchersModule {}
