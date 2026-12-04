import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Merchant } from "../merchants/merchant.entity";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { MerchantJwtGuard } from "./merchant-jwt.guard";

@Module({
  imports: [
    TypeOrmModule.forFeature([Merchant]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
      const secret = config.getOrThrow<string>("JWT_SECRET").trim();

        if (secret.length < 32) {
          throw new Error("JWT_SECRET must be at least 32 characters long");
        }

        return {
          secret,
          // v1 only: matches one full work shift so the merchant stays logged in during work hours
          signOptions: { expiresIn: "12h" },
        };

      
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, MerchantJwtGuard],
  exports: [MerchantJwtGuard, JwtModule],
})
export class AuthModule {}
