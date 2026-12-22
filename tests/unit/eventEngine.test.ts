import { describe, expect, it } from 'vitest';
import { SeededRandom } from '../../src/game/algorithms/seededRandom';
import { selectWeightedItem } from '../../src/game/algorithms/weightedSelection';
import {
  evaluateRandomEventTrigger,
  getAllEvents,
  getEventById,
  isEventEligible,
  type EventTriggerContext,
} from '../../src/game/systems/EventSystem';
import { INITIAL_RESOURCES } from '../../src/game/systems/ResourceSystem';
import { CAMPAIGN_START_MINUTES } from '../../src/game/systems/TimeSystem';
import { useGameStore } from '../../src/store/gameStore';

describe('Phase 5 procedural event engine', () => {
  it('contains at least 20 meaningful events and produces deterministic seeded rolls', () => {
    expect(getAllEvents().length).toBeGreaterThanOrEqual(20);

    const rngA = new SeededRandom(998877);
    const rngB = new SeededRandom(998877);
    const rngC = new SeededRandom(112233);

    const seqA = Array.from({ length: 6 }, () => rngA.nextFloat());
    const seqB = Array.from({ length: 6 }, () => rngB.nextFloat());
    const seqC = Array.from({ length: 6 }, () => rngC.nextFloat());

    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
  });

  it('respects preconditions, cooldowns, maxOccurrences, and Focus Mode', () => {
    const bug = getEventById('evt_critical_bug')!;
    const drama = getEventById('evt_social_rabbit_hole')!;

    const baseCtx: EventTriggerContext = {
      totalMinutes: CAMPAIGN_START_MINUTES + 120,
      location: 'bedroom',
      resources: { ...INITIAL_RESOURCES, projectProgress: 10 },
      storyFlags: [],
      eventCooldowns: {},
      eventCounts: {},
      lastEventTriggeredAt: 0,
      focusModeEnabled: false,
      difficulty: 'balanced',
    };

    expect(isEventEligible(bug, baseCtx)).toBe(false); // projectProgress < 25
    expect(
      isEventEligible(bug, {
        ...baseCtx,
        resources: { ...INITIAL_RESOURCES, projectProgress: 40 },
      })
    ).toBe(true);

    expect(isEventEligible(drama, { ...baseCtx, focusModeEnabled: true })).toBe(false);
    expect(isEventEligible(drama, { ...baseCtx, eventCounts: { evt_social_rabbit_hole: 2 } })).toBe(
      false
    );
  });

  it('performs weighted selection and executes branching follow-up chains deterministically', () => {
    const rng = new SeededRandom(42);
    const items = [
      { id: 'heavy', w: 100 },
      { id: 'zero', w: 0 },
    ];
    expect(selectWeightedItem(items, (i) => i.w, rng)?.id).toBe('heavy');

    const store = useGameStore.getState();
    store.resetCampaign('three_day', 'balanced', 555);
    expect(useGameStore.getState().triggerEventById('evt_critical_bug')).toBe(true);
    useGameStore.getState().resolveActiveEvent('ask_arjun');

    const afterChoice = useGameStore.getState();
    expect(afterChoice.storyFlags).toContain('delegated_bug_fix');
    expect(afterChoice.activeEvent).toBeNull();

    // Advance 80 minutes so delayed Arjun fix fires cleanly
    afterChoice.advanceTime(80, false);
    expect(useGameStore.getState().activeEvent?.id).toBe('evt_arjun_fix');
    useGameStore.getState().resolveActiveEvent('merge_fix');
    expect(useGameStore.getState().resources.projectProgress).toBeGreaterThan(
      INITIAL_RESOURCES.projectProgress
    );
  });

  it('enforces minimum spacing between random events', () => {
    const rng = new SeededRandom(777);
    const ctx: EventTriggerContext = {
      totalMinutes: 600,
      location: 'campus',
      resources: INITIAL_RESOURCES,
      storyFlags: [],
      eventCooldowns: {},
      eventCounts: {},
      lastEventTriggeredAt: 580, // only 20m ago
      focusModeEnabled: false,
      difficulty: 'balanced',
    };
    expect(evaluateRandomEventTrigger(ctx, rng, 1.0)).toBeNull();
  });
});
