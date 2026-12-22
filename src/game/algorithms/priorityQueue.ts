export interface PriorityQueueItem<T> {
  id: string;
  executeAt: number;
  priority: number;
  seq: number;
  payload: T;
}

export class MinHeapPriorityQueue<T> {
  private heap: PriorityQueueItem<T>[] = [];
  private activeIds = new Set<string>();
  private nextSeq = 0;

  get size(): number {
    return this.heap.length;
  }

  has(id: string): boolean {
    return this.activeIds.has(id);
  }

  enqueue(id: string, executeAt: number, payload: T, priority = 0): boolean {
    if (this.activeIds.has(id)) {
      return false; // Deduplicate by ID
    }
    const item: PriorityQueueItem<T> = {
      id,
      executeAt,
      priority,
      seq: this.nextSeq++,
      payload,
    };
    this.activeIds.add(id);
    this.heap.push(item);
    this.bubbleUp(this.heap.length - 1);
    return true;
  }

  peek(): PriorityQueueItem<T> | undefined {
    return this.heap[0];
  }

  pop(): PriorityQueueItem<T> | undefined {
    if (this.heap.length === 0) return undefined;
    const top = this.heap[0]!;
    const last = this.heap.pop()!;
    this.activeIds.delete(top.id);
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.sinkDown(0);
    }
    return top;
  }

  cancel(id: string): boolean {
    if (!this.activeIds.has(id)) return false;
    const idx = this.heap.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.activeIds.delete(id);
    const last = this.heap.pop()!;
    if (idx < this.heap.length) {
      this.heap[idx] = last;
      this.bubbleUp(idx);
      this.sinkDown(idx);
    }
    return true;
  }

  drainDue(currentMinutes: number): PriorityQueueItem<T>[] {
    const due: PriorityQueueItem<T>[] = [];
    while (this.heap.length > 0 && this.heap[0]!.executeAt <= currentMinutes) {
      const next = this.pop();
      if (next) due.push(next);
    }
    return due;
  }

  toArray(): PriorityQueueItem<T>[] {
    return [...this.heap].sort((a, b) => this.compare(a, b));
  }

  static fromArray<T>(items: PriorityQueueItem<T>[]): MinHeapPriorityQueue<T> {
    const q = new MinHeapPriorityQueue<T>();
    let maxSeq = 0;
    for (const item of items) {
      if (!q.activeIds.has(item.id)) {
        q.activeIds.add(item.id);
        q.heap.push({ ...item });
        if (item.seq >= maxSeq) maxSeq = item.seq + 1;
      }
    }
    q.nextSeq = maxSeq;
    for (let i = Math.floor(q.heap.length / 2) - 1; i >= 0; i--) {
      q.sinkDown(i);
    }
    return q;
  }

  private compare(a: PriorityQueueItem<T>, b: PriorityQueueItem<T>): number {
    if (a.executeAt !== b.executeAt) return a.executeAt - b.executeAt;
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.seq - b.seq;
  }

  private bubbleUp(index: number): void {
    let idx = index;
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (this.compare(this.heap[idx]!, this.heap[parent]!) < 0) {
        [this.heap[idx], this.heap[parent]] = [this.heap[parent]!, this.heap[idx]!];
        idx = parent;
      } else {
        break;
      }
    }
  }

  private sinkDown(index: number): void {
    let idx = index;
    const len = this.heap.length;
    while (true) {
      const left = idx * 2 + 1;
      const right = idx * 2 + 2;
      let smallest = idx;
      if (left < len && this.compare(this.heap[left]!, this.heap[smallest]!) < 0) {
        smallest = left;
      }
      if (right < len && this.compare(this.heap[right]!, this.heap[smallest]!) < 0) {
        smallest = right;
      }
      if (smallest !== idx) {
        [this.heap[idx], this.heap[smallest]] = [this.heap[smallest]!, this.heap[idx]!];
        idx = smallest;
      } else {
        break;
      }
    }
  }
}
