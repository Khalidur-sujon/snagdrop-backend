import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";

import { MerchantRequest } from "./merchant-jwt.guard";


export type UserType = "merchant" | "customer";

export interface CurrentUserData {
  id: string;
  type: UserType;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): CurrentUserData => {
    const request = context.switchToHttp().getRequest<MerchantRequest>();
    const user = request.user;

    if (!user || !user.sub) {
      throw new UnauthorizedException("Authentication is required");
    }

    return {
      id: user.sub,
      type: user.type,
    };
  },
);