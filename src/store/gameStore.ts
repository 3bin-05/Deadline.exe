import { create } from 'zustand';
import { SeededRandom } from '../game/algorithms/seededRandom';
import { gameBus } from '../game/bridge/eventBus';
import { executeActivitySimulation } from '../game/systems/ActivitySystem';
import {
  evaluateRandomEventTrigger,
  getEventById,
  type ProceduralEventDefinition,
} from '../game/systems/EventSystem';
import { buildNPCDialogue, type NPCDialogueSession } from '../game/systems/NPCSystem';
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
  clearSaveInStorage,
  hasValidSaveInStorage,
  loadMetaProgress,
  readSaveFromStorage,
  saveMetaProgress,
  scheduleDebouncedSave,
  writeSaveToStorage,
} from '../persistence/saveManager';
import { SAVE_SCHEMA_VERSION, type SaveFilePayload } from '../schemas/saveSchema';
import { clamp } from '../simulation/productivity';
import { createStartingResources, DIFFICULTY_CONFIGS } from '../simulation/rules';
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
  theme?: 'default' | 'book' | 'laptop';
}

export interface PhoneNotification {
  id: string;
  sender: string;
  text: string;
  timestamp: number;
  critical: boolean;
}

export interface CampaignSummary {
  score: ScoreBreakdown;
  ending: EndingResult;
  decisions: string[];
}

function createInitialNotifications(): PhoneNotification[] {
  return [
    {
      id: 'notif_nair',
      sender: 'Prof. Nair',
      text: 'Reminder: Algorithms & Systems Assignment is due Day 2 at 06:00 PM. Morning lecture starts at 09:00 AM.',
      timestamp: CAMPAIGN_START_MINUTES,
      critical: true,
    },
    {
      id: 'notif_arjun',
      sender: 'Arjun',
      text: 'Hey! Group project sprint needs steady commits before Day 3 06:00 PM. Ping me in Team tab if you want me to take a module.',
      timestamp: CAMPAIGN_START_MINUTES,
      critical: false,
    },
    {
      id: 'notif_exam',
      sender: 'Exam Cell',
      text: 'End-Semester Theory Exam is scheduled Day 3, 10:00 AM – 01:00 PM in Classroom Hall.',
      timestamp: CAMPAIGN_START_MINUTES,
      critical: true,
    },
  ];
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
    scheduler.schedule(
      'morning_intro_evt',
      CAMPAIGN_START_MINUTES + 10,
      { kind: 'DELAYED_EVENT', refId: 'evt_morning_intro', label: 'Morning Brief' },
      1
    );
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
  campaignSeed: number;
  rngState: number;
  currentScene: SceneId;
  playerPosition?: { x: number; y: number };
  totalMinutes: number;
  minutesPerRealSecond: number;
  resources: PlayerResources;
  tasks: TaskDefinition[];
  scheduler: GameScheduler;
  activeLectureId: string | null;
  attendedLectureIds: string[];
  cooldowns: Record<string, number>;
  eventCooldowns: Record<string, number>;
  eventCounts: Record<string, number>;
  eventHistory: Array<{ eventId: string; choiceId: string; timestamp: number }>;
  lastEventTriggeredAt: number;
  storyFlags: string[];
  relationships: Record<string, number>;
  phoneNotifications: PhoneNotification[];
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
  activeEvent: ProceduralEventDefinition | null;
  activeDialogue: NPCDialogueSession | null;
  dialogueReply: string | null;
  journalOpen: boolean;
  phoneOpen: boolean;
  settingsOpen: boolean;
  hasSavedGame: boolean;
  touchControlsEnabled: boolean;

  // Settings
  accessibility: AccessibilitySettings;
  audio: AudioSettings;

  // Actions
  setCurrentScene: (scene: SceneId) => void;
  setPlayerPosition: (pos: { x: number; y: number }) => void;
  setInputBlocked: (blocked: boolean) => void;
  setInteractPrompt: (prompt: InteractPromptData | null) => void;
  setStatusBanner: (banner: string | null) => void;
  openActivityModal: (req: ActivityModalRequest) => void;
  closeActivityModal: () => void;
  openNPCDialogue: (npcId: string) => void;
  chooseNPCOption: (optionId: string) => void;
  closeDialogue: () => void;
  openJournal: () => void;
  closeJournal: () => void;
  toggleJournal: () => void;
  openPhone: () => void;
  closePhone: () => void;
  togglePhone: () => void;
  openSettings: () => void;
  closeSettings: () => void;
  updateAudioSettings: (patch: Partial<AudioSettings>) => void;
  updateAccessibilitySettings: (patch: Partial<AccessibilitySettings>) => void;
  saveCurrentGame: (manual?: boolean) => boolean;
  continueSavedGame: () => boolean;
  returnToMainMenu: () => void;
  setTouchControlsEnabled: (enabled: boolean) => void;
  togglePause: () => void;
  setPaused: (paused: boolean) => void;
  advanceTime: (deltaMinutes: number, applyPassiveDrain?: boolean) => void;
  runActivity: (activityId: string, bonusMultiplier?: number) => { ok: boolean; summary: string };
  submitTaskById: (taskId: string) => { ok: boolean; reason?: string };
  maybeTriggerRandomEvent: (baseChance?: number) => ProceduralEventDefinition | null;
  triggerEventById: (eventId: string) => boolean;
  resolveActiveEvent: (choiceId: string) => void;
  delegateProjectWork: () => boolean;
  toggleFocusMode: () => void;
  finishCampaign: () => void;
  resetCampaign: (mode?: CampaignMode, difficulty?: DifficultyMode, seed?: number) => void;
}

const isCoarsePointer =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

const DEFAULT_SEED = 20261222;
const initialRng = new SeededRandom(DEFAULT_SEED);
const initialTasks = createInitialTasks('three_day');
const initialScheduler = buildInitialScheduler('three_day', initialTasks);
const loadedMeta = loadMetaProgress();

function buildSavePayload(state: GameStoreState): SaveFilePayload {
  return {
    version: SAVE_SCHEMA_VERSION,
    savedAt: Date.now(),
    campaignMode: state.campaignMode,
    difficulty: state.difficulty,
    campaignSeed: state.campaignSeed,
    rngState: state.rngState,
    totalMinutes: state.totalMinutes,
    currentScene: state.currentScene,
    playerPosition: state.playerPosition,
    resources: state.resources,
    tasks: state.tasks,
    scheduledEvents: state.scheduler.serialize(),
    activeLectureId: state.activeLectureId,
    attendedLectureIds: state.attendedLectureIds,
    cooldowns: state.cooldowns,
    eventCooldowns: state.eventCooldowns,
    eventCounts: state.eventCounts,
    eventHistory: state.eventHistory,
    lastEventTriggeredAt: state.lastEventTriggeredAt,
    storyFlags: state.storyFlags,
    relationships: state.relationships,
    phoneNotifications: state.phoneNotifications,
    focusModeEnabled: state.focusModeEnabled,
    wellBeingWeightedSum: state.wellBeingWeightedSum,
    wellBeingTrackedMinutes: state.wellBeingTrackedMinutes,
    delegatedCount: state.delegatedCount,
    plannedAheadFlags: state.plannedAheadFlags,
    decisions: state.decisions,
  };
}

function persistMeta(state: GameStoreState): void {
  saveMetaProgress({
    bestScore: state.bestScore,
    unlockedEndings: state.unlockedEndings,
    audio: state.audio,
    accessibility: state.accessibility,
  });
}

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
  delayedEventIds: string[];
  notifications: PhoneNotification[];
  shouldEndCampaign: boolean;
} {
  let nextTasks = tasks;
  let nextResources = resources;
  let nextActiveLectureId = activeLectureId;
  let banner: string | null = null;
  const delayedEventIds: string[] = [];
  const notifications: PhoneNotification[] = [];
  let shouldEndCampaign = false;

  const due = scheduler.drainDue(upToMinutes);
  for (const item of due) {
    const p = item.payload;
    if (p.kind === 'CLASS_START') {
      nextActiveLectureId = p.refId;
      nextResources = { ...nextResources, classesScheduled: nextResources.classesScheduled + 1 };
      banner = `Class started: ${p.label} (Go to Classroom!)`;
      notifications.push({
        id: `n_${item.id}_${upToMinutes}`,
        sender: 'Timetable',
        text: `${p.label} is starting now in Classroom Hall.`,
        timestamp: item.executeAt,
        critical: false,
      });
    } else if (p.kind === 'CLASS_END') {
      if (nextActiveLectureId === p.refId) {
        nextActiveLectureId = null;
      }
    } else if (p.kind === 'EXAM_WINDOW_START') {
      banner = 'Final Exam is now open in the Classroom (10:00 AM - 01:00 PM)!';
      notifications.push({
        id: `n_exam_${upToMinutes}`,
        sender: 'Exam Cell',
        text: 'Final Examination hall is open! Head to Classroom Hall.',
        timestamp: item.executeAt,
        critical: true,
      });
    } else if (p.kind === 'DELAYED_EVENT') {
      delayedEventIds.push(p.refId);
    } else if (p.kind === 'TASK_DEADLINE') {
      const res = resolveOverdueTask(nextTasks, p.refId);
      nextTasks = res.nextTasks;
      if (res.becameOverdue) {
        nextResources = applyResourceDelta(nextResources, { stress: 12 }).next;
        banner = `DEADLINE MISSED: ${p.label} is now overdue!`;
        notifications.push({
          id: `n_due_${p.refId}_${upToMinutes}`,
          sender: 'Academic Portal',
          text: `DEADLINE PASSED: ${p.label} is now marked overdue!`,
          timestamp: item.executeAt,
          critical: true,
        });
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
    delayedEventIds,
    notifications,
    shouldEndCampaign,
  };
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: 'menu',
  campaignMode: 'three_day',
  difficulty: 'balanced',
  campaignSeed: DEFAULT_SEED,
  rngState: initialRng.getState(),
  currentScene: 'bedroom',
  totalMinutes: CAMPAIGN_START_MINUTES,
  minutesPerRealSecond: 1,
  resources: { ...INITIAL_RESOURCES },
  tasks: initialTasks,
  scheduler: initialScheduler,
  activeLectureId: null,
  attendedLectureIds: [],
  cooldowns: {},
  eventCooldowns: {},
  eventCounts: {},
  eventHistory: [],
  lastEventTriggeredAt: CAMPAIGN_START_MINUTES - 30,
  storyFlags: [],
  relationships: { arjun: 60, maya: 55, rahul: 60, nair: 50, manager: 55 },
  phoneNotifications: createInitialNotifications(),
  focusModeEnabled: false,
  wellBeingWeightedSum: computeWellBeingScore(INITIAL_RESOURCES),
  wellBeingTrackedMinutes: 1,
  delegatedCount: 0,
  plannedAheadFlags: 0,
  decisions: [],
  bestScore: loadedMeta?.bestScore ?? 0,
  unlockedEndings: loadedMeta?.unlockedEndings ?? [],
  campaignSummary: null,

  inputBlocked: true,
  interactPrompt: null,
  statusBanner: null,
  activeActivityModal: null,
  activeEvent: null,
  activeDialogue: null,
  dialogueReply: null,
  journalOpen: false,
  phoneOpen: false,
  settingsOpen: false,
  hasSavedGame: hasValidSaveInStorage(),
  touchControlsEnabled: isCoarsePointer,

  accessibility: loadedMeta?.accessibility ?? {
    reducedMotion: false,
    reducedParticles: false,
    disableTypewriter: false,
    highContrastHud: false,
    graphicsQuality: 'medium',
  },
  audio: loadedMeta?.audio ?? {
    musicVolume: 0.45,
    sfxVolume: 0.7,
    muted: false,
  },

  setCurrentScene: (currentScene) => {
    set({ currentScene });
    if (get().screen === 'playing') {
      scheduleDebouncedSave(() => buildSavePayload(get()), 400);
    }
  },
  setPlayerPosition: (playerPosition) => set({ playerPosition }),
  setInputBlocked: (inputBlocked) => set({ inputBlocked }),
  setInteractPrompt: (interactPrompt) => set({ interactPrompt }),
  setStatusBanner: (statusBanner) => set({ statusBanner }),

  openActivityModal: (req) =>
    set({
      activeActivityModal: req,
      activeDialogue: null,
      dialogueReply: null,
      journalOpen: false,
      phoneOpen: false,
      inputBlocked: true,
    }),

  closeActivityModal: () => {
    const s = get();
    set({
      activeActivityModal: null,
      inputBlocked:
        s.screen !== 'playing' ||
        s.journalOpen ||
        s.phoneOpen ||
        Boolean(s.activeEvent) ||
        Boolean(s.activeDialogue),
    });
  },

  openNPCDialogue: (npcId) => {
    const s = get();
    const rapport = s.relationships[npcId] ?? 50;
    const session = buildNPCDialogue(npcId, rapport, s.currentScene);
    if (!session) return;
    set({
      activeDialogue: session,
      dialogueReply: null,
      activeActivityModal: null,
      journalOpen: false,
      phoneOpen: false,
      inputBlocked: true,
    });
  },

  chooseNPCOption: (optionId) => {
    const state = get();
    const session = state.activeDialogue;
    if (!session) return;
    const opt = session.options.find((o) => o.id === optionId);
    if (!opt) return;

    if (opt.triggerDelegation) {
      const ok = state.delegateProjectWork();
      if (ok) {
        set({
          activeDialogue: session,
          dialogueReply: opt.responseText,
          inputBlocked: true,
        });
      }
      return;
    }

    const nextResources = applyResourceDelta(state.resources, opt.deltas).next;
    const nextMinutes = state.totalMinutes + opt.timeCost;
    const afterTime =
      opt.timeCost > 0 ? applyPassiveTimeDrain(nextResources, opt.timeCost, false) : nextResources;

    const nextCooldowns = { ...state.cooldowns };
    if (opt.cooldownKey && opt.cooldownMinutes) {
      nextCooldowns[opt.cooldownKey] = nextMinutes + opt.cooldownMinutes;
    }

    const nextRelationships = { ...state.relationships };
    if (opt.relationshipDelta) {
      nextRelationships[session.npcId] = clamp(
        (nextRelationships[session.npcId] ?? 50) + opt.relationshipDelta,
        0,
        100
      );
    }

    const syncedTasks = syncTasksWithResources(state.tasks, afterTime);
    const scheduled = processScheduledQueue(
      state.scheduler,
      nextMinutes,
      syncedTasks,
      afterTime,
      state.activeLectureId
    );
    const wb = computeWellBeingScore(scheduled.nextResources);

    set({
      totalMinutes: nextMinutes,
      resources: scheduled.nextResources,
      tasks: scheduled.nextTasks,
      activeLectureId: scheduled.nextActiveLectureId,
      cooldowns: nextCooldowns,
      relationships: nextRelationships,
      dialogueReply: opt.responseText,
      statusBanner: scheduled.banner ?? `${session.npcName}: ${opt.responseText}`,
      wellBeingWeightedSum: state.wellBeingWeightedSum + wb * Math.max(1, opt.timeCost),
      wellBeingTrackedMinutes: state.wellBeingTrackedMinutes + Math.max(1, opt.timeCost),
    });

    if (scheduled.shouldEndCampaign) {
      get().finishCampaign();
    }
  },

  closeDialogue: () => {
    const s = get();
    set({
      activeDialogue: null,
      dialogueReply: null,
      inputBlocked:
        s.screen !== 'playing' ||
        Boolean(s.activeActivityModal) ||
        s.journalOpen ||
        s.phoneOpen ||
        Boolean(s.activeEvent),
    });
  },

  openJournal: () =>
    set({
      journalOpen: true,
      activeActivityModal: null,
      phoneOpen: false,
      inputBlocked: true,
    }),

  closeJournal: () => {
    const s = get();
    set({
      journalOpen: false,
      inputBlocked:
        s.screen !== 'playing' ||
        Boolean(s.activeActivityModal) ||
        s.phoneOpen ||
        Boolean(s.activeEvent),
    });
  },

  toggleJournal: () => {
    const s = get();
    if (s.screen !== 'playing' || s.activeEvent) return;
    if (s.journalOpen) s.closeJournal();
    else s.openJournal();
  },

  openPhone: () =>
    set({
      phoneOpen: true,
      activeActivityModal: null,
      journalOpen: false,
      inputBlocked: true,
    }),

  closePhone: () => {
    const s = get();
    set({
      phoneOpen: false,
      inputBlocked:
        s.screen !== 'playing' ||
        Boolean(s.activeActivityModal) ||
        s.journalOpen ||
        Boolean(s.activeEvent),
    });
  },

  togglePhone: () => {
    const s = get();
    if (s.screen !== 'playing' || s.activeEvent) return;
    if (s.phoneOpen) s.closePhone();
    else s.openPhone();
  },

  openSettings: () => set({ settingsOpen: true, inputBlocked: true }),

  closeSettings: () => {
    const s = get();
    set({
      settingsOpen: false,
      inputBlocked:
        s.screen !== 'playing' ||
        Boolean(s.activeActivityModal) ||
        s.journalOpen ||
        s.phoneOpen ||
        Boolean(s.activeEvent) ||
        Boolean(s.activeDialogue),
    });
  },

  updateAudioSettings: (patch) => {
    set((s) => ({ audio: { ...s.audio, ...patch } }));
    persistMeta(get());
  },

  updateAccessibilitySettings: (patch) => {
    set((s) => ({ accessibility: { ...s.accessibility, ...patch } }));
    persistMeta(get());
  },

  saveCurrentGame: (manual = false) => {
    const state = get();
    if (state.screen === 'ended' || state.screen === 'menu') return false;
    const ok = writeSaveToStorage(buildSavePayload(state));
    if (ok) {
      set({
        hasSavedGame: true,
        statusBanner: manual ? 'Game saved locally!' : state.statusBanner,
      });
    } else if (manual) {
      set({ statusBanner: 'Unable to save to browser storage.' });
    }
    return ok;
  },

  continueSavedGame: () => {
    const { save, recoveredFromBackup } = readSaveFromStorage();
    if (!save) {
      set({ hasSavedGame: false, statusBanner: 'No valid saved run found.' });
      return false;
    }

    const scheduler = new GameScheduler();
    scheduler.restore(save.scheduledEvents);

    set({
      screen: 'playing',
      campaignMode: save.campaignMode,
      difficulty: save.difficulty,
      campaignSeed: save.campaignSeed,
      rngState: save.rngState,
      currentScene: save.currentScene,
      playerPosition: save.playerPosition,
      totalMinutes: save.totalMinutes,
      resources: save.resources,
      tasks: save.tasks,
      scheduler,
      activeLectureId: save.activeLectureId,
      attendedLectureIds: save.attendedLectureIds,
      cooldowns: save.cooldowns,
      eventCooldowns: save.eventCooldowns,
      eventCounts: save.eventCounts,
      eventHistory: save.eventHistory,
      lastEventTriggeredAt: save.lastEventTriggeredAt,
      storyFlags: save.storyFlags,
      relationships: save.relationships,
      phoneNotifications: save.phoneNotifications,
      focusModeEnabled: save.focusModeEnabled,
      wellBeingWeightedSum: save.wellBeingWeightedSum,
      wellBeingTrackedMinutes: save.wellBeingTrackedMinutes,
      delegatedCount: save.delegatedCount,
      plannedAheadFlags: save.plannedAheadFlags,
      decisions: save.decisions,
      campaignSummary: null,
      inputBlocked: false,
      activeActivityModal: null,
      activeEvent: null,
      activeDialogue: null,
      dialogueReply: null,
      journalOpen: false,
      phoneOpen: false,
      settingsOpen: false,
      hasSavedGame: true,
      statusBanner: recoveredFromBackup ? 'Recovered run from backup save!' : 'Saved run loaded.',
    });

    gameBus.emit('LOAD_SAVED_SCENE', {
      scene: save.currentScene,
      x: save.playerPosition?.x,
      y: save.playerPosition?.y,
    });
    return true;
  },

  returnToMainMenu: () =>
    set({
      screen: 'menu',
      inputBlocked: true,
      activeActivityModal: null,
      activeDialogue: null,
      activeEvent: null,
      journalOpen: false,
      phoneOpen: false,
      settingsOpen: false,
    }),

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
      inputBlocked:
        paused ||
        Boolean(s.activeActivityModal) ||
        s.journalOpen ||
        s.phoneOpen ||
        Boolean(s.activeEvent),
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
      phoneNotifications:
        scheduled.notifications.length > 0
          ? [...scheduled.notifications, ...prev.phoneNotifications].slice(0, 30)
          : prev.phoneNotifications,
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
      return;
    }
    if (scheduled.delayedEventIds.length > 0 && !get().activeEvent) {
      get().triggerEventById(scheduled.delayedEventIds[0]!);
    }
  },

  runActivity: (activityId, bonusMultiplier = 1) => {
    const state = get();
    const diffMult = DIFFICULTY_CONFIGS[state.difficulty].drainMultiplier;
    const result = executeActivitySimulation(
      activityId,
      state.resources,
      state.totalMinutes,
      state.cooldowns,
      bonusMultiplier / (diffMult > 1 ? 1.05 : 1)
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
    const syncedTasks = syncTasksWithResources(state.tasks, updatedResources);
    const scheduled = processScheduledQueue(
      state.scheduler,
      nextMinutes,
      syncedTasks,
      updatedResources,
      state.activeLectureId
    );
    const activeOrStartedLecture = state.activeLectureId ?? scheduled.nextActiveLectureId;
    if (
      activityId === 'attend_lecture' &&
      activeOrStartedLecture &&
      !state.attendedLectureIds.includes(activeOrStartedLecture)
    ) {
      nextAttended = [...state.attendedLectureIds, activeOrStartedLecture];
      updatedResources = {
        ...scheduled.nextResources,
        classesAttended: scheduled.nextResources.classesAttended + 1,
      };
    } else {
      updatedResources = scheduled.nextResources;
    }

    const nextCooldowns = { ...state.cooldowns };
    if (result.nextCooldownAt !== undefined) {
      nextCooldowns[activityId] = result.nextCooldownAt;
    }

    const wb = computeWellBeingScore(scheduled.nextResources);
    const summary = scheduled.banner ?? `Completed (${result.minutesAdvanced}m).`;

    set({
      totalMinutes: nextMinutes,
      resources: updatedResources,
      tasks: scheduled.nextTasks,
      activeLectureId: scheduled.nextActiveLectureId,
      attendedLectureIds: nextAttended,
      cooldowns: nextCooldowns,
      activeActivityModal: null,
      inputBlocked: false,
      statusBanner: summary,
      phoneNotifications:
        scheduled.notifications.length > 0
          ? [...scheduled.notifications, ...state.phoneNotifications].slice(0, 30)
          : state.phoneNotifications,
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
      return { ok: true, summary };
    }

    if (scheduled.delayedEventIds.length > 0) {
      get().triggerEventById(scheduled.delayedEventIds[0]!);
    } else if (activityId !== 'sleep_full') {
      get().maybeTriggerRandomEvent(0.38);
    }

    get().saveCurrentGame(false);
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

    const allSubmitted = res.nextTasks.every((t) => t.status === 'submitted');
    if (state.campaignMode === 'one_day_demo' && allSubmitted) {
      get().finishCampaign();
    } else {
      get().saveCurrentGame(false);
    }

    return { ok: true };
  },

  maybeTriggerRandomEvent: (baseChance = 0.36) => {
    const state = get();
    if (state.screen !== 'playing' || state.activeEvent || state.campaignMode === 'one_day_demo') {
      return null;
    }

    const rng = new SeededRandom(state.campaignSeed);
    rng.setState(state.rngState);

    const chosen = evaluateRandomEventTrigger(
      {
        totalMinutes: state.totalMinutes,
        location: state.currentScene,
        resources: state.resources,
        storyFlags: state.storyFlags,
        eventCooldowns: state.eventCooldowns,
        eventCounts: state.eventCounts,
        lastEventTriggeredAt: state.lastEventTriggeredAt,
        focusModeEnabled: state.focusModeEnabled,
        difficulty: state.difficulty,
      },
      rng,
      baseChance
    );

    set({ rngState: rng.getState() });

    if (!chosen) return null;
    get().triggerEventById(chosen.id);
    return chosen;
  },

  triggerEventById: (eventId) => {
    const state = get();
    if (state.activeEvent || state.screen !== 'playing') return false;
    const evt = getEventById(eventId);
    if (!evt) return false;

    const nextCounts = { ...state.eventCounts, [eventId]: (state.eventCounts[eventId] ?? 0) + 1 };
    const nextCooldowns = {
      ...state.eventCooldowns,
      [eventId]: state.totalMinutes + evt.cooldownMinutes,
    };

    set({
      activeEvent: evt,
      inputBlocked: true,
      activeActivityModal: null,
      journalOpen: false,
      phoneOpen: false,
      eventCounts: nextCounts,
      eventCooldowns: nextCooldowns,
      lastEventTriggeredAt: state.totalMinutes,
    });
    gameBus.emit('EVENT_TRIGGERED', { eventId });
    return true;
  },

  resolveActiveEvent: (choiceId) => {
    const state = get();
    const evt = state.activeEvent;
    if (!evt) return;

    const choice = evt.choices.find((c) => c.id === choiceId) ?? evt.choices[0];
    if (!choice) return;

    const afterDelta = applyResourceDelta(state.resources, choice.deltas);
    let nextResources = afterDelta.next;

    let nextFlags = [...state.storyFlags];
    if (choice.setFlags) {
      for (const f of choice.setFlags) {
        if (!nextFlags.includes(f)) nextFlags.push(f);
      }
    }
    if (choice.clearFlags) {
      nextFlags = nextFlags.filter((f) => !choice.clearFlags!.includes(f));
    }

    const nextRelationships = { ...state.relationships };
    if (choice.relationshipDelta) {
      const cur = nextRelationships[choice.relationshipDelta.npcId] ?? 50;
      nextRelationships[choice.relationshipDelta.npcId] = clamp(
        cur + choice.relationshipDelta.delta,
        0,
        100
      );
    }

    if (choice.scheduleFollowUp) {
      const fireAt = state.totalMinutes + choice.scheduleFollowUp.delayMinutes;
      state.scheduler.schedule(
        `follow_${choice.scheduleFollowUp.eventId}_${fireAt}`,
        fireAt,
        {
          kind: 'DELAYED_EVENT',
          refId: choice.scheduleFollowUp.eventId,
          label: choice.scheduleFollowUp.eventId,
        },
        2
      );
    }

    const nextMinutes = state.totalMinutes + choice.timeCost;
    if (choice.timeCost > 0) {
      nextResources = applyPassiveTimeDrain(nextResources, choice.timeCost, false);
    }

    const syncedTasks = syncTasksWithResources(state.tasks, nextResources);
    const scheduled = processScheduledQueue(
      state.scheduler,
      nextMinutes,
      syncedTasks,
      nextResources,
      state.activeLectureId
    );

    const plannedBonus = choice.setFlags?.some((f) => f.startsWith('planned_')) ? 1 : 0;
    const delegatedBonus = choice.setFlags?.some((f) => f.startsWith('delegated_')) ? 1 : 0;
    const nextDecisions = choice.decisionNote
      ? [...state.decisions, choice.decisionNote]
      : state.decisions;

    const wb = computeWellBeingScore(scheduled.nextResources);

    set({
      activeEvent: null,
      inputBlocked: false,
      totalMinutes: nextMinutes,
      resources: scheduled.nextResources,
      tasks: scheduled.nextTasks,
      activeLectureId: scheduled.nextActiveLectureId,
      storyFlags: nextFlags,
      relationships: nextRelationships,
      delegatedCount: state.delegatedCount + delegatedBonus,
      plannedAheadFlags: state.plannedAheadFlags + plannedBonus,
      decisions: nextDecisions,
      eventHistory: [
        ...state.eventHistory.slice(-49),
        { eventId: evt.id, choiceId: choice.id, timestamp: nextMinutes },
      ],
      statusBanner: scheduled.banner ?? `${evt.title}: ${choice.label}`,
      phoneNotifications: [
        {
          id: `n_evt_${evt.id}_${nextMinutes}`,
          sender: evt.speakerId ? evt.speakerId.toUpperCase() : 'Campus Feed',
          text: `${evt.title} — ${choice.label}`,
          timestamp: nextMinutes,
          critical: evt.severity === 'critical',
        },
        ...state.phoneNotifications,
      ].slice(0, 30),
      wellBeingWeightedSum: state.wellBeingWeightedSum + wb * Math.max(1, choice.timeCost),
      wellBeingTrackedMinutes: state.wellBeingTrackedMinutes + Math.max(1, choice.timeCost),
    });

    gameBus.emit('EVENT_RESOLVED', { eventId: evt.id, choiceId: choice.id });
    if (scheduled.shouldEndCampaign) {
      get().finishCampaign();
    } else {
      get().saveCurrentGame(false);
    }
  },

  delegateProjectWork: () => {
    const state = get();
    const readyAt = state.cooldowns.delegate_arjun ?? 0;
    if (state.totalMinutes < readyAt) {
      set({ statusBanner: `Arjun is busy for another ${readyAt - state.totalMinutes}m.` });
      return false;
    }

    const nextResources = applyResourceDelta(state.resources, { energy: -3, stress: -8 }).next;
    const arjunRapport = state.relationships.arjun ?? 60;
    const gain = arjunRapport >= 50 ? 18 : 10;

    state.scheduler.schedule(
      `arjun_help_${state.totalMinutes}`,
      state.totalMinutes + 90,
      { kind: 'DELAYED_EVENT', refId: 'evt_teammate_module_done', label: 'Arjun Module' },
      2
    );

    const nextMinutes = state.totalMinutes + 15;
    set({
      totalMinutes: nextMinutes,
      resources: nextResources,
      delegatedCount: state.delegatedCount + 1,
      cooldowns: { ...state.cooldowns, delegate_arjun: nextMinutes + 240 },
      decisions: [
        ...state.decisions,
        `Coordinated project module with Arjun (+${gain}% incoming).`,
      ],
      phoneOpen: false,
      inputBlocked: false,
      statusBanner: 'Coordinated with Arjun (15m). He will push a module update in 90m!',
    });
    return true;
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

    clearSaveInStorage();
    set({
      screen: 'ended',
      inputBlocked: true,
      activeActivityModal: null,
      activeEvent: null,
      activeDialogue: null,
      dialogueReply: null,
      journalOpen: false,
      phoneOpen: false,
      hasSavedGame: false,
      bestScore,
      unlockedEndings,
      campaignSummary: {
        score,
        ending,
        decisions: state.decisions,
      },
    });
    persistMeta(get());
    gameBus.emit('GAME_FINISHED', { endingId: ending.id });
  },

  resetCampaign: (mode = 'three_day', difficulty = 'balanced', seed = DEFAULT_SEED) => {
    const rng = new SeededRandom(seed);
    const tasks = createInitialTasks(mode);
    const scheduler = buildInitialScheduler(mode, tasks);
    const startingResources = createStartingResources(difficulty);
    set({
      screen: 'playing',
      campaignMode: mode,
      difficulty,
      campaignSeed: seed,
      rngState: rng.getState(),
      currentScene: 'bedroom',
      totalMinutes: CAMPAIGN_START_MINUTES,
      resources: startingResources,
      tasks,
      scheduler,
      activeLectureId: null,
      attendedLectureIds: [],
      cooldowns: {},
      eventCooldowns: {},
      eventCounts: {},
      eventHistory: [],
      lastEventTriggeredAt: CAMPAIGN_START_MINUTES - 30,
      storyFlags: [],
      relationships: { arjun: 60, maya: 55, rahul: 60, nair: 50, manager: 55 },
      phoneNotifications: createInitialNotifications(),
      focusModeEnabled: false,
      wellBeingWeightedSum: computeWellBeingScore(startingResources),
      wellBeingTrackedMinutes: 1,
      delegatedCount: 0,
      plannedAheadFlags: 0,
      decisions: [],
      campaignSummary: null,
      inputBlocked: false,
      interactPrompt: null,
      statusBanner:
        mode === 'one_day_demo' ? '1-Day Demo Mode started!' : '3-Day Campaign started!',
      activeActivityModal: null,
      activeEvent: null,
      activeDialogue: null,
      dialogueReply: null,
      journalOpen: false,
      phoneOpen: false,
      settingsOpen: false,
    });
    gameBus.emit('CAMPAIGN_RESET', { mode });
  },
}));
