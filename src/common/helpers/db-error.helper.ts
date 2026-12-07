import {
	BadRequestException,
	ConflictException,
	HttpStatus,
	InternalServerErrorException,
} from "@nestjs/common";
import { QueryFailedError } from "typeorm";

type PgErrorCode = "23505" | "23503";

export type PgErrorMapping = {
	message: string;
	type: string;
};

export function throwMappedPgError(
	error: unknown,
	map: Partial<Record<PgErrorCode, PgErrorMapping>>,
	fallback?: PgErrorMapping,
): never {
	if (error instanceof QueryFailedError) {
		const code = (error as QueryFailedError & { code?: string }).code as
			PgErrorCode | undefined;
		const rule = code ? map[code] : undefined;

		if (code === "23505" && rule) {
			throw new ConflictException({
				code: HttpStatus.CONFLICT,
				message: rule.message,
				error: { type: rule.type, details: null },
			});
		}

		if (code === "23503" && rule) {
			throw new BadRequestException({
				code: HttpStatus.BAD_REQUEST,
				message: rule.message,
				error: { type: rule.type, details: null },
			});
		}

		if (fallback) {
			throw new InternalServerErrorException({
				message: fallback.message,
				type: fallback.type,
				details: null,
			});
		}
	}

	throw error;
}
