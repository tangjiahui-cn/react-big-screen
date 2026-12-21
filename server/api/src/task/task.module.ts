import { Module } from "@nestjs/common";
import { SseModule } from "../sse/sse.module";
import { TaskController } from "./task.controller";
import { TaskService } from "./task.service";

/** Task 模块 */
@Module({
  imports: [SseModule],
  controllers: [TaskController],
  providers: [TaskService],
})
export class TaskModule {}
