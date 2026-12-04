import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";

export interface MerchantJwtPayload {
  sub: string;
  type: "merchant";
  iat?: number;
  exp?: number;
}

export interface MerchantRequest extends Request {
  user?: MerchantJwtPayload;
}

function isMerchantJwtPayload(payload: unknown): payload is MerchantJwtPayload {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("sub" in payload) ||
    !("type" in payload)
  ) {
    return false;
  }

  return (
    typeof payload.sub === "string" &&
    payload.sub.length > 0 &&
    payload.type === "merchant"
  );
}

@Injectable()
export class MerchantJwtGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<MerchantRequest>();
    const authorization = request.headers.authorization;
    const parts = authorization?.trim().split(/\s+/);

    if (
      !parts ||
      parts.length !== 2 ||
      parts[0].toLowerCase() !== "bearer" ||
      !parts[1]
    ) {
      throw new UnauthorizedException("Bearer token is required");
    }

    let payload: Record<string, unknown>;
    try {
      payload = await this.jwtService.verifyAsync<Record<string, unknown>>(
        parts[1],
      );
    } catch (error) {
      throw new UnauthorizedException("Invalid or expired bearer token", {
        cause: error,
      });
    }

    if (!isMerchantJwtPayload(payload)) {
      throw new UnauthorizedException("Invalid merchant token");
    }

    request.user = payload;
    return true;
  }
}
