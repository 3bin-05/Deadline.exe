import { describe, expect, it } from 'vitest';
import { MinHeapPriorityQueue } from '../../src/game/algorithms/priorityQueue';
import {
  canSubmitTask,
  computeTaskUrgency,
  createInitialTasks,
  resolveOverdueTask,
  submitTask,
  syncTasksWithResources,
} from '../../src/game/systems/TaskSystem';
import { INITIAL_RESOURCES } from '../../src/game/systems/ResourceSystem';
import { useGameStore } from '../../src/store/gameStore';

describe('Phase 3 scheduler and task engine', () => {
  it('orders priority queue deterministically and deduplicates/cancels cleanly', () => {
    const pq = new MinHeapPriorityQueue<string>();
    expect(pq.enqueue('a', 500, 'second', 2)).toBe(true);
    expect(pq.enqueue('a', 400, 'duplicate', 1)).toBe(false);
    expect(pq.enqueue('b', 400, 'first', 1)).toBe(true);
    expect(pq.enqueue('c', 500, 'higher_prio_at_500', 1)).toBe(true);
    expect(pq.cancel('a')).toBe(true);

    const drained = pq.drainDue(500).map((i) => i.payload);
    expect(drained).toEqual(['first', 'higher_prio_at_500']);
  });

  it('requires 100% progress and valid location before submission', () => {
    let tasks = createInitialTasks('three_day');
    const proj = tasks.find((t) => t.id === 'task_project')!;
    expect(canSubmitTask(proj, 'bedroom').ok).toBe(false);

    tasks = syncTasksWithResources(tasks, { ...INITIAL_RESOURCES, projectProgress: 100 });
    const readyProj = tasks.find((t) => t.id === 'task_project')!;
    expect(readyProj.status).toBe('completed');
    expect(canSubmitTask(readyProj, 'campus').ok).toBe(false);
    expect(canSubmitTask(readyProj, 'bedroom').ok).toBe(true);

    const submitted = submitTask(tasks, 'task_project', 1200, 'bedroom');
    expect(submitted.ok).toBe(true);
    expect(submitted.nextTasks.find((t) => t.id === 'task_project')?.status).toBe('submitted');
  });

  it('computes urgency and resolves overdue tasks', () => {
    const tasks = createInitialTasks('one_day_demo');
    const assign = tasks.find((t) => t.id === 'task_assignment')!;
    const proj = tasks.find((t) => t.id === 'task_project')!;
    expect(computeTaskUrgency(assign, 600)).toBeGreaterThan(computeTaskUrgency(proj, 600));

    const overdue = resolveOverdueTask(tasks, 'task_assignment');
    expect(overdue.becameOverdue).toBe(true);
    expect(overdue.nextTasks.find((t) => t.id === 'task_assignment')?.status).toBe('overdue');
  });

  it('plays through a full 1-day demo campaign to an ending', () => {
    const store = useGameStore.getState();
    store.resetCampaign('one_day_demo', 'balanced');

    // Work on assignment, project, and study, then advance to campaign end
    useGameStore.getState().runActivity('assignment_bedroom');
    useGameStore.getState().runActivity('assignment_bedroom');
    useGameStore.getState().runActivity('assignment_bedroom');
    useGameStore.getState().runActivity('assignment_bedroom');
    useGameStore.getState().submitTaskById('task_assignment');

    useGameStore.getState().advanceTime(1000, false);
    const finalState = useGameStore.getState();
    expect(finalState.screen).toBe('ended');
    expect(finalState.campaignSummary?.ending.title).toBeTruthy();
  });
});
