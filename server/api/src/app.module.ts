import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { buildTypeOrmOptions } from "./config/typeorm-options";
import { SseModule } from "./sse/sse.module";
import { TaskModule } from "./task/task.module";
import { TestController } from "./test.controller";

@Module({
  imports: [TypeOrmModule.forRoot(buildTypeOrmOptions()), SseModule, TaskModule],
  controllers: [TestController],
})
export class AppModule {}
