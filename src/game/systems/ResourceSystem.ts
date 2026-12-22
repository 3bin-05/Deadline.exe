import { clamp } from '../../simulation/productivity';
import type { PlayerResources, ResourceDelta } from '../../types/game';

export const INITIAL_RESOURCES: PlayerResources = {
  energy: 85,
  focus: 75,
  stress: 20,
  hunger: 20,
  money: 500,
  academicPrep: 10,
  projectProgress: 10,
  assignmentProgress: 10,
  classesAttended: 0,
  classesScheduled: 0,
};

export function clampResources(res: PlayerResources): PlayerResources {
  return {
    energy: clamp(Math.round(res.energy), 0, 100),
    focus: clamp(Math.round(res.focus), 0, 100),
    stress: clamp(Math.round(res.stress), 0, 100),
    hunger: clamp(Math.round(res.hunger), 0, 100),
    money: Math.max(0, Math.round(res.money)),
    academicPrep: clamp(Math.round(res.academicPrep), 0, 100),
    projectProgress: clamp(Math.round(res.projectProgress), 0, 100),
    assignmentProgress: clamp(Math.round(res.assignmentProgress), 0, 100),
    classesAttended: Math.max(0, Math.round(res.classesAttended)),
    classesScheduled: Math.max(0, Math.round(res.classesScheduled)),
  };
}

export function canAffordDelta(current: PlayerResources, delta: ResourceDelta): boolean {
  if (delta.money !== undefined && delta.money < 0) {
    return current.money + delta.money >= 0;
  }
  return true;
}

export function applyResourceDelta(
  current: PlayerResources,
  delta: ResourceDelta
): { next: PlayerResources; ok: boolean; error?: string } {
  if (!canAffordDelta(current, delta)) {
    return { next: current, ok: false, error: 'Insufficient funds for this action.' };
  }

  const next = clampResources({
    ...current,
    energy: current.energy + (delta.energy ?? 0),
    focus: current.focus + (delta.focus ?? 0),
    stress: current.stress + (delta.stress ?? 0),
    hunger: current.hunger + (delta.hunger ?? 0),
    money: current.money + (delta.money ?? 0),
    academicPrep: current.academicPrep + (delta.academicPrep ?? 0),
    projectProgress: current.projectProgress + (delta.projectProgress ?? 0),
    assignmentProgress: current.assignmentProgress + (delta.assignmentProgress ?? 0),
  });

  return { next, ok: true };
}

export function computeWellBeingScore(res: PlayerResources): number {
  const energyPart = res.energy * 0.4;
  const stressPart = (100 - res.stress) * 0.35;
  const hungerPart = (100 - res.hunger) * 0.25;
  return clamp(Math.round(energyPart + stressPart + hungerPart), 0, 100);
}

export function applyPassiveTimeDrain(
  current: PlayerResources,
  elapsedMinutes: number,
  isSleeping = false
): PlayerResources {
  if (elapsedMinutes <= 0) return current;
  const hours = elapsedMinutes / 60;
  const hungerRate = isSleeping ? 2.0 : 3.2;
  const hungerGain = hours * hungerRate;
  const focusDecay = isSleeping ? 0 : hours * 1.5;
  const extraStress = current.hunger >= 75 && !isSleeping ? hours * 3.0 : 0;
  const extraEnergyLoss = current.hunger >= 80 && !isSleeping ? hours * 3.0 : 0;

  return clampResources({
    ...current,
    hunger: current.hunger + hungerGain,
    focus: current.focus - focusDecay,
    stress: current.stress + extraStress,
    energy: current.energy - extraEnergyLoss,
  });
}
