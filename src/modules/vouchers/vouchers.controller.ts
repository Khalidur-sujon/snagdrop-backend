import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { CurrentUser, CurrentUserData } from "../auth/current-user.decorator";
import { MerchantJwtGuard } from "../auth/merchant-jwt.guard";
import { SearchVoucherDto } from "./dto/search-voucher.dto";
import { VouchersService } from "./vouchers.service";

@Controller("vouchers")
@UseGuards(MerchantJwtGuard)
export class VouchersController {
	constructor(private readonly vouchersService: VouchersService) {}

	@Get("search")
	search(
		@CurrentUser() user: CurrentUserData,
		@Query() dto: SearchVoucherDto,
	) {
		return this.vouchersService.searchCode(user.id, dto.code);
	}
}
