import type { CampaignMode, PlayerResources, SceneId, TaskStatus } from '../../types/game';

export interface TaskDefinition {
  id: string;
  name: string;
  description: string;
  category: 'academic' | 'project' | 'exam' | 'social';
  deadlineMinutes: number;
  requiredProgress: number;
  currentProgress: number;
  importance: number; // 1..10
  submissionLocations: SceneId[];
  progressResourceKey?: 'assignmentProgress' | 'projectProgress' | 'academicPrep';
  dependencies: string[];
  status: TaskStatus;
  submittedAtMinutes?: number;
}

export function createInitialTasks(mode: CampaignMode): TaskDefinition[] {
  if (mode === 'one_day_demo') {
    return [
      {
        id: 'task_assignment',
        name: 'Lab Assignment #4',
        description:
          'Complete the algorithms write-up (100%) and submit it at your Study Desk or Classroom.',
        category: 'academic',
        deadlineMinutes: 15 * 60, // Day 1, 03:00 PM
        requiredProgress: 100,
        currentProgress: 10,
        importance: 8,
        submissionLocations: ['classroom', 'bedroom'],
        progressResourceKey: 'assignmentProgress',
        dependencies: [],
        status: 'in_progress',
      },
      {
        id: 'task_project',
        name: 'Group Project Sprint',
        description:
          'Build the project module to 100% on your Laptop or Library PC and push the final submission.',
        category: 'project',
        deadlineMinutes: 19 * 60, // Day 1, 07:00 PM
        requiredProgress: 100,
        currentProgress: 10,
        importance: 10,
        submissionLocations: ['bedroom', 'library'],
        progressResourceKey: 'projectProgress',
        dependencies: [],
        status: 'in_progress',
      },
      {
        id: 'task_exam',
        name: 'Semester Evaluation Exam',
        description:
          'Study to raise Exam Prep before the 08:30 PM evaluation check (Day 1 Demo finale at 09:30 PM).',
        category: 'exam',
        deadlineMinutes: 21 * 60 + 30, // Day 1, 09:30 PM
        requiredProgress: 100,
        currentProgress: 10,
        importance: 10,
        submissionLocations: ['classroom', 'bedroom'],
        progressResourceKey: 'academicPrep',
        dependencies: [],
        status: 'in_progress',
      },
    ];
  }

  // Standard 3-Day Campaign
  return [
    {
      id: 'task_assignment',
      name: 'Algorithms & Systems Assignment',
      description:
        'Reach 100% progress via Desk or Library research, then submit to Prof. Nair in Classroom before Day 2 06:00 PM.',
      category: 'academic',
      deadlineMinutes: 1440 + 18 * 60, // Day 2, 18:00
      requiredProgress: 100,
      currentProgress: 10,
      importance: 8,
      submissionLocations: ['classroom'],
      progressResourceKey: 'assignmentProgress',
      dependencies: [],
      status: 'in_progress',
    },
    {
      id: 'task_exam',
      name: 'End-Semester Theory Exam',
      description:
        'Prepare through lectures, desk study, and library sessions. Sit the exam in Classroom on Day 3 between 10:00 AM and 01:00 PM.',
      category: 'exam',
      deadlineMinutes: 2880 + 13 * 60, // Day 3, 13:00
      requiredProgress: 100,
      currentProgress: 10,
      importance: 10,
      submissionLocations: ['classroom'],
      progressResourceKey: 'academicPrep',
      dependencies: [],
      status: 'in_progress',
    },
    {
      id: 'task_project',
      name: 'Software Group Project',
      description:
        'Code and test the team project to 100%, then upload final build from your Laptop or Library PC before Day 3 06:00 PM.',
      category: 'project',
      deadlineMinutes: 2880 + 18 * 60, // Day 3, 18:00
      requiredProgress: 100,
      currentProgress: 10,
      importance: 10,
      submissionLocations: ['bedroom', 'library'],
      progressResourceKey: 'projectProgress',
      dependencies: [],
      status: 'in_progress',
    },
  ];
}

export function syncTasksWithResources(
  tasks: TaskDefinition[],
  resources: PlayerResources
): TaskDefinition[] {
  return tasks.map((task) => {
    if (task.status === 'submitted' || task.status === 'overdue' || task.status === 'failed') {
      return task;
    }
    const progress = task.progressResourceKey
      ? resources[task.progressResourceKey]
      : task.currentProgress;

    const nextStatus: TaskStatus =
      progress >= task.requiredProgress
        ? 'completed'
        : progress > 0
          ? 'in_progress'
          : 'available';

    return {
      ...task,
      currentProgress: progress,
      status: nextStatus,
    };
  });
}

export function computeTaskUrgency(task: TaskDefinition, currentMinutes: number): number {
  if (task.status === 'submitted' || task.status === 'completed' || task.status === 'failed') {
    return 0;
  }
  const remainingWork = Math.max(0, task.requiredProgress - task.currentProgress);
  const hoursRemaining = Math.max(0.5, (task.deadlineMinutes - currentMinutes) / 60);
  return (task.importance * remainingWork) / hoursRemaining;
}

export function getSortedActiveTasks(
  tasks: TaskDefinition[],
  currentMinutes: number
): TaskDefinition[] {
  return [...tasks].sort((a, b) => {
    const aDone = a.status === 'submitted' ? 1 : 0;
    const bDone = b.status === 'submitted' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    return computeTaskUrgency(b, currentMinutes) - computeTaskUrgency(a, currentMinutes);
  });
}

export function getNextUpcomingTask(
  tasks: TaskDefinition[],
  currentMinutes: number
): TaskDefinition | null {
  const candidates = tasks.filter(
    (t) => t.status !== 'submitted' && t.status !== 'failed' && t.status !== 'overdue'
  );
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    const aRem = a.deadlineMinutes - currentMinutes;
    const bRem = b.deadlineMinutes - currentMinutes;
    return aRem - bRem;
  });
  return candidates[0] ?? null;
}

export function canSubmitTask(task: TaskDefinition, currentLocation: SceneId): {
  ok: boolean;
  reason?: string;
} {
  if (task.status === 'submitted') {
    return { ok: false, reason: 'Already submitted.' };
  }
  if (task.status === 'overdue' || task.status === 'failed') {
    return { ok: false, reason: 'Deadline already passed.' };
  }
  if (task.category !== 'exam' && task.currentProgress < task.requiredProgress) {
    return {
      ok: false,
      reason: `Needs ${task.requiredProgress}% progress first (${task.currentProgress}%).`,
    };
  }
  if (!task.submissionLocations.includes(currentLocation)) {
    return {
      ok: false,
      reason: `Submit at: ${task.submissionLocations.join(' / ').toUpperCase()}.`,
    };
  }
  return { ok: true };
}

export function submitTask(
  tasks: TaskDefinition[],
  taskId: string,
  currentMinutes: number,
  currentLocation: SceneId
): { ok: boolean; nextTasks: TaskDefinition[]; reason?: string } {
  const target = tasks.find((t) => t.id === taskId);
  if (!target) {
    return { ok: false, nextTasks: tasks, reason: 'Task not found.' };
  }
  const check = canSubmitTask(target, currentLocation);
  if (!check.ok) {
    return { ok: false, nextTasks: tasks, reason: check.reason };
  }

  const nextTasks = tasks.map((t) =>
    t.id === taskId ? { ...t, status: 'submitted' as TaskStatus, submittedAtMinutes: currentMinutes } : t
  );
  return { ok: true, nextTasks };
}

export function resolveOverdueTask(
  tasks: TaskDefinition[],
  taskId: string
): { nextTasks: TaskDefinition[]; becameOverdue: boolean } {
  let becameOverdue = false;
  const nextTasks = tasks.map((t) => {
    if (t.id !== taskId) return t;
    if (t.status === 'submitted' || t.status === 'overdue' || t.status === 'failed') {
      return t;
    }
    becameOverdue = true;
    return { ...t, status: 'overdue' as TaskStatus };
  });
  return { nextTasks, becameOverdue };
}
