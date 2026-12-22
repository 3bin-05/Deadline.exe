import { create } from 'zustand';
import type { SceneId } from '../types/game';

export interface InteractPromptData {
  objectId: string;
  label: string;
  actionHint: string;
}

interface GameUiSlice {
  currentScene: SceneId;
  inputBlocked: boolean;
  interactPrompt: InteractPromptData | null;
  statusBanner: string | null;
  touchControlsEnabled: boolean;
  setCurrentScene: (scene: SceneId) => void;
  setInputBlocked: (blocked: boolean) => void;
  setInteractPrompt: (prompt: InteractPromptData | null) => void;
  setStatusBanner: (banner: string | null) => void;
  setTouchControlsEnabled: (enabled: boolean) => void;
}

const isCoarsePointer =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

export const useGameStore = create<GameUiSlice>((set) => ({
  currentScene: 'bedroom',
  inputBlocked: false,
  interactPrompt: null,
  statusBanner: null,
  touchControlsEnabled: isCoarsePointer,
  setCurrentScene: (currentScene) => set({ currentScene }),
  setInputBlocked: (inputBlocked) => set({ inputBlocked }),
  setInteractPrompt: (interactPrompt) => set({ interactPrompt }),
  setStatusBanner: (statusBanner) => set({ statusBanner }),
  setTouchControlsEnabled: (touchControlsEnabled) => set({ touchControlsEnabled }),
}));
