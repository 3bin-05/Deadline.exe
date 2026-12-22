import { clamp } from './productivity';
import type { TaskDefinition } from '../game/systems/TaskSystem';
import type { PlayerResources } from '../types/game';

export interface ScoreBreakdown {
  examScore: number;
  projectScore: number;
  assignmentScore: number;
  attendanceScore: number;
  wellBeingScore: number;
  totalScore: number;
}

export interface EndingResult {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  advice: string;
}

export interface EndingEvaluationInput {
  resources: PlayerResources;
  tasks: TaskDefinition[];
  timeWeightedWellBeing: number;
  delegatedCount: number;
  plannedAheadFlags: number;
}

export function computeCampaignScore(input: EndingEvaluationInput): ScoreBreakdown {
  const examTask = input.tasks.find((t) => t.id === 'task_exam');
  const projectTask = input.tasks.find((t) => t.id === 'task_project');
  const assignmentTask = input.tasks.find((t) => t.id === 'task_assignment');

  const examScore =
    examTask?.status === 'submitted'
      ? clamp(input.resources.academicPrep, 25, 100)
      : clamp(Math.round(input.resources.academicPrep * 0.45), 0, 55);

  const projectScore =
    projectTask?.status === 'submitted'
      ? 100
      : clamp(Math.round(input.resources.projectProgress * 0.5), 0, 60);

  const assignmentScore =
    assignmentTask?.status === 'submitted'
      ? 100
      : clamp(Math.round(input.resources.assignmentProgress * 0.5), 0, 60);

  const attendancePct =
    input.resources.classesScheduled > 0
      ? Math.round((input.resources.classesAttended / input.resources.classesScheduled) * 100)
      : 85;
  const attendanceScore = clamp(attendancePct, 0, 100);

  const wellBeingScore = clamp(Math.round(input.timeWeightedWellBeing), 0, 100);

  const totalScore = Math.round(
    examScore * 0.25 +
      projectScore * 0.25 +
      assignmentScore * 0.15 +
      attendanceScore * 0.15 +
      wellBeingScore * 0.2
  );

  return {
    examScore,
    projectScore,
    assignmentScore,
    attendanceScore,
    wellBeingScore,
    totalScore: clamp(totalScore, 0, 100),
  };
}

export function evaluateEnding(input: EndingEvaluationInput, score: ScoreBreakdown): EndingResult {
  const projectDone = input.tasks.find((t) => t.id === 'task_project')?.status === 'submitted';
  const assignmentDone =
    input.tasks.find((t) => t.id === 'task_assignment')?.status === 'submitted';
  const examTask = input.tasks.find((t) => t.id === 'task_exam');
  const projectTask = input.tasks.find((t) => t.id === 'task_project');
  const assignmentTask = input.tasks.find((t) => t.id === 'task_assignment');

  const closeToDeadline = [examTask, projectTask, assignmentTask].some(
    (t) =>
      t?.status === 'submitted' &&
      t.submittedAtMinutes !== undefined &&
      t.deadlineMinutes - t.submittedAtMinutes <= 180
  );

  // Deterministic precedence
  if (
    score.totalScore >= 78 &&
    projectDone &&
    assignmentDone &&
    score.examScore >= 70 &&
    score.wellBeingScore >= 60 &&
    (input.delegatedCount > 0 || input.plannedAheadFlags > 0)
  ) {
    return {
      id: 'strategic_student',
      title: 'The Strategic Student',
      subtitle: 'Planned, delegated, and finished without burning out.',
      summary:
        'You prioritized high-urgency deliverables early, leaned on teammates when needed, and protected your sleep.',
      advice: 'Keep applying this triage rhythm to future crunch weeks.',
    };
  }

  if (
    projectDone &&
    assignmentDone &&
    score.examScore >= 65 &&
    score.attendanceScore >= 75 &&
    score.wellBeingScore >= 58
  ) {
    return {
      id: 'balanced_achiever',
      title: 'The Balanced Achiever',
      subtitle: 'Strong grades, solid attendance, and healthy stamina.',
      summary:
        'You hit every major academic deadline while keeping stress, energy, and meals in check.',
      advice: 'Delegating a module earlier could free even more buffer time for exam revision.',
    };
  }

  if (
    projectDone &&
    assignmentDone &&
    score.examScore >= 55 &&
    (score.wellBeingScore < 42 || (input.resources.energy < 20 && input.resources.stress > 75))
  ) {
    return {
      id: 'burnout_champion',
      title: 'The Burnout Champion',
      subtitle: 'Everything submitted — at the cost of your health.',
      summary:
        'You crossed the finish line on paper, but running on empty turned every late-night hour into an uphill crawl.',
      advice:
        'Try trading one late-night grind session for a full sleep or cafeteria meal to keep efficiency high.',
    };
  }

  if (projectDone && assignmentDone && closeToDeadline && score.totalScore >= 55) {
    return {
      id: 'last_minute_legend',
      title: 'The Last-Minute Legend',
      subtitle: 'Submitted with seconds to spare.',
      summary:
        'Through sheer adrenaline and tight clock-watching, your major deliverables landed right before the buzzer.',
      advice:
        'Starting key modules on Day 1 morning lowers stress and avoids risky deadline bottlenecks.',
    };
  }

  if (score.wellBeingScore >= 45 && (projectDone || assignmentDone || score.examScore >= 50)) {
    return {
      id: 'deadline_survivor',
      title: 'The Deadline Survivor',
      subtitle: 'A few bumps along the way, but still standing.',
      summary:
        'You missed one or more targets under unexpected campus pressure, yet preserved enough balance to bounce back.',
      advice:
        'Use the Library for high-efficiency study and check the Task Journal early to spot tight deadlines.',
    };
  }

  return {
    id: 'overcommitted_student',
    title: 'The Overcommitted Student',
    subtitle: 'Too many plates spinning at once.',
    summary:
      'Piling up responsibilities while fatigued caused cascading delays across your assignments, project, and exam prep.',
    advice:
      'Focus on fewer high-importance deadlines first, eat regularly, and sleep before efficiency drops to 20%.',
  };
}
