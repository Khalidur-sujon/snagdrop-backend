import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { LoginMerchantDto } from "../merchants/dto/login-merchant.dto";
import { RegisterMerchantDto } from "../merchants/dto/register-merchant.dto";
import { ResponseMessage } from "../../common/interceptors/response-message.decorator";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
	constructor(private readonly authService: AuthService) {}

	@Post("register")
	@ResponseMessage("Merchant registered successfully")
	register(@Body() dto: RegisterMerchantDto) {
		return this.authService.register(dto);
	}

	@Post("login")
	@HttpCode(HttpStatus.OK)
	@ResponseMessage("Merchant logged in successfully")
	login(@Body() dto: LoginMerchantDto) {
		return this.authService.login(dto);
	}

	@Post("logout")
	@HttpCode(HttpStatus.OK)
	@ResponseMessage("Merchant logged out successfully")
	logout() {
		return this.authService.logout();
	}
}
