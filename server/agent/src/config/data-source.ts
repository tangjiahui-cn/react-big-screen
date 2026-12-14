import "reflect-metadata";
import { DataSource } from "typeorm";
import { buildTypeOrmOptions } from "./typeorm-options";

export default new DataSource(buildTypeOrmOptions());
