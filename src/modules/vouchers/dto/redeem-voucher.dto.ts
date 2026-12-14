import { Transform } from "class-transformer";
import { IsNotEmpty, IsString } from "class-validator";

const CODE_REQUIRED_MSG = "Enter a voucher code.";

export class RedeemVoucherDto {
	@Transform(({ value }) =>
		typeof value === "string" ? value.trim().toUpperCase() : value,
	)
	@IsString({ message: CODE_REQUIRED_MSG })
	@IsNotEmpty({ message: CODE_REQUIRED_MSG })
	code!: string;
}
