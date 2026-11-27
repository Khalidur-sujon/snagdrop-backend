import "dotenv/config";
import { DataSource } from "typeorm";

export default new DataSource({
  type: "postgres",
  host: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME ?? "snagdrop",
  password: process.env.DB_PASSWORD ?? "snagdrop_dev_password",
  database: process.env.DB_DATABASE ?? "snagdrop",
  entities: [__dirname + "/../**/*.entity{.ts,.js}"],
  synchronize: false,
  migrationsRun: false,
  migrations: [__dirname + "/migrations/*{.ts,.js}"],
});
