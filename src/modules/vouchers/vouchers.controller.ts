import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUser, CurrentUserData } from "../auth/current-user.decorator";
import { MerchantJwtGuard } from "../auth/merchant-jwt.guard";
import { ClaimVoucherDto } from "./dto/claim-voucher.dto";
import { RedeemVoucherDto } from "./dto/redeem-voucher.dto";
import { SearchVoucherDto } from "./dto/search-voucher.dto";
import { VouchersService } from "./vouchers.service";
import { ResponseMessage } from "../../common/interceptors/response-message.decorator";

@Controller("vouchers")
export class VouchersController {
	constructor(private readonly vouchersService: VouchersService) {}

	@Get("search")
	@UseGuards(MerchantJwtGuard)
	search(
		@CurrentUser() user: CurrentUserData,
		@Query() dto: SearchVoucherDto,
	) {
		return this.vouchersService.searchCode(user.id, dto.code);
	}

	@Post("claim")
	@ResponseMessage("Voucher claimed successfully")
	claim(@Body() dto: ClaimVoucherDto) {
		return this.vouchersService.claim(dto);
	}

	@Post("redeem")
	@UseGuards(MerchantJwtGuard)
	@ResponseMessage("Voucher redeemed successfully")
	redeem(
		@CurrentUser() user: CurrentUserData,
		@Body() dto: RedeemVoucherDto,
	) {
		return this.vouchersService.redeem(user.id, dto);
	}
}
