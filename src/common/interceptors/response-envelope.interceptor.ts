import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Response } from "express";
import { map, Observable } from "rxjs";
import { RESPONSE_MESSAGE } from "./response-message.decorator";

interface PaginatedResult<T> {
  data: T;
  meta: Record<string, unknown>;
}

interface SuccessEnvelope<T> {
  code: number;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

function isPaginatedResult<T>(value: T | PaginatedResult<T>): value is PaginatedResult<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "data" in value &&
    "meta" in value &&
    typeof value.meta === "object" &&
    value.meta !== null
  );
}

@Injectable()
export class ResponseEnvelopeInterceptor<T>
  implements NestInterceptor<T | PaginatedResult<T>, SuccessEnvelope<T>>
{
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T | PaginatedResult<T>>,
  ): Observable<SuccessEnvelope<T>> {
    const response = context.switchToHttp().getResponse<Response>();
    const message =
      this.reflector.getAllAndOverride<string>(RESPONSE_MESSAGE, [
        context.getHandler(),
        context.getClass(),
      ]) ?? "Request successful";

    return next.handle().pipe(
      map((result) => {
        if (isPaginatedResult(result)) {
          return {
            code: response.statusCode,
            message,
            data: result.data,
            meta: result.meta,
          };
        }

        return {
          code: response.statusCode,
          message,
          data: result,
        };
      }),
    );
  }
}
