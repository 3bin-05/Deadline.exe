import type { SceneId } from '../../types/game';

export interface GameEventMap {
  TIME_ADVANCED: { previousMinutes: number; currentMinutes: number; deltaMinutes: number };
  RESOURCE_CHANGED: { key: string; previous: number; current: number };
  TASK_UPDATED: { taskId: string; progress: number; status: string };
  TASK_SUBMITTED: { taskId: string };
  DEADLINE_REACHED: { taskId: string; outcome: 'submitted' | 'overdue' | 'failed' };
  EVENT_TRIGGERED: { eventId: string };
  EVENT_RESOLVED: { eventId: string; choiceId: string };
  LOCATION_CHANGED: { from: SceneId; to: SceneId; spawnKey?: string };
  ACTIVITY_STARTED: { activityId: string };
  ACTIVITY_COMPLETED: { activityId: string; summary: string };
  DAY_CHANGED: { day: number };
  GAME_PAUSED: { paused: boolean };
  GAME_FINISHED: { endingId: string };
  CAMPAIGN_RESET: { mode: string };
  LOAD_SAVED_SCENE: { scene: SceneId; x?: number; y?: number };
  INTERACT_PROMPT: { label: string; actionHint: string; objectId: string } | null;
  SCENE_READY: { scene: SceneId };
}

type EventKey = keyof GameEventMap;
type Listener<K extends EventKey> = (payload: GameEventMap[K]) => void;

class TypedEventBus {
  private listeners = new Map<EventKey, Set<(payload: unknown) => void>>();

  on<K extends EventKey>(event: K, listener: Listener<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const wrapped = listener as (payload: unknown) => void;
    set.add(wrapped);
    return () => {
      set?.delete(wrapped);
    };
  }

  emit<K extends EventKey>(event: K, payload: GameEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const listener of Array.from(set)) {
      listener(payload);
    }
  }

  clearAll(): void {
    this.listeners.clear();
  }
}

export const gameBus = new TypedEventBus();
