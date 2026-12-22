import activitiesRaw from '../../data/activities.json';
import { calculateActualProgress, calculateProductivity } from '../../simulation/productivity';
import type { ActivityDefinition, PlayerResources, ResourceDelta, SceneId } from '../../types/game';
import { applyPassiveTimeDrain, applyResourceDelta } from './ResourceSystem';

const ACTIVITIES = activitiesRaw as ActivityDefinition[];
const ACTIVITY_MAP = new Map<string, ActivityDefinition>(ACTIVITIES.map((a) => [a.id, a]));

export function getActivityById(id: string): ActivityDefinition | undefined {
  return ACTIVITY_MAP.get(id);
}

export function getActivitiesForLocation(location: SceneId): ActivityDefinition[] {
  return ACTIVITIES.filter((a) => a.locations.includes(location));
}

export interface ActivityPreview {
  activity: ActivityDefinition;
  canRun: boolean;
  reason?: string;
  efficiency: number;
  expectedDeltas: ResourceDelta;
}

export function previewActivity(
  activityId: string,
  resources: PlayerResources,
  currentMinutes: number,
  cooldowns: Record<string, number>,
  bonusMultiplier = 1
): ActivityPreview | null {
  const activity = ACTIVITY_MAP.get(activityId);
  if (!activity) return null;

  const { efficiency } = calculateProductivity(resources);
  const expectedDeltas: ResourceDelta = { ...activity.resourceDeltas };

  if (activity.progressRewards) {
    if (activity.progressRewards.academicPrep) {
      expectedDeltas.academicPrep = activity.scaledByEfficiency
        ? calculateActualProgress(activity.progressRewards.academicPrep, resources, bonusMultiplier)
        : activity.progressRewards.academicPrep;
    }
    if (activity.progressRewards.projectProgress) {
      expectedDeltas.projectProgress = activity.scaledByEfficiency
        ? calculateActualProgress(
            activity.progressRewards.projectProgress,
            resources,
            bonusMultiplier
          )
        : activity.progressRewards.projectProgress;
    }
    if (activity.progressRewards.assignmentProgress) {
      expectedDeltas.assignmentProgress = activity.scaledByEfficiency
        ? calculateActualProgress(
            activity.progressRewards.assignmentProgress,
            resources,
            bonusMultiplier
          )
        : activity.progressRewards.assignmentProgress;
    }
  }

  let canRun = true;
  let reason: string | undefined;

  const readyAt = cooldowns[activityId] ?? 0;
  if (currentMinutes < readyAt) {
    canRun = false;
    reason = `Available in ${readyAt - currentMinutes} min.`;
  } else if (activity.minEnergy !== undefined && resources.energy < activity.minEnergy) {
    canRun = false;
    reason = `Too exhausted (requires ${activity.minEnergy} Energy). Rest or eat first.`;
  } else if (activity.minMoney !== undefined && resources.money < activity.minMoney) {
    canRun = false;
    reason = `Insufficient funds (requires ₹${activity.minMoney}).`;
  }

  return {
    activity,
    canRun,
    reason,
    efficiency,
    expectedDeltas,
  };
}

export interface ActivityExecutionResult {
  ok: boolean;
  reason?: string;
  nextResources: PlayerResources;
  minutesAdvanced: number;
  appliedDeltas: ResourceDelta;
  nextCooldownAt?: number;
}

export function executeActivitySimulation(
  activityId: string,
  resources: PlayerResources,
  currentMinutes: number,
  cooldowns: Record<string, number>,
  bonusMultiplier = 1
): ActivityExecutionResult {
  const preview = previewActivity(
    activityId,
    resources,
    currentMinutes,
    cooldowns,
    bonusMultiplier
  );
  if (!preview) {
    return {
      ok: false,
      reason: `Unknown activity: ${activityId}`,
      nextResources: resources,
      minutesAdvanced: 0,
      appliedDeltas: {},
    };
  }
  if (!preview.canRun) {
    return {
      ok: false,
      reason: preview.reason ?? 'Cannot perform activity right now.',
      nextResources: resources,
      minutesAdvanced: 0,
      appliedDeltas: {},
    };
  }

  const isSleep = activityId === 'sleep_full' || activityId === 'power_nap';
  const afterDelta = applyResourceDelta(resources, preview.expectedDeltas);
  if (!afterDelta.ok) {
    return {
      ok: false,
      reason: afterDelta.error,
      nextResources: resources,
      minutesAdvanced: 0,
      appliedDeltas: {},
    };
  }

  const afterTime = applyPassiveTimeDrain(
    afterDelta.next,
    preview.activity.durationMinutes,
    isSleep
  );

  const nextCooldownAt = preview.activity.cooldownMinutes
    ? currentMinutes + preview.activity.durationMinutes + preview.activity.cooldownMinutes
    : undefined;

  return {
    ok: true,
    nextResources: afterTime,
    minutesAdvanced: preview.activity.durationMinutes,
    appliedDeltas: preview.expectedDeltas,
    nextCooldownAt,
  };
}
