import { Transform } from "class-transformer";
import {
  IsNotEmpty,
  IsString,
  Length,
  Matches,
} from "class-validator";

export class SearchVoucherDto {
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @IsNotEmpty({ message: "Voucher code is required" })
  @Length(4, 32)
  @Matches(/^[A-Z0-9-]+$/)
  code!: string;
}
