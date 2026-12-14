import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { env } from "./config/env";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(env.PORT);
  Logger.log(`Listening on http://127.0.0.1:${env.PORT}`, "Bootstrap");
}

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
