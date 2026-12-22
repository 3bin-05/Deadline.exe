import eventsRaw from '../../data/events.json';
import type { DifficultyMode, PlayerResources, ResourceDelta, SceneId } from '../../types/game';
import { SeededRandom } from '../algorithms/seededRandom';
import { selectWeightedItem } from '../algorithms/weightedSelection';
import { deriveGameTime } from './TimeSystem';

export interface EventChoice {
  id: string;
  label: string;
  timeCost: number;
  minMoney?: number;
  deltas: ResourceDelta;
  setFlags?: string[];
  clearFlags?: string[];
  scheduleFollowUp?: { eventId: string; delayMinutes: number };
  relationshipDelta?: { npcId: string; delta: number };
  decisionNote?: string;
}

export interface ProceduralEventDefinition {
  id: string;
  title: string;
  description: string;
  category: 'academic' | 'project' | 'personal' | 'positive';
  speakerId?: string;
  minDay: number;
  maxDay?: number;
  minProjectProgress?: number;
  maxEnergy?: number;
  requiredFlags?: string[];
  forbiddenFlags?: string[];
  validLocations: SceneId[];
  baseWeight: number;
  cooldownMinutes: number;
  maxOccurrences: number;
  severity: 'info' | 'warning' | 'critical' | 'positive';
  delayedOnly?: boolean;
  choices: EventChoice[];
}

export interface EventTriggerContext {
  totalMinutes: number;
  location: SceneId;
  resources: PlayerResources;
  storyFlags: string[];
  eventCooldowns: Record<string, number>;
  eventCounts: Record<string, number>;
  lastEventTriggeredAt: number;
  focusModeEnabled: boolean;
  difficulty: DifficultyMode;
}

const EVENTS = eventsRaw as ProceduralEventDefinition[];
const EVENT_MAP = new Map<string, ProceduralEventDefinition>(EVENTS.map((e) => [e.id, e]));

export const MIN_EVENT_SPACING_MINUTES = 75;

export function getEventById(id: string): ProceduralEventDefinition | undefined {
  return EVENT_MAP.get(id);
}

export function getAllEvents(): ProceduralEventDefinition[] {
  return EVENTS;
}

export function isEventEligible(
  evt: ProceduralEventDefinition,
  ctx: EventTriggerContext
): boolean {
  if (evt.delayedOnly) return false;
  const { day } = deriveGameTime(ctx.totalMinutes);
  if (day < evt.minDay) return false;
  if (evt.maxDay !== undefined && day > evt.maxDay) return false;
  if (!evt.validLocations.includes(ctx.location)) return false;

  const count = ctx.eventCounts[evt.id] ?? 0;
  if (count >= evt.maxOccurrences) return false;

  const readyAt = ctx.eventCooldowns[evt.id] ?? 0;
  if (ctx.totalMinutes < readyAt) return false;

  if (
    evt.minProjectProgress !== undefined &&
    ctx.resources.projectProgress < evt.minProjectProgress
  ) {
    return false;
  }
  if (evt.maxEnergy !== undefined && ctx.resources.energy > evt.maxEnergy) {
    return false;
  }

  if (evt.requiredFlags) {
    for (const f of evt.requiredFlags) {
      if (!ctx.storyFlags.includes(f)) return false;
    }
  }
  if (evt.forbiddenFlags) {
    for (const f of evt.forbiddenFlags) {
      if (ctx.storyFlags.includes(f)) return false;
    }
  }

  // Focus Mode suppresses non-critical distraction/personal spam
  if (ctx.focusModeEnabled && evt.id === 'evt_social_rabbit_hole') {
    return false;
  }

  return true;
}

export function computeContextualWeight(
  evt: ProceduralEventDefinition,
  ctx: EventTriggerContext
): number {
  let w = evt.baseWeight;
  if (w <= 0) return 0;

  if (evt.category === 'positive') {
    if (ctx.difficulty === 'relaxed') w *= 1.35;
    if (ctx.difficulty === 'crunch') w *= 0.8;
  } else if (evt.severity === 'warning' || evt.severity === 'critical') {
    if (ctx.difficulty === 'crunch') w *= 1.35;
    if (ctx.difficulty === 'relaxed') w *= 0.7;
    if (ctx.resources.stress > 65) w *= 1.25;
  }

  if (evt.id === 'evt_oversleep_scare' && ctx.resources.energy < 30) {
    w *= 1.5;
  }

  return w;
}

export function evaluateRandomEventTrigger(
  ctx: EventTriggerContext,
  rng: SeededRandom,
  baseChance = 0.36
): ProceduralEventDefinition | null {
  if (ctx.totalMinutes - ctx.lastEventTriggeredAt < MIN_EVENT_SPACING_MINUTES) {
    return null;
  }

  const eligible = EVENTS.filter((e) => isEventEligible(e, ctx));
  if (eligible.length === 0) return null;

  const adjustedChance =
    ctx.difficulty === 'crunch'
      ? Math.min(0.65, baseChance + 0.1)
      : ctx.difficulty === 'relaxed'
        ? Math.max(0.2, baseChance - 0.1)
        : baseChance;

  if (!rng.chance(adjustedChance)) {
    return null;
  }

  return selectWeightedItem(eligible, (e) => computeContextualWeight(e, ctx), rng);
}
