import { MinHeapPriorityQueue, type PriorityQueueItem } from '../algorithms/priorityQueue';

export type ScheduledEventKind =
  | 'CLASS_START'
  | 'CLASS_END'
  | 'TASK_DEADLINE'
  | 'EXAM_WINDOW_START'
  | 'EXAM_WINDOW_END'
  | 'DELAYED_EVENT'
  | 'CAMPAIGN_END';

export interface ScheduledPayload {
  kind: ScheduledEventKind;
  refId: string;
  label: string;
  meta?: Record<string, string | number | boolean>;
}

export class GameScheduler {
  private queue = new MinHeapPriorityQueue<ScheduledPayload>();

  schedule(
    id: string,
    executeAtMinutes: number,
    payload: ScheduledPayload,
    priority = 0
  ): boolean {
    return this.queue.enqueue(id, executeAtMinutes, payload, priority);
  }

  cancel(id: string): boolean {
    return this.queue.cancel(id);
  }

  has(id: string): boolean {
    return this.queue.has(id);
  }

  drainDue(currentMinutes: number): PriorityQueueItem<ScheduledPayload>[] {
    return this.queue.drainDue(currentMinutes);
  }

  serialize(): PriorityQueueItem<ScheduledPayload>[] {
    return this.queue.toArray();
  }

  restore(items: PriorityQueueItem<ScheduledPayload>[]): void {
    this.queue = MinHeapPriorityQueue.fromArray(items);
  }

  clear(): void {
    this.queue = new MinHeapPriorityQueue<ScheduledPayload>();
  }
}
