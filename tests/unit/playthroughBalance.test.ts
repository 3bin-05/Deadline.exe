import { describe, expect, it } from 'vitest';
import { calculateProductivity } from '../../src/simulation/productivity';
import { useGameStore } from '../../src/store/gameStore';

function resolveAnyBlockingEvent(preferFirst = true) {
  let guard = 0;
  while (useGameStore.getState().activeEvent && guard < 5) {
    const evt = useGameStore.getState().activeEvent!;
    const idx = preferFirst ? 0 : evt.choices.length - 1;
    const choice = evt.choices[idx] ?? evt.choices[0]!;
    useGameStore.getState().resolveActiveEvent(choice.id);
    guard++;
  }
}

function runAndResolve(
  scene: 'bedroom' | 'campus' | 'classroom' | 'library' | 'cafeteria',
  act: string
) {
  useGameStore.getState().setCurrentScene(scene);
  const res = useGameStore.getState().runActivity(act);
  resolveAnyBlockingEvent(true);
  return res;
}

describe('Phase 10 multi-strategy playthrough balancing', () => {
  it('allows a balanced 3-day strategy to win cleanly with high score', () => {
    const store = useGameStore.getState();
    store.resetCampaign('three_day', 'balanced', 2026);

    // Day 1: Plan & delegate to Arjun, work on assignment, attend 9am & 2pm lectures, eat, code, sleep
    useGameStore.getState().delegateProjectWork();
    runAndResolve('library', 'library_research'); // ~07:15 -> 08:15
    useGameStore.getState().advanceTime(45, true); // 09:00 AM
    resolveAnyBlockingEvent(true);
    runAndResolve('classroom', 'attend_lecture'); // Day 1 AM lecture
    runAndResolve('cafeteria', 'eat_kerala_meal');
    runAndResolve('library', 'library_research');
    runAndResolve('library', 'library_research');

    // Attend Day 1 PM lecture if near 14:00, else continue
    while (useGameStore.getState().totalMinutes < 14 * 60) {
      useGameStore.getState().advanceTime(30, true);
      resolveAnyBlockingEvent(true);
    }
    runAndResolve('classroom', 'attend_lecture'); // Day 1 PM lecture
    runAndResolve('bedroom', 'coding_project');
    runAndResolve('cafeteria', 'eat_tea_snack');
    runAndResolve('bedroom', 'sleep_full');

    // Day 2: Finish & submit assignment, attend lectures, deep study, code project, sleep
    while (useGameStore.getState().resources.assignmentProgress < 100) {
      runAndResolve('library', 'library_research');
    }
    useGameStore.getState().setCurrentScene('classroom');
    expect(useGameStore.getState().submitTaskById('task_assignment').ok).toBe(true);

    if (useGameStore.getState().totalMinutes < 1440 + 9 * 60 + 30) {
      useGameStore
        .getState()
        .advanceTime(1440 + 9 * 60 + 5 - useGameStore.getState().totalMinutes, true);
      resolveAnyBlockingEvent(true);
      runAndResolve('classroom', 'attend_lecture'); // Day 2 AM lecture
    }

    runAndResolve('cafeteria', 'eat_kerala_meal');
    while (useGameStore.getState().resources.academicPrep < 80) {
      runAndResolve('library', 'library_deep_study');
      if (useGameStore.getState().resources.energy < 35) {
        runAndResolve('bedroom', 'power_nap');
      }
    }
    while (useGameStore.getState().resources.projectProgress < 100) {
      runAndResolve('bedroom', 'coding_project');
      if (useGameStore.getState().resources.energy < 30) {
        runAndResolve('bedroom', 'sleep_full');
      }
    }
    useGameStore.getState().setCurrentScene('bedroom');
    expect(useGameStore.getState().submitTaskById('task_project').ok).toBe(true);

    // Ensure rested & fed before exam
    if (useGameStore.getState().resources.energy < 70) {
      runAndResolve('bedroom', 'sleep_full');
    }
    if (useGameStore.getState().resources.hunger > 40) {
      runAndResolve('cafeteria', 'eat_kerala_meal');
    }

    useGameStore.getState().setCurrentScene('classroom');
    expect(useGameStore.getState().submitTaskById('task_exam').ok).toBe(true);

    if (useGameStore.getState().screen !== 'ended') {
      useGameStore.getState().finishCampaign();
    }
    const summary = useGameStore.getState().campaignSummary!;
    expect(summary.score.totalScore).toBeGreaterThanOrEqual(75);
    expect(['strategic_student', 'balanced_achiever']).toContain(summary.ending.id);
  });

  it('penalizes excessive sleep-deprived grinding with collapsed efficiency', () => {
    const store = useGameStore.getState();
    store.resetCampaign('three_day', 'balanced', 101);

    for (let i = 0; i < 6; i++) {
      useGameStore.getState().runActivity('coding_project');
      resolveAnyBlockingEvent(true);
    }

    const res = useGameStore.getState().resources;
    const { efficiency } = calculateProductivity(res);
    expect(efficiency).toBeLessThan(0.5);
  });

  it('prevents soft-locks when money reaches zero via free recovery options', () => {
    const store = useGameStore.getState();
    store.resetCampaign('three_day', 'crunch', 303);
    useGameStore.setState((s) => ({ resources: { ...s.resources, money: 0, hunger: 60 } }));

    useGameStore.getState().setCurrentScene('cafeteria');
    const paidMeal = useGameStore.getState().runActivity('eat_kerala_meal');
    expect(paidMeal.ok).toBe(false);

    const freeRecovery = useGameStore.getState().runActivity('drink_free_water');
    expect(freeRecovery.ok).toBe(true);
    expect(useGameStore.getState().resources.hunger).toBeLessThan(60);
  });

  it('handles rest-heavy strategy resulting in missed deadlines', () => {
    const store = useGameStore.getState();
    store.resetCampaign('three_day', 'balanced', 404);

    for (let i = 0; i < 6; i++) {
      useGameStore.getState().runActivity('sleep_full');
      resolveAnyBlockingEvent(true);
      if (useGameStore.getState().screen === 'ended') break;
    }

    if (useGameStore.getState().screen !== 'ended') {
      useGameStore.getState().finishCampaign();
    }
    const summary = useGameStore.getState().campaignSummary!;
    expect(['deadline_survivor', 'overcommitted_student']).toContain(summary.ending.id);
  });
});
