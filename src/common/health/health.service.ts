import { ServiceUnavailableException, Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";

@Injectable()
export class HealthService {
  constructor(private readonly dataSource: DataSource) {}

  async check(): Promise<{ status: "ok"; database: "connected" }> {
    try {
      await this.dataSource.query("SELECT 1");
    } catch (error) {
      throw new ServiceUnavailableException("Database connection unavailable", {
        cause: error,
      });
    }

    return { status: "ok", database: "connected" };
  }
}
