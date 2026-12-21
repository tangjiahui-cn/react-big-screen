import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NextFunction, Request, Response } from "express";
import { AppModule } from "./app.module";
import { env } from "./config/env";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger("API");
  app.use((req: Request, res: Response, next: NextFunction) => {
    const startedAt = Date.now();
    logger.log(`--> ${req.method} ${req.originalUrl}`);

    let completed = false;
    const logResponse = () => {
      if (completed) return;
      completed = true;
      logger.log(
        `<-- ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - startedAt}ms`,
      );
    };
    res.on("finish", logResponse);
    res.on("close", logResponse);
    next();
  });
  await app.listen(env.PORT);
  Logger.log(`Listening on http://127.0.0.1:${env.PORT}`, "Bootstrap");
}

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
