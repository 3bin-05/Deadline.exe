import type { DifficultyMode, PlayerResources } from '../types/game';
import { INITIAL_RESOURCES } from '../game/systems/ResourceSystem';

export interface DifficultyConfig {
  id: DifficultyMode;
  label: string;
  startingMoney: number;
  startingStress: number;
  drainMultiplier: number;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyMode, DifficultyConfig> = {
  relaxed: {
    id: 'relaxed',
    label: 'Relaxed',
    startingMoney: 650,
    startingStress: 15,
    drainMultiplier: 0.8,
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    startingMoney: 500,
    startingStress: 20,
    drainMultiplier: 1.0,
  },
  crunch: {
    id: 'crunch',
    label: 'Crunch',
    startingMoney: 380,
    startingStress: 28,
    drainMultiplier: 1.2,
  },
};

export function createStartingResources(difficulty: DifficultyMode): PlayerResources {
  const cfg = DIFFICULTY_CONFIGS[difficulty];
  return {
    ...INITIAL_RESOURCES,
    money: cfg.startingMoney,
    stress: cfg.startingStress,
  };
}
