import { z } from 'zod';

export const SAVE_SCHEMA_VERSION = 1;

export const SceneIdSchema = z.enum(['bedroom', 'campus', 'classroom', 'library', 'cafeteria']);
export const DifficultyModeSchema = z.enum(['relaxed', 'balanced', 'crunch']);
export const CampaignModeSchema = z.enum(['three_day', 'one_day_demo']);
export const TaskStatusSchema = z.enum([
  'locked',
  'available',
  'in_progress',
  'completed',
  'submitted',
  'overdue',
  'failed',
]);

export const ResourcesSchema = z.object({
  energy: z.number().min(0).max(100),
  focus: z.number().min(0).max(100),
  stress: z.number().min(0).max(100),
  hunger: z.number().min(0).max(100),
  money: z.number().min(0),
  academicPrep: z.number().min(0).max(100),
  projectProgress: z.number().min(0).max(100),
  assignmentProgress: z.number().min(0).max(100),
  classesAttended: z.number().int().min(0),
  classesScheduled: z.number().int().min(0),
});

export const TaskDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.enum(['academic', 'project', 'exam', 'social']),
  deadlineMinutes: z.number(),
  requiredProgress: z.number(),
  currentProgress: z.number(),
  importance: z.number(),
  submissionLocations: z.array(SceneIdSchema),
  progressResourceKey: z
    .enum(['assignmentProgress', 'projectProgress', 'academicPrep'])
    .optional(),
  dependencies: z.array(z.string()),
  status: TaskStatusSchema,
  submittedAtMinutes: z.number().optional(),
});

export const ScheduledItemSchema = z.object({
  id: z.string(),
  executeAt: z.number(),
  priority: z.number(),
  seq: z.number(),
  payload: z.object({
    kind: z.enum([
      'CLASS_START',
      'CLASS_END',
      'TASK_DEADLINE',
      'EXAM_WINDOW_START',
      'EXAM_WINDOW_END',
      'DELAYED_EVENT',
      'CAMPAIGN_END',
    ]),
    refId: z.string(),
    label: z.string(),
    meta: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  }),
});

export const SaveFileSchema = z.object({
  version: z.literal(SAVE_SCHEMA_VERSION),
  savedAt: z.number(),
  campaignMode: CampaignModeSchema,
  difficulty: DifficultyModeSchema,
  campaignSeed: z.number(),
  rngState: z.number(),
  totalMinutes: z.number().min(0),
  currentScene: SceneIdSchema,
  playerPosition: z.object({ x: z.number(), y: z.number() }).optional(),
  resources: ResourcesSchema,
  tasks: z.array(TaskDefinitionSchema),
  scheduledEvents: z.array(ScheduledItemSchema),
  activeLectureId: z.string().nullable(),
  attendedLectureIds: z.array(z.string()),
  cooldowns: z.record(z.string(), z.number()),
  eventCooldowns: z.record(z.string(), z.number()),
  eventCounts: z.record(z.string(), z.number()),
  eventHistory: z.array(
    z.object({
      eventId: z.string(),
      choiceId: z.string(),
      timestamp: z.number(),
    })
  ),
  lastEventTriggeredAt: z.number(),
  storyFlags: z.array(z.string()),
  relationships: z.record(z.string(), z.number()),
  phoneNotifications: z.array(
    z.object({
      id: z.string(),
      sender: z.string(),
      text: z.string(),
      timestamp: z.number(),
      critical: z.boolean(),
    })
  ),
  focusModeEnabled: z.boolean(),
  wellBeingWeightedSum: z.number(),
  wellBeingTrackedMinutes: z.number().min(1),
  delegatedCount: z.number().int().min(0),
  plannedAheadFlags: z.number().int().min(0),
  decisions: z.array(z.string()),
});

export type SaveFilePayload = z.infer<typeof SaveFileSchema>;

export const MetaProgressSchema = z.object({
  bestScore: z.number().min(0).max(100),
  unlockedEndings: z.array(z.string()),
  audio: z.object({
    musicVolume: z.number().min(0).max(1),
    sfxVolume: z.number().min(0).max(1),
    muted: z.boolean(),
  }),
  accessibility: z.object({
    reducedMotion: z.boolean(),
    reducedParticles: z.boolean(),
    disableTypewriter: z.boolean(),
    highContrastHud: z.boolean(),
    graphicsQuality: z.enum(['low', 'medium', 'high']),
  }),
});

export type MetaProgressPayload = z.infer<typeof MetaProgressSchema>;
