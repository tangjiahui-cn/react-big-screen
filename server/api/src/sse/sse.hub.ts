import { Injectable, Logger } from "@nestjs/common";
import { Observable, Subject } from "rxjs";
import type { AgentEvent } from "@rbs-ai/agent-protocol";

interface Channel {
  events: Subject<AgentEvent>;
  subscribers: number;
}

/** SSE 广播中心 */
@Injectable()
export class SseHub {
  private readonly channels = new Map<string, Channel>();
  private readonly logger = new Logger("SSE");

  publish(channel: string, event: AgentEvent): void {
    const entry = this.channels.get(channel);
    const subscribers = entry?.subscribers ?? 0;
    this.logger.log(
      `publish channel=${channel} subscribers=${subscribers} ${JSON.stringify(event)}`,
    );
    entry?.events.next(event);
  }

  stream(channel: string): Observable<AgentEvent> {
    return new Observable((subscriber) => {
      const entry = this.getChannel(channel);
      entry.subscribers += 1;
      this.logger.log(`connect channel=${channel} subscribers=${entry.subscribers}`);
      const subscription = entry.events.subscribe(subscriber);

      return () => {
        subscription.unsubscribe();
        entry.subscribers -= 1;
        this.logger.log(`disconnect channel=${channel} subscribers=${entry.subscribers}`);
        if (entry.subscribers === 0 && this.channels.get(channel) === entry) {
          this.channels.delete(channel);
        }
      };
    });
  }

  private getChannel(channel: string): Channel {
    let entry = this.channels.get(channel);
    if (!entry) {
      entry = { events: new Subject<AgentEvent>(), subscribers: 0 };
      this.channels.set(channel, entry);
    }
    return entry;
  }
}
