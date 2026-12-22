import { create } from 'zustand';
import { gameBus } from '../game/bridge/eventBus';
import { executeActivitySimulation } from '../game/systems/ActivitySystem';
import {
  applyPassiveTimeDrain,
  computeWellBeingScore,
  INITIAL_RESOURCES,
} from '../game/systems/ResourceSystem';
import { CAMPAIGN_START_MINUTES, deriveGameTime } from '../game/systems/TimeSystem';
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
}

export interface GameStoreState {
  screen: GameScreen;
  campaignMode: CampaignMode;
  difficulty: DifficultyMode;
  currentScene: SceneId;
  totalMinutes: number;
  minutesPerRealSecond: number;
  resources: PlayerResources;
  cooldowns: Record<string, number>;
  focusModeEnabled: boolean;
  wellBeingWeightedSum: number;
  wellBeingTrackedMinutes: number;

  // UI & Interaction overlays
  inputBlocked: boolean;
  interactPrompt: InteractPromptData | null;
  statusBanner: string | null;
  activeActivityModal: ActivityModalRequest | null;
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
  setTouchControlsEnabled: (enabled: boolean) => void;
  togglePause: () => void;
  setPaused: (paused: boolean) => void;
  advanceTime: (deltaMinutes: number, applyPassiveDrain?: boolean) => void;
  runActivity: (activityId: string, bonusMultiplier?: number) => { ok: boolean; summary: string };
  toggleFocusMode: () => void;
  resetCampaign: (mode?: CampaignMode, difficulty?: DifficultyMode) => void;
}

const isCoarsePointer =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: 'playing',
  campaignMode: 'three_day',
  difficulty: 'balanced',
  currentScene: 'bedroom',
  totalMinutes: CAMPAIGN_START_MINUTES,
  minutesPerRealSecond: 1,
  resources: { ...INITIAL_RESOURCES },
  cooldowns: {},
  focusModeEnabled: false,
  wellBeingWeightedSum: computeWellBeingScore(INITIAL_RESOURCES) * 1,
  wellBeingTrackedMinutes: 1,

  inputBlocked: false,
  interactPrompt: null,
  statusBanner: null,
  activeActivityModal: null,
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
      inputBlocked: true,
    }),

  closeActivityModal: () =>
    set({
      activeActivityModal: null,
      inputBlocked: get().screen !== 'playing',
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
      inputBlocked: paused || Boolean(s.activeActivityModal),
    }));
    gameBus.emit('GAME_PAUSED', { paused });
  },

  advanceTime: (deltaMinutes, applyPassiveDrain = true) => {
    if (deltaMinutes <= 0) return;
    const prev = get();
    const prevDay = deriveGameTime(prev.totalMinutes).day;
    const nextMinutes = prev.totalMinutes + deltaMinutes;
    const nextDay = deriveGameTime(nextMinutes).day;

    const nextResources = applyPassiveDrain
      ? applyPassiveTimeDrain(prev.resources, deltaMinutes, false)
      : prev.resources;

    const currentWB = computeWellBeingScore(nextResources);

    set({
      totalMinutes: nextMinutes,
      resources: nextResources,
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

    const nextCooldowns = { ...state.cooldowns };
    if (result.nextCooldownAt !== undefined) {
      nextCooldowns[activityId] = result.nextCooldownAt;
    }

    const wb = computeWellBeingScore(result.nextResources);

    set({
      totalMinutes: nextMinutes,
      resources: result.nextResources,
      cooldowns: nextCooldowns,
      activeActivityModal: null,
      inputBlocked: false,
      wellBeingWeightedSum: state.wellBeingWeightedSum + wb * result.minutesAdvanced,
      wellBeingTrackedMinutes: state.wellBeingTrackedMinutes + result.minutesAdvanced,
    });

    const summary = `Completed (${result.minutesAdvanced}m).`;
    set({ statusBanner: summary });

    gameBus.emit('TIME_ADVANCED', {
      previousMinutes: state.totalMinutes,
      currentMinutes: nextMinutes,
      deltaMinutes: result.minutesAdvanced,
    });
    if (nextDay > prevDay) {
      gameBus.emit('DAY_CHANGED', { day: nextDay });
    }
    gameBus.emit('ACTIVITY_COMPLETED', { activityId, summary });

    return { ok: true, summary };
  },

  toggleFocusMode: () => set((s) => ({ focusModeEnabled: !s.focusModeEnabled })),

  resetCampaign: (mode = 'three_day', difficulty = 'balanced') =>
    set({
      screen: 'playing',
      campaignMode: mode,
      difficulty,
      currentScene: 'bedroom',
      totalMinutes: CAMPAIGN_START_MINUTES,
      resources: { ...INITIAL_RESOURCES },
      cooldowns: {},
      focusModeEnabled: false,
      wellBeingWeightedSum: computeWellBeingScore(INITIAL_RESOURCES),
      wellBeingTrackedMinutes: 1,
      inputBlocked: false,
      interactPrompt: null,
      statusBanner: null,
      activeActivityModal: null,
    }),
}));
