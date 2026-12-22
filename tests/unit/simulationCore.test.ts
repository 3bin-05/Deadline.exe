import { describe, expect, it } from 'vitest';
import { executeActivitySimulation, previewActivity } from '../../src/game/systems/ActivitySystem';
import {
  applyResourceDelta,
  INITIAL_RESOURCES,
} from '../../src/game/systems/ResourceSystem';
import { CAMPAIGN_START_MINUTES, deriveGameTime } from '../../src/game/systems/TimeSystem';
import { calculateActualProgress, calculateProductivity } from '../../src/simulation/productivity';

describe('Phase 2 core simulation', () => {
  it('clamps resources within valid bounds and blocks insufficient funds', () => {
    const over = applyResourceDelta(INITIAL_RESOURCES, { energy: 500, stress: -200 });
    expect(over.ok).toBe(true);
    expect(over.next.energy).toBe(100);
    expect(over.next.stress).toBe(0);

    const broke = applyResourceDelta(INITIAL_RESOURCES, { money: -9999 });
    expect(broke.ok).toBe(false);
    expect(broke.next.money).toBe(INITIAL_RESOURCES.money);
  });

  it('computes deterministic productivity efficiency and scales progress', () => {
    const fresh = calculateProductivity({ energy: 100, focus: 100, stress: 0, hunger: 0 });
    expect(fresh.efficiency).toBeCloseTo(1.0, 5);

    const exhausted = calculateProductivity({ energy: 0, focus: 0, stress: 100, hunger: 100 });
    expect(exhausted.efficiency).toBeCloseTo(0.2, 5);

    const gained = calculateActualProgress(30, { energy: 0, focus: 0, stress: 100, hunger: 100 });
    expect(gained).toBe(6);
  });

  it('derives day, hour, minute, and midnight rollover cleanly', () => {
    const start = deriveGameTime(CAMPAIGN_START_MINUTES);
    expect(start.day).toBe(1);
    expect(start.hour).toBe(7);
    expect(start.minute).toBe(0);
    expect(start.formattedTime).toBe('07:00 AM');

    const afterMidnight = deriveGameTime(1440 + 90);
    expect(afterMidnight.day).toBe(2);
    expect(afterMidnight.hour).toBe(1);
    expect(afterMidnight.minute).toBe(30);
    expect(afterMidnight.formattedTime).toBe('01:30 AM');
  });

  it('executes activities once, enforces cooldowns, and restores on sleep', () => {
    const coding = executeActivitySimulation(
      'coding_project',
      INITIAL_RESOURCES,
      CAMPAIGN_START_MINUTES,
      {}
    );
    expect(coding.ok).toBe(true);
    expect(coding.minutesAdvanced).toBe(90);
    expect(coding.nextResources.projectProgress).toBeGreaterThan(INITIAL_RESOURCES.projectProgress);
    expect(coding.nextResources.energy).toBeLessThan(INITIAL_RESOURCES.energy);

    const nap1 = executeActivitySimulation(
      'power_nap',
      coding.nextResources,
      CAMPAIGN_START_MINUTES + 90,
      {}
    );
    expect(nap1.ok).toBe(true);
    expect(nap1.nextResources.energy).toBeGreaterThan(coding.nextResources.energy);
    expect(nap1.nextCooldownAt).toBeDefined();

    const cooldowns = { power_nap: nap1.nextCooldownAt! };
    const napSpam = previewActivity(
      'power_nap',
      nap1.nextResources,
      CAMPAIGN_START_MINUTES + 125,
      cooldowns
    );
    expect(napSpam?.canRun).toBe(false);
  });
});
