
import { BadRequestException } from "@nestjs/common";

export function throwValidationError(field: string, message: string): never {
  throw new BadRequestException({
    message: "Validation failed",
    type: "VALIDATION_ERROR",
    details: [{ field, message }],
  });
}