import { Module } from "@nestjs/common";
import { SseController } from "./sse.controller";
import { SseHub } from "./sse.hub";

/** SSE 模块 */
@Module({
  controllers: [SseController],
  providers: [SseHub],
  exports: [SseHub],
})
export class SseModule {}
