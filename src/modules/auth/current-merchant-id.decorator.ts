import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";
import { MerchantRequest } from "./merchant-jwt.guard";

export const CurrentMerchantId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<MerchantRequest>();
    if (!request.user) {
      throw new UnauthorizedException("Merchant authentication is required");
    }

    return request.user.sub;
  },
);
