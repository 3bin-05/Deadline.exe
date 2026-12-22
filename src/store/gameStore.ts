import { create } from 'zustand';
import { gameBus } from '../game/bridge/eventBus';
import { executeActivitySimulation } from '../game/systems/ActivitySystem';
import {
  applyPassiveTimeDrain,
  applyResourceDelta,
  computeWellBeingScore,
  INITIAL_RESOURCES,
} from '../game/systems/ResourceSystem';
import { GameScheduler } from '../game/systems/Scheduler';
import {
  createInitialTasks,
  resolveOverdueTask,
  submitTask,
  syncTasksWithResources,
  type TaskDefinition,
} from '../game/systems/TaskSystem';
import { CAMPAIGN_START_MINUTES, deriveGameTime } from '../game/systems/TimeSystem';
import {
  computeCampaignScore,
  evaluateEnding,
  type EndingResult,
  type ScoreBreakdown,
} from '../simulation/scoring';
import type {
  AccessibilitySettings,
  AudioSettings,
  CampaignMode,
  DifficultyMode,
  GameScreen,
  PlayerResources,
  SceneId,
} from '../types/game';

export interface InteractPromptData {
  objectId: string;
  label: string;
  actionHint: string;
}

export interface ActivityModalRequest {
  title: string;
  activityIds: string[];
  submittableTaskIds?: string[];
}

export interface CampaignSummary {
  score: ScoreBreakdown;
  ending: EndingResult;
  decisions: string[];
}

function buildInitialScheduler(mode: CampaignMode, tasks: TaskDefinition[]): GameScheduler {
  const scheduler = new GameScheduler();
  for (const t of tasks) {
    scheduler.schedule(
      `deadline_${t.id}`,
      t.deadlineMinutes,
      { kind: 'TASK_DEADLINE', refId: t.id, label: t.name },
      5
    );
  }
  if (mode === 'one_day_demo') {
    scheduler.schedule(
      'class_d1_am',
      9 * 60,
      { kind: 'CLASS_START', refId: 'lecture_1', label: 'Morning Lecture' },
      1
    );
    scheduler.schedule(
      'class_d1_am_end',
      10 * 60,
      { kind: 'CLASS_END', refId: 'lecture_1', label: 'Morning Lecture' },
      2
    );
    scheduler.schedule(
      'campaign_end',
      22 * 60,
      { kind: 'CAMPAIGN_END', refId: 'demo_end', label: 'Day 1 Finale' },
      10
    );
  } else {
    const classSlots = [
      { id: 'd1_am', start: 9 * 60, end: 10 * 60, label: 'Day 1 Morning Lecture' },
      { id: 'd1_pm', start: 14 * 60, end: 15 * 60, label: 'Day 1 Systems Lab' },
      { id: 'd2_am', start: 1440 + 9 * 60, end: 1440 + 10 * 60, label: 'Day 2 Morning Lecture' },
      { id: 'd2_pm', start: 1440 + 14 * 60, end: 1440 + 15 * 60, label: 'Day 2 Project Review' },
      { id: 'd3_am', start: 2880 + 9 * 60, end: 2880 + 10 * 60, label: 'Day 3 Revision Class' },
    ];
    for (const slot of classSlots) {
      scheduler.schedule(
        `class_start_${slot.id}`,
        slot.start,
        { kind: 'CLASS_START', refId: slot.id, label: slot.label },
        1
      );
      scheduler.schedule(
        `class_end_${slot.id}`,
        slot.end,
        { kind: 'CLASS_END', refId: slot.id, label: slot.label },
        2
      );
    }
    scheduler.schedule(
      'exam_start',
      2880 + 10 * 60,
      { kind: 'EXAM_WINDOW_START', refId: 'task_exam', label: 'Final Exam Opens' },
      3
    );
    scheduler.schedule(
      'campaign_end',
      2880 + 21 * 60,
      { kind: 'CAMPAIGN_END', refId: 'campaign_end', label: 'Semester Crunch Complete' },
      10
    );
  }
  return scheduler;
}

export interface GameStoreState {
  screen: GameScreen;
  campaignMode: CampaignMode;
  difficulty: DifficultyMode;
  currentScene: SceneId;
  totalMinutes: number;
  minutesPerRealSecond: number;
  resources: PlayerResources;
  tasks: TaskDefinition[];
  scheduler: GameScheduler;
  activeLectureId: string | null;
  attendedLectureIds: string[];
  cooldowns: Record<string, number>;
  focusModeEnabled: boolean;
  wellBeingWeightedSum: number;
  wellBeingTrackedMinutes: number;
  delegatedCount: number;
  plannedAheadFlags: number;
  decisions: string[];
  bestScore: number;
  unlockedEndings: string[];
  campaignSummary: CampaignSummary | null;

  // UI & Interaction overlays
  inputBlocked: boolean;
  interactPrompt: InteractPromptData | null;
  statusBanner: string | null;
  activeActivityModal: ActivityModalRequest | null;
  journalOpen: boolean;
  touchControlsEnabled: boolean;

  // Settings
  accessibility: AccessibilitySettings;
  audio: AudioSettings;

  // Actions
  setCurrentScene: (scene: SceneId) => void;
  setInputBlocked: (blocked: boolean) => void;
  setInteractPrompt: (prompt: InteractPromptData | null) => void;
  setStatusBanner: (banner: string | null) => void;
  openActivityModal: (req: ActivityModalRequest) => void;
  closeActivityModal: () => void;
  openJournal: () => void;
  closeJournal: () => void;
  toggleJournal: () => void;
  setTouchControlsEnabled: (enabled: boolean) => void;
  togglePause: () => void;
  setPaused: (paused: boolean) => void;
  advanceTime: (deltaMinutes: number, applyPassiveDrain?: boolean) => void;
  runActivity: (activityId: string, bonusMultiplier?: number) => { ok: boolean; summary: string };
  submitTaskById: (taskId: string) => { ok: boolean; reason?: string };
  toggleFocusMode: () => void;
  finishCampaign: () => void;
  resetCampaign: (mode?: CampaignMode, difficulty?: DifficultyMode) => void;
}

const isCoarsePointer =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

const initialTasks = createInitialTasks('three_day');
const initialScheduler = buildInitialScheduler('three_day', initialTasks);

function processScheduledQueue(
  scheduler: GameScheduler,
  upToMinutes: number,
  tasks: TaskDefinition[],
  resources: PlayerResources,
  activeLectureId: string | null
): {
  nextTasks: TaskDefinition[];
  nextResources: PlayerResources;
  nextActiveLectureId: string | null;
  banner: string | null;
  shouldEndCampaign: boolean;
} {
  let nextTasks = tasks;
  let nextResources = resources;
  let nextActiveLectureId = activeLectureId;
  let banner: string | null = null;
  let shouldEndCampaign = false;

  const due = scheduler.drainDue(upToMinutes);
  for (const item of due) {
    const p = item.payload;
    if (p.kind === 'CLASS_START') {
      nextActiveLectureId = p.refId;
      nextResources = { ...nextResources, classesScheduled: nextResources.classesScheduled + 1 };
      banner = `Class started: ${p.label} (Go to Classroom!)`;
    } else if (p.kind === 'CLASS_END') {
      if (nextActiveLectureId === p.refId) {
        nextActiveLectureId = null;
      }
    } else if (p.kind === 'EXAM_WINDOW_START') {
      banner = 'Final Exam is now open in the Classroom (10:00 AM - 01:00 PM)!';
    } else if (p.kind === 'TASK_DEADLINE') {
      const res = resolveOverdueTask(nextTasks, p.refId);
      nextTasks = res.nextTasks;
      if (res.becameOverdue) {
        nextResources = applyResourceDelta(nextResources, { stress: 12 }).next;
        banner = `DEADLINE MISSED: ${p.label} is now overdue!`;
        gameBus.emit('DEADLINE_REACHED', { taskId: p.refId, outcome: 'overdue' });
      }
    } else if (p.kind === 'CAMPAIGN_END') {
      shouldEndCampaign = true;
    }
  }

  return {
    nextTasks,
    nextResources,
    nextActiveLectureId,
    banner,
    shouldEndCampaign,
  };
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: 'playing',
  campaignMode: 'three_day',
  difficulty: 'balanced',
  currentScene: 'bedroom',
  totalMinutes: CAMPAIGN_START_MINUTES,
  minutesPerRealSecond: 1,
  resources: { ...INITIAL_RESOURCES },
  tasks: initialTasks,
  scheduler: initialScheduler,
  activeLectureId: null,
  attendedLectureIds: [],
  cooldowns: {},
  focusModeEnabled: false,
  wellBeingWeightedSum: computeWellBeingScore(INITIAL_RESOURCES),
  wellBeingTrackedMinutes: 1,
  delegatedCount: 0,
  plannedAheadFlags: 0,
  decisions: [],
  bestScore: 0,
  unlockedEndings: [],
  campaignSummary: null,

  inputBlocked: false,
  interactPrompt: null,
  statusBanner: null,
  activeActivityModal: null,
  journalOpen: false,
  touchControlsEnabled: isCoarsePointer,

  accessibility: {
    reducedMotion: false,
    reducedParticles: false,
    disableTypewriter: false,
    highContrastHud: false,
    graphicsQuality: 'medium',
  },
  audio: {
    musicVolume: 0.45,
    sfxVolume: 0.7,
    muted: false,
  },

  setCurrentScene: (currentScene) => set({ currentScene }),
  setInputBlocked: (inputBlocked) => set({ inputBlocked }),
  setInteractPrompt: (interactPrompt) => set({ interactPrompt }),
  setStatusBanner: (statusBanner) => set({ statusBanner }),

  openActivityModal: (req) =>
    set({
      activeActivityModal: req,
      journalOpen: false,
      inputBlocked: true,
    }),

  closeActivityModal: () =>
    set({
      activeActivityModal: null,
      inputBlocked: get().screen !== 'playing' || get().journalOpen,
    }),

  openJournal: () =>
    set({
      journalOpen: true,
      activeActivityModal: null,
      inputBlocked: true,
    }),

  closeJournal: () =>
    set({
      journalOpen: false,
      inputBlocked: get().screen !== 'playing' || Boolean(get().activeActivityModal),
    }),

  toggleJournal: () => {
    const s = get();
    if (s.screen !== 'playing') return;
    if (s.journalOpen) s.closeJournal();
    else s.openJournal();
  },

  setTouchControlsEnabled: (touchControlsEnabled) => set({ touchControlsEnabled }),

  togglePause: () => {
    const state = get();
    if (state.screen === 'playing') {
      state.setPaused(true);
    } else if (state.screen === 'paused') {
      state.setPaused(false);
    }
  },

  setPaused: (paused) => {
    set((s) => ({
      screen: paused ? 'paused' : 'playing',
      inputBlocked: paused || Boolean(s.activeActivityModal) || s.journalOpen,
    }));
    gameBus.emit('GAME_PAUSED', { paused });
  },

  advanceTime: (deltaMinutes, applyPassiveDrain = true) => {
    if (deltaMinutes <= 0) return;
    const prev = get();
    const prevDay = deriveGameTime(prev.totalMinutes).day;
    const nextMinutes = prev.totalMinutes + deltaMinutes;
    const nextDay = deriveGameTime(nextMinutes).day;

    const drainedResources = applyPassiveDrain
      ? applyPassiveTimeDrain(prev.resources, deltaMinutes, false)
      : prev.resources;

    const scheduled = processScheduledQueue(
      prev.scheduler,
      nextMinutes,
      syncTasksWithResources(prev.tasks, drainedResources),
      drainedResources,
      prev.activeLectureId
    );

    const currentWB = computeWellBeingScore(scheduled.nextResources);

    set({
      totalMinutes: nextMinutes,
      resources: scheduled.nextResources,
      tasks: scheduled.nextTasks,
      activeLectureId: scheduled.nextActiveLectureId,
      statusBanner: scheduled.banner ?? prev.statusBanner,
      wellBeingWeightedSum: prev.wellBeingWeightedSum + currentWB * deltaMinutes,
      wellBeingTrackedMinutes: prev.wellBeingTrackedMinutes + deltaMinutes,
    });

    gameBus.emit('TIME_ADVANCED', {
      previousMinutes: prev.totalMinutes,
      currentMinutes: nextMinutes,
      deltaMinutes,
    });
    if (nextDay > prevDay) {
      gameBus.emit('DAY_CHANGED', { day: nextDay });
    }
    if (scheduled.shouldEndCampaign) {
      get().finishCampaign();
    }
  },

  runActivity: (activityId, bonusMultiplier = 1) => {
    const state = get();
    const result = executeActivitySimulation(
      activityId,
      state.resources,
      state.totalMinutes,
      state.cooldowns,
      bonusMultiplier
    );

    if (!result.ok) {
      const msg = result.reason ?? 'Cannot perform activity.';
      set({ statusBanner: msg });
      return { ok: false, summary: msg };
    }

    const prevDay = deriveGameTime(state.totalMinutes).day;
    const nextMinutes = state.totalMinutes + result.minutesAdvanced;
    const nextDay = deriveGameTime(nextMinutes).day;

    let updatedResources = result.nextResources;
    let nextAttended = state.attendedLectureIds;
    if (
      activityId === 'attend_lecture' &&
      state.activeLectureId &&
      !state.attendedLectureIds.includes(state.activeLectureId)
    ) {
      nextAttended = [...state.attendedLectureIds, state.activeLectureId];
      updatedResources = {
        ...updatedResources,
        classesAttended: updatedResources.classesAttended + 1,
      };
    }

    const syncedTasks = syncTasksWithResources(state.tasks, updatedResources);
    const scheduled = processScheduledQueue(
      state.scheduler,
      nextMinutes,
      syncedTasks,
      updatedResources,
      state.activeLectureId
    );

    const nextCooldowns = { ...state.cooldowns };
    if (result.nextCooldownAt !== undefined) {
      nextCooldowns[activityId] = result.nextCooldownAt;
    }

    const wb = computeWellBeingScore(scheduled.nextResources);
    const summary = scheduled.banner ?? `Completed (${result.minutesAdvanced}m).`;

    set({
      totalMinutes: nextMinutes,
      resources: scheduled.nextResources,
      tasks: scheduled.nextTasks,
      activeLectureId: scheduled.nextActiveLectureId,
      attendedLectureIds: nextAttended,
      cooldowns: nextCooldowns,
      activeActivityModal: null,
      inputBlocked: false,
      statusBanner: summary,
      wellBeingWeightedSum: state.wellBeingWeightedSum + wb * result.minutesAdvanced,
      wellBeingTrackedMinutes: state.wellBeingTrackedMinutes + result.minutesAdvanced,
    });

    gameBus.emit('TIME_ADVANCED', {
      previousMinutes: state.totalMinutes,
      currentMinutes: nextMinutes,
      deltaMinutes: result.minutesAdvanced,
    });
    if (nextDay > prevDay) {
      gameBus.emit('DAY_CHANGED', { day: nextDay });
    }
    gameBus.emit('ACTIVITY_COMPLETED', { activityId, summary });

    if (scheduled.shouldEndCampaign) {
      get().finishCampaign();
    }

    return { ok: true, summary };
  },

  submitTaskById: (taskId) => {
    const state = get();
    const res = submitTask(state.tasks, taskId, state.totalMinutes, state.currentScene);
    if (!res.ok) {
      set({ statusBanner: res.reason ?? 'Cannot submit task here.' });
      return { ok: false, reason: res.reason };
    }

    const nextResources = applyResourceDelta(state.resources, { stress: -12 }).next;
    const submittedTask = res.nextTasks.find((t) => t.id === taskId);
    const note = submittedTask
      ? `Submitted ${submittedTask.name} at ${deriveGameTime(state.totalMinutes).formattedTime}`
      : `Submitted ${taskId}`;

    set({
      tasks: res.nextTasks,
      resources: nextResources,
      decisions: [...state.decisions, note],
      statusBanner: `Submitted! Stress -12.`,
    });

    gameBus.emit('TASK_SUBMITTED', { taskId });

    // In 1-day demo mode, if all 3 tasks are submitted, allow concluding cleanly or keeping playing
    const allSubmitted = res.nextTasks.every((t) => t.status === 'submitted');
    if (state.campaignMode === 'one_day_demo' && allSubmitted) {
      get().finishCampaign();
    }

    return { ok: true };
  },

  toggleFocusMode: () => set((s) => ({ focusModeEnabled: !s.focusModeEnabled })),

  finishCampaign: () => {
    const state = get();
    const avgWB = state.wellBeingWeightedSum / Math.max(1, state.wellBeingTrackedMinutes);
    const input = {
      resources: state.resources,
      tasks: state.tasks,
      timeWeightedWellBeing: avgWB,
      delegatedCount: state.delegatedCount,
      plannedAheadFlags: state.plannedAheadFlags,
    };
    const score = computeCampaignScore(input);
    const ending = evaluateEnding(input, score);
    const bestScore = Math.max(state.bestScore, score.totalScore);
    const unlockedEndings = state.unlockedEndings.includes(ending.id)
      ? state.unlockedEndings
      : [...state.unlockedEndings, ending.id];

    set({
      screen: 'ended',
      inputBlocked: true,
      activeActivityModal: null,
      journalOpen: false,
      bestScore,
      unlockedEndings,
      campaignSummary: {
        score,
        ending,
        decisions: state.decisions,
      },
    });
    gameBus.emit('GAME_FINISHED', { endingId: ending.id });
  },

  resetCampaign: (mode = 'three_day', difficulty = 'balanced') => {
    const tasks = createInitialTasks(mode);
    const scheduler = buildInitialScheduler(mode, tasks);
    set({
      screen: 'playing',
      campaignMode: mode,
      difficulty,
      currentScene: 'bedroom',
      totalMinutes: CAMPAIGN_START_MINUTES,
      resources: { ...INITIAL_RESOURCES },
      tasks,
      scheduler,
      activeLectureId: null,
      attendedLectureIds: [],
      cooldowns: {},
      focusModeEnabled: false,
      wellBeingWeightedSum: computeWellBeingScore(INITIAL_RESOURCES),
      wellBeingTrackedMinutes: 1,
      delegatedCount: 0,
      plannedAheadFlags: 0,
      decisions: [],
      campaignSummary: null,
      inputBlocked: false,
      interactPrompt: null,
      statusBanner: mode === 'one_day_demo' ? '1-Day Demo Mode started!' : '3-Day Campaign started!',
      activeActivityModal: null,
      journalOpen: false,
    });
    gameBus.emit('CAMPAIGN_RESET', { mode });
  },
}));
