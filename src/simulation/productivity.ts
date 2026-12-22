import type { PlayerResources } from '../types/game';

export interface ProductivityBreakdown {
  energyFactor: number;
  focusFactor: number;
  stressFactor: number;
  hungerFactor: number;
  efficiency: number;
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function calculateProductivity(
  resources: Pick<PlayerResources, 'energy' | 'focus' | 'stress' | 'hunger'>
): ProductivityBreakdown {
  const energy = clamp(resources.energy, 0, 100);
  const focus = clamp(resources.focus, 0, 100);
  const stress = clamp(resources.stress, 0, 100);
  const hunger = clamp(resources.hunger, 0, 100);

  const energyFactor = 0.4 + 0.6 * (energy / 100);
  const focusFactor = 0.4 + 0.6 * (focus / 100);
  const stressFactor = 1 - 0.5 * (stress / 100);
  const hungerFactor = 1 - 0.3 * (hunger / 100);

  const raw = energyFactor * focusFactor * stressFactor * hungerFactor;
  const efficiency = clamp(raw, 0.2, 1.0);

  return {
    energyFactor,
    focusFactor,
    stressFactor,
    hungerFactor,
    efficiency,
  };
}

export function calculateActualProgress(
  baseProgress: number,
  resources: Pick<PlayerResources, 'energy' | 'focus' | 'stress' | 'hunger'>,
  bonusMultiplier = 1
): number {
  if (baseProgress <= 0) return 0;
  const { efficiency } = calculateProductivity(resources);
  return Math.max(1, Math.round(baseProgress * efficiency * bonusMultiplier));
}
