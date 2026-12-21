import { DataSourceOptions } from "typeorm";
import { env } from "./env";

/**
 * 供 Nest 应用与 TypeORM CLI 共用的数据源配置
 */
export function buildTypeOrmOptions(): DataSourceOptions {
  return {
    type: "mysql",
    host: env.DB_HOST,
    port: env.DB_PORT,
    username: env.DB_USERNAME,
    password: env.DB_PASSWORD,
    database: env.DB_DATABASE,
    charset: "utf8mb4",
    timezone: "Z",
    synchronize: false,
    migrationsRun: false,
    entities: [__dirname + "/../entities/*.entity{.ts,.js}"],
    migrations: [__dirname + "/../migrations/*{.ts,.js}"],
  };
}
