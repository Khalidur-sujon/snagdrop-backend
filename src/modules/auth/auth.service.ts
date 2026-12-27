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
import { throwMappedPgError } from "../../common/helpers/db-error.helper";

const BCRYPT_SALT_ROUNDS = 10;
const BCRYPT_MAX_PASSWORD_BYTES = 72;

type MerchantProfile = Pick<Merchant, "id" | "name" | "businessName" | "email">;

export type AuthTokenResponse = {
	accessToken: string;
	tokenType: "Bearer";
};

export type RegisterResponse = AuthTokenResponse & {
	merchant: MerchantProfile;
};

@Injectable()
export class AuthService {
	constructor(
		@InjectRepository(Merchant)
		private readonly merchants: Repository<Merchant>,
		private readonly jwtService: JwtService,
	) {}

	async register(dto: RegisterMerchantDto): Promise<RegisterResponse> {
		this.assertBcryptPasswordLength(dto.password);

		const merchant = this.merchants.create({
			name: dto.name,
			businessName: dto.businessName,
			email: dto.email,
			password: await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS),
		});

		try {
			const savedMerchant = await this.merchants.save(merchant);
			const tokens = await this.generateTokens(savedMerchant.id);

			return {
				...tokens,
				merchant: this.toProfile(savedMerchant),
			};
		} catch (error) {
			throwMappedPgError(error, {
				"23505": {
					type: "EMAIL_ALREADY_EXISTS",
					message: "Email already exists",
				},
			});
		}
	}

	async login(dto: LoginMerchantDto): Promise<AuthTokenResponse> {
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

		return this.generateTokens(merchant.id);
	}

	logout(): { loggedOut: true } {
		return { loggedOut: true };
	}

	private async generateTokens(
		merchantId: string,
	): Promise<AuthTokenResponse> {
		const accessToken = await this.jwtService.signAsync({
			sub: merchantId,
			type: "merchant",
		});

		return { accessToken, tokenType: "Bearer" };
	}

	private toProfile(merchant: Merchant): MerchantProfile {
		return {
			id: merchant.id,
			name: merchant.name,
			businessName: merchant.businessName,
			email: merchant.email,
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
