import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { ApiResponse } from "../common/api-response";
import { SseHub } from "../sse/sse.hub";

interface ActiveTask {
  taskId: string;
  channel: string;
  input: string;
  timer: NodeJS.Timeout;
}

const MOCK_INTERVAL_MS = 300;

/** Task MOCK 服务 */
@Injectable()
export class TaskService implements OnModuleDestroy {
  private activeTask: ActiveTask | null = null;
  private readonly logger = new Logger("Task");

  constructor(private readonly sseHub: SseHub) {}

  start(input: string, channel: string): ApiResponse<{ taskId: string } | null> {
    if (this.activeTask) {
      this.logger.warn(
        `reject start channel=${channel}: task=${this.activeTask.taskId} is still running`,
      );
      return ApiResponse.fail("已有运行中的任务");
    }

    const taskId = randomUUID();
    let tick = 0;
    const timer = setInterval(() => {
      this.publishMockText(taskId, input, tick);
      tick += 1;
    }, MOCK_INTERVAL_MS);

    this.activeTask = { taskId, channel, input, timer };
    this.logger.log(`start task=${taskId} channel=${channel} input=${JSON.stringify(input)}`);
    return ApiResponse.ok({ taskId });
  }

  stop(taskId: string): ApiResponse<{ stopped: boolean } | null> {
    if (!this.activeTask || this.activeTask.taskId !== taskId) {
      this.logger.warn(`ignore stop task=${taskId}: no matching active task`);
      return ApiResponse.ok({ stopped: false });
    }

    this.logger.log(`stop task=${this.activeTask.taskId} channel=${this.activeTask.channel}`);
    clearInterval(this.activeTask.timer);
    this.activeTask = null;
    return ApiResponse.ok({ stopped: true });
  }

  onModuleDestroy(): void {
    if (this.activeTask) {
      clearInterval(this.activeTask.timer);
      this.activeTask = null;
    }
  }

  private publishMockText(taskId: string, input: string, tick: number): void {
    const task = this.activeTask;
    if (task?.taskId !== taskId) return;

    const payload = tick === 0 ? `收到任务：${input}。` : `这是 MOCK 流式返回的第 ${tick} 段文本。`;
    this.sseHub.publish(task.channel, { type: "agent_text", payload });
  }
}
