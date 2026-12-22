export type SceneId = 'bedroom' | 'campus' | 'classroom' | 'library' | 'cafeteria';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type DifficultyMode = 'relaxed' | 'balanced' | 'crunch';

export type CampaignMode = 'three_day' | 'one_day_demo';

export type GameScreen = 'menu' | 'playing' | 'paused' | 'ended';

export type TaskStatus =
  | 'locked'
  | 'available'
  | 'in_progress'
  | 'completed'
  | 'submitted'
  | 'overdue'
  | 'failed';

export interface PlayerResources {
  energy: number;
  focus: number;
  stress: number;
  hunger: number;
  money: number;
  academicPrep: number;
  projectProgress: number;
  assignmentProgress: number;
  classesAttended: number;
  classesScheduled: number;
}

export interface ResourceDelta {
  energy?: number;
  focus?: number;
  stress?: number;
  hunger?: number;
  money?: number;
  academicPrep?: number;
  projectProgress?: number;
  assignmentProgress?: number;
}

export interface ActivityDefinition {
  id: string;
  name: string;
  description: string;
  locations: SceneId[];
  durationMinutes: number;
  resourceDeltas: ResourceDelta;
  progressRewards?: {
    academicPrep?: number;
    projectProgress?: number;
    assignmentProgress?: number;
  };
  scaledByEfficiency: boolean;
  cooldownMinutes?: number;
  minEnergy?: number;
  minMoney?: number;
  icon?: string;
}

export interface AccessibilitySettings {
  reducedMotion: boolean;
  reducedParticles: boolean;
  disableTypewriter: boolean;
  highContrastHud: boolean;
  graphicsQuality: GraphicsQuality;
}

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
}
