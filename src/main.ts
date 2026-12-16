import { BadRequestException, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { ValidationError } from "class-validator";
import { AppModule } from "./app.module";

interface ValidationDetail {
	field: string;
	message: string;
}

function formatValidationErrors(
	errors: ValidationError[],
	parent = "",
): ValidationDetail[] {
	return errors.flatMap((error) => {
		const field = parent ? `${parent}.${error.property}` : error.property;
		const constraints = Object.values(error.constraints ?? {}).map(
			(message) => ({ field, message }),
		);
		return [
			...constraints,
			...formatValidationErrors(error.children ?? [], field),
		];
	});
}

async function bootstrap(): Promise<void> {
	const app = await NestFactory.create(AppModule);

	app.enableCors({
		origin: ["http://localhost:3000"],
		methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
		credentials: true,
	});

	app.setGlobalPrefix("api");

	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true,
			forbidNonWhitelisted: true,
			transform: true,
			exceptionFactory: (errors) =>
				new BadRequestException({
					type: "VALIDATION_ERROR",
					message: "Validation failed",
					details: formatValidationErrors(errors),
				}),
		}),
	);

	const config = app.get(ConfigService);
	const port = Number(config.get<string>("PORT") ?? 3000);
	await app.listen(port);
}

void bootstrap();
