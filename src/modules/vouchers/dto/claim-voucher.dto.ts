import { Transform } from "class-transformer";
import {
	IsEmail,
	IsNotEmpty,
	IsString,
	IsUUID,
	Length,
	MaxLength,
} from "class-validator";

export class ClaimVoucherDto {
	@Transform(({ value }) =>
		typeof value === "string" ? value.trim() : value,
	)
	@IsUUID("all", { message: "Invalid campaign." })
	campaignId!: string;

	@Transform(({ value }) =>
		typeof value === "string" ? value.trim() : value,
	)
	@IsString()
	@IsNotEmpty()
	@MaxLength(70, { message: "Enter a valid name." })
	name!: string;

	@Transform(({ value }) =>
		typeof value === "string" ? value.trim() : value,
	)
	@IsString()
	@Length(4, 20, { message: "Enter a valid phone number." })
	phone!: string;

	@Transform(({ value }) =>
		typeof value === "string" ? value.trim().toLowerCase() : value,
	)
	@IsEmail()
	@IsNotEmpty()
	@MaxLength(255, { message: "Enter a valid email address." })
	email!: string;
}
