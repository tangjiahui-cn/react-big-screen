import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { ApiResponse } from "../common/api-response";
import { TaskService } from "./task.service";

interface StartTaskBody {
  input: string;
  channel: string;
}

interface StopTaskBody {
  taskId: string;
}

/** Task 路由 */
@Controller("task")
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Post("start")
  @HttpCode(HttpStatus.OK)
  start(@Body() body: StartTaskBody): ApiResponse<{ taskId: string } | null> {
    return this.taskService.start(body?.input ?? "", body?.channel ?? "0");
  }

  @Post("stop")
  @HttpCode(HttpStatus.OK)
  stop(@Body() body: StopTaskBody): ApiResponse<{ stopped: boolean } | null> {
    return this.taskService.stop(body?.taskId ?? "");
  }
}
