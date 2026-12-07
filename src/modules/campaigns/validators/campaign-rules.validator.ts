import { throwValidationError } from "../../../common/helpers/validation-error.helper";
import { CreateCampaignDto } from "../dto/create-campaign.dto";

 export function validateCampaignRules(
    dto: CreateCampaignDto,
    startsAt: Date,
    expiresAt: Date,
    cleanTitle: string,
  ): void {
    if (Number.isNaN(startsAt.getTime())) {
      throwValidationError("startsAt", "Invalid date value");
    }

    if (Number.isNaN(expiresAt.getTime())) {
      throwValidationError("expiresAt", "Invalid date value");
    }

    if (expiresAt <= startsAt) {
      throwValidationError(
        "expiresAt",
        "expiresAt must be later than startsAt",
      );
    }

    if (dto.discountValue <= 0) {
      throwValidationError(
        "discountValue",
        "Discount value must be greater than 0",
      );
    }

    if (dto.discountType === "percentage" && dto.discountValue > 100) {
      throwValidationError(
        "discountValue",
        "Percentage discount cannot exceed 100",
      );
    }

    if (dto.totalQuantity < 1) {
      throwValidationError(
        "totalQuantity",
        "Total quantity must be at least 1",
      );
    }

    if (!/[a-zA-Z]/.test(cleanTitle)) {
      throwValidationError(
        "title",
        "Title must contain at least one letter",
      );
    }
  }
