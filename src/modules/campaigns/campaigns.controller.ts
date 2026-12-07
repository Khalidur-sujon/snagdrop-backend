import {
	Body,
	Controller,
	Get,
	Param,
	Post,
	Query,
	UseGuards,
} from "@nestjs/common";
import { ResponseMessage } from "../../common/interceptors/response-message.decorator";
import { CurrentUser, CurrentUserData } from "../auth/current-user.decorator";
import { MerchantJwtGuard } from "../auth/merchant-jwt.guard";
import { CampaignsService } from "./campaigns.service";
import { CampaignsListQueryDto } from "./dto/campaigns-list-query.dto";
import { CreateCampaignDto } from "./dto/create-campaign.dto";

@Controller()
@UseGuards(MerchantJwtGuard)
export class CampaignsController {
	constructor(private readonly campaignsService: CampaignsService) {}

	@Get("campaigns")
	@ResponseMessage("Campaigns fetched successfully")
	findAll(
		@CurrentUser() user: CurrentUserData,
		@Query() query: CampaignsListQueryDto,
	) {
		return this.campaignsService.findAllCampaigns(user.id, query);
	}

	@Get("campaigns/:id")
	@ResponseMessage("Campaign fetched successfully")
	findOne(@CurrentUser() user: CurrentUserData, @Param("id") id: string) {
		return this.campaignsService.findCampaignById(user.id, id);
	}

	@Post("campaigns")
	@ResponseMessage("Campaign created successfully")
	create(
		@CurrentUser() user: CurrentUserData,
		@Body() dto: CreateCampaignDto,
	) {
		return this.campaignsService.create(user.id, dto);
	}
}
