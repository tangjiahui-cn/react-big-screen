import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { buildTypeOrmOptions } from "./config/typeorm-options";
import { TestController } from "./test.controller";

@Module({
  imports: [TypeOrmModule.forRoot(buildTypeOrmOptions())],
  controllers: [TestController],
})
export class AppModule {}
