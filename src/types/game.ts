export type SceneId = 'bedroom' | 'campus' | 'classroom' | 'library' | 'cafeteria';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type DifficultyMode = 'relaxed' | 'balanced' | 'crunch';

export type CampaignMode = 'three_day' | 'one_day_demo';

export type GameScreen = 'menu' | 'playing' | 'paused' | 'ended';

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
