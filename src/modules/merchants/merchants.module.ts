import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Merchant } from "./merchant.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Merchant])],
})
export class MerchantsModule {}
