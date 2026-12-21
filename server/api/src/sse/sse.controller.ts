import { Controller, Query, Sse } from "@nestjs/common";
import { map, Observable } from "rxjs";
import type { AgentEvent } from "@rbs-ai/agent-protocol";
import { SseHub } from "./sse.hub";

/** SSE 路由 */
@Controller("sse")
export class SseController {
  constructor(private readonly sseHub: SseHub) {}

  @Sse("events")
  events(@Query("channel") channel = "0"): Observable<{ data: AgentEvent }> {
    return this.sseHub.stream(channel).pipe(map((data) => ({ data })));
  }
}
