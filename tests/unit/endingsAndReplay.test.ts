import { describe, expect, it } from 'vitest';
import { createInitialTasks, type TaskDefinition } from '../../src/game/systems/TaskSystem';
import { INITIAL_RESOURCES } from '../../src/game/systems/ResourceSystem';
import { createStartingResources } from '../../src/simulation/rules';
import { computeCampaignScore, evaluateEnding } from '../../src/simulation/scoring';
import { useGameStore } from '../../src/store/gameStore';

function makeSubmittedTasks(submittedAtOverrides: Record<string, number> = {}): TaskDefinition[] {
  return createInitialTasks('three_day').map((t) => ({
    ...t,
    currentProgress: 100,
    status: 'submitted',
    submittedAtMinutes: submittedAtOverrides[t.id] ?? t.deadlineMinutes - 600,
  }));
}

describe('Phase 8 endings, scoring, and replayability', () => {
  it('reaches all 6 endings deterministically with proper precedence', () => {
    // 1. Strategic Student
    const strategicInput = {
      resources: {
        ...INITIAL_RESOURCES,
        academicPrep: 85,
        classesAttended: 4,
        classesScheduled: 5,
      },
      tasks: makeSubmittedTasks(),
      timeWeightedWellBeing: 75,
      delegatedCount: 1,
      plannedAheadFlags: 1,
    };
    const sScore = computeCampaignScore(strategicInput);
    expect(evaluateEnding(strategicInput, sScore).id).toBe('strategic_student');

    // 2. Balanced Achiever (no delegation/planning flags)
    const balancedInput = {
      ...strategicInput,
      delegatedCount: 0,
      plannedAheadFlags: 0,
    };
    const bScore = computeCampaignScore(balancedInput);
    expect(evaluateEnding(balancedInput, bScore).id).toBe('balanced_achiever');

    // 3. Burnout Champion
    const burnoutInput = {
      resources: {
        ...INITIAL_RESOURCES,
        academicPrep: 70,
        energy: 10,
        stress: 85,
        classesAttended: 4,
        classesScheduled: 5,
      },
      tasks: makeSubmittedTasks(),
      timeWeightedWellBeing: 32,
      delegatedCount: 0,
      plannedAheadFlags: 0,
    };
    const burnScore = computeCampaignScore(burnoutInput);
    expect(evaluateEnding(burnoutInput, burnScore).id).toBe('burnout_champion');

    // 4. Last-Minute Legend
    const lmlInput = {
      resources: {
        ...INITIAL_RESOURCES,
        academicPrep: 62,
        classesAttended: 2,
        classesScheduled: 5,
      },
      tasks: makeSubmittedTasks({ task_project: 2880 + 18 * 60 - 30 }),
      timeWeightedWellBeing: 52,
      delegatedCount: 0,
      plannedAheadFlags: 0,
    };
    const lmlScore = computeCampaignScore(lmlInput);
    expect(evaluateEnding(lmlInput, lmlScore).id).toBe('last_minute_legend');

    // 5. Deadline Survivor
    const survivorTasks = createInitialTasks('three_day').map((t) =>
      t.id === 'task_assignment'
        ? { ...t, status: 'submitted' as const, currentProgress: 100 }
        : { ...t, status: 'overdue' as const, currentProgress: 40 }
    );
    const survivorInput = {
      resources: { ...INITIAL_RESOURCES, academicPrep: 55 },
      tasks: survivorTasks,
      timeWeightedWellBeing: 60,
      delegatedCount: 0,
      plannedAheadFlags: 0,
    };
    const survScore = computeCampaignScore(survivorInput);
    expect(evaluateEnding(survivorInput, survScore).id).toBe('deadline_survivor');

    // 6. Overcommitted Student
    const failTasks = createInitialTasks('three_day').map((t) => ({
      ...t,
      status: 'overdue' as const,
      currentProgress: 20,
    }));
    const overInput = {
      resources: { ...INITIAL_RESOURCES, academicPrep: 20, energy: 10, stress: 95 },
      tasks: failTasks,
      timeWeightedWellBeing: 25,
      delegatedCount: 0,
      plannedAheadFlags: 0,
    };
    const overScore = computeCampaignScore(overInput);
    expect(evaluateEnding(overInput, overScore).id).toBe('overcommitted_student');
  });

  it('applies difficulty starting resources and preserves settings/bestScore across restarts', () => {
    expect(createStartingResources('relaxed').money).toBe(650);
    expect(createStartingResources('crunch').money).toBe(380);

    const store = useGameStore.getState();
    store.updateAudioSettings({ muted: true });
    store.updateAccessibilitySettings({ highContrastHud: true });
    store.resetCampaign('one_day_demo', 'crunch');
    store.finishCampaign();

    const prevBest = useGameStore.getState().bestScore;
    const prevUnlocked = [...useGameStore.getState().unlockedEndings];

    useGameStore.getState().resetCampaign('three_day', 'balanced');
    const afterRestart = useGameStore.getState();
    expect(afterRestart.audio.muted).toBe(true);
    expect(afterRestart.accessibility.highContrastHud).toBe(true);
    expect(afterRestart.bestScore).toBe(prevBest);
    expect(afterRestart.unlockedEndings).toEqual(prevUnlocked);
  });
});
