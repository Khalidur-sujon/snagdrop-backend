import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ResponseMessage } from "../../common/interceptors/response-message.decorator";
import { CurrentUser, CurrentUserData } from "../auth/current-user.decorator";
import { MerchantJwtGuard } from "../auth/merchant-jwt.guard";
import { CreateCampaignDto } from "./dto/create-campaign.dto";
import { CampaignsService } from "./campaigns.service";

@Controller("campaigns")
@UseGuards(MerchantJwtGuard)
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Post()
  @ResponseMessage("Campaign created successfully")
  create(
    @CurrentUser() user:CurrentUserData,
    @Body() dto: CreateCampaignDto,
  ) {
    return this.campaignsService.create(user.id, dto);
  }
}
