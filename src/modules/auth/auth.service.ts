import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import * as bcrypt from "bcrypt";
import { QueryFailedError, Repository } from "typeorm";
import { LoginMerchantDto } from "../merchants/dto/login-merchant.dto";
import { RegisterMerchantDto } from "../merchants/dto/register-merchant.dto";
import { Merchant } from "../merchants/merchant.entity";

const BCRYPT_SALT_ROUNDS = 10;
const BCRYPT_MAX_PASSWORD_BYTES = 72;

type MerchantProfile = Pick<
  Merchant,
  "id" | "name" | "businessName" | "email" | "createdAt" | "updatedAt"
>;


@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Merchant)
    private readonly merchants: Repository<Merchant>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterMerchantDto): Promise<MerchantProfile> {
    this.assertBcryptPasswordLength(dto.password);
    
    const merchant = this.merchants.create({
      name: dto.name,
      businessName: dto.businessName,
      email: dto.email,
      password: await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS),
    });

    try {
      const savedMerchant = await this.merchants.save(merchant);
      return this.toProfile(savedMerchant);
    } catch (error) {
      if (this.isUniqueEmailViolation(error)) {
        throw new ConflictException({
          type: "EMAIL_ALREADY_EXISTS",
          message: "Email already exists",
          details: null,
        });
      }
      throw error;
    }
  }

  async login(
    dto: LoginMerchantDto,
  ): Promise<{ accessToken: string; tokenType: "Bearer" }> {
    this.assertBcryptPasswordLength(dto.password);

    const merchant = await this.merchants
      .createQueryBuilder("merchant")
      .addSelect("merchant.password")
      .where("merchant.email = :email", { email: dto.email })
      .getOne();

    const isPasswordValid =
      merchant !== null &&
      (await bcrypt.compare(dto.password, merchant.password));

    if (!merchant || !isPasswordValid) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const accessToken = await this.jwtService.signAsync({
      sub: merchant.id,
      type: "merchant",
    });

    return { accessToken, tokenType: "Bearer" };
  }


  private isUniqueEmailViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverError = error.driverError as
      | { code?: unknown; constraint?: unknown }
      | undefined;

    return (
      driverError?.code === "23505" &&
      driverError?.constraint === "UQ_merchants_email"
    );
  }

  private toProfile(merchant: Merchant): MerchantProfile {
    return {
      id: merchant.id,
      name: merchant.name,
      businessName: merchant.businessName,
      email: merchant.email,
      createdAt: merchant.createdAt,
      updatedAt: merchant.updatedAt,
    };
  }

  private assertBcryptPasswordLength(password: string): void {
    if (Buffer.byteLength(password, "utf8") > BCRYPT_MAX_PASSWORD_BYTES) {
      throw new BadRequestException(
        "Password is too long. Please use a shorter password.",
      );
    }
  }
}
