import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { Response } from "express";

interface ErrorEnvelope {
  code: number;
  message: string;
  error: {
    type: string;
    details: unknown;
  };
  meta: {
    timestamp: string;
  };
}

const ERROR_TYPES: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: "BAD_REQUEST",
  [HttpStatus.UNAUTHORIZED]: "UNAUTHORIZED",
  [HttpStatus.FORBIDDEN]: "FORBIDDEN",
  [HttpStatus.NOT_FOUND]: "NOT_FOUND",
  [HttpStatus.CONFLICT]: "CONFLICT",
  [HttpStatus.UNPROCESSABLE_ENTITY]: "UNPROCESSABLE_ENTITY",
  [HttpStatus.TOO_MANY_REQUESTS]: "TOO_MANY_REQUESTS",
};

@Catch()
export class HttpExceptionEnvelopeFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : undefined;

    const message =
      status >= HttpStatus.INTERNAL_SERVER_ERROR
        ? "Internal server error"
        : this.getMessage(exceptionResponse);
    const details =
      status >= HttpStatus.INTERNAL_SERVER_ERROR
        ? null
        : this.getDetails(exceptionResponse);

    const body: ErrorEnvelope = {
      code: status,
      message,
      error: {
        type: this.getErrorType(status, exceptionResponse),
        details,
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    };

    response.status(status).json(body);
  }

  private getMessage(exceptionResponse: unknown): string {
    if (typeof exceptionResponse === "string") {
      return exceptionResponse;
    }

    if (
      typeof exceptionResponse === "object" &&
      exceptionResponse !== null &&
      "message" in exceptionResponse
    ) {
      const { message } = exceptionResponse;
      if (typeof message === "string") {
        return message;
      }
      if (Array.isArray(message)) {
        return "Validation failed";
      }
    }

    return "Request failed";
  }

  private getDetails(exceptionResponse: unknown): unknown {
    if (typeof exceptionResponse !== "object" || exceptionResponse === null) {
      return null;
    }

    if ("details" in exceptionResponse) {
      return exceptionResponse.details;
    }

    return null;
  }

  private getErrorType(status: number, exceptionResponse: unknown): string {
    if (
      typeof exceptionResponse === "object" &&
      exceptionResponse !== null &&
      "type" in exceptionResponse &&
      typeof exceptionResponse.type === "string"
    ) {
      return exceptionResponse.type;
    }

    return (
      ERROR_TYPES[status] ??
      (status >= HttpStatus.INTERNAL_SERVER_ERROR
        ? "INTERNAL_SERVER_ERROR"
        : "HTTP_ERROR")
    );
  }
}
