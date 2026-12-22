import npcRaw from '../../data/npcSchedules.json';
import type { ResourceDelta, SceneId } from '../../types/game';
import { deriveGameTime } from './TimeSystem';

export type NPCState =
  'idle' | 'walking' | 'working' | 'attending_class' | 'talking' | 'waiting' | 'returning_home';

export interface NPCScheduleSlot {
  startHour: number;
  endHour: number;
  location: SceneId;
  state: NPCState;
  tile: { x: number; y: number };
  patrolTile?: { x: number; y: number };
}

export interface NPCDefinition {
  id: string;
  name: string;
  role: string;
  spriteKey: string;
  schedule: NPCScheduleSlot[];
}

export interface NPCDialogueOption {
  id: string;
  label: string;
  timeCost: number;
  deltas: ResourceDelta;
  relationshipDelta?: number;
  cooldownKey?: string;
  cooldownMinutes?: number;
  triggerDelegation?: boolean;
  responseText: string;
}

export interface NPCDialogueSession {
  npcId: string;
  npcName: string;
  npcRole: string;
  greeting: string;
  options: NPCDialogueOption[];
}

const NPCS = npcRaw as NPCDefinition[];

export function getAllNPCs(): NPCDefinition[] {
  return NPCS;
}

export function getNPCById(id: string): NPCDefinition | undefined {
  return NPCS.find((n) => n.id === id);
}

export function getNPCScheduleSlot(npc: NPCDefinition, totalMinutes: number): NPCScheduleSlot {
  const { hour } = deriveGameTime(totalMinutes);
  const match = npc.schedule.find((s) => hour >= s.startHour && hour < s.endHour);
  return match ?? npc.schedule[0]!;
}

export function getNPCsInScene(
  sceneId: SceneId,
  totalMinutes: number
): Array<{ npc: NPCDefinition; slot: NPCScheduleSlot }> {
  const result: Array<{ npc: NPCDefinition; slot: NPCScheduleSlot }> = [];
  for (const npc of NPCS) {
    const slot = getNPCScheduleSlot(npc, totalMinutes);
    if (slot.location === sceneId) {
      result.push({ npc, slot });
    }
  }
  return result;
}

export function buildNPCDialogue(
  npcId: string,
  rapport: number,
  currentScene: SceneId
): NPCDialogueSession | null {
  const npc = getNPCById(npcId);
  if (!npc) return null;

  switch (npcId) {
    case 'arjun':
      return {
        npcId,
        npcName: npc.name,
        npcRole: npc.role,
        greeting:
          rapport >= 60
            ? 'Hey! Our build is looking solid. Want to split the next sprint module?'
            : 'Swamped with lab work too, huh? Let us sync up before the project deadline.',
        options: [
          {
            id: 'arjun_sync',
            label: 'Pair-debug & plan next milestone (15m, Project +8, Stress -5)',
            timeCost: 15,
            deltas: { projectProgress: 8, stress: -5, energy: -4 },
            relationshipDelta: 6,
            cooldownKey: 'npc_arjun_sync',
            cooldownMinutes: 120,
            responseText: 'Nice—splitting the state handlers saved us at least an hour!',
          },
          {
            id: 'arjun_delegate',
            label: 'Ask Arjun to build a backend module (15m, +18% after 90m)',
            timeCost: 15,
            deltas: {},
            relationshipDelta: 4,
            triggerDelegation: true,
            responseText: 'On it! I will push the completed module to the repo shortly.',
          },
        ],
      };

    case 'maya':
      return {
        npcId,
        npcName: npc.name,
        npcRole: npc.role,
        greeting:
          'I summarized the toughest textbook derivations on index cards. How is your exam prep going?',
        options: [
          {
            id: 'maya_notes',
            label: 'Borrow & copy Maya’s notes (20m, Exam Prep +12, Assign +8)',
            timeCost: 20,
            deltas: { academicPrep: 12, assignmentProgress: 8, energy: -5 },
            relationshipDelta: 8,
            cooldownKey: 'npc_maya_notes',
            cooldownMinutes: 180,
            responseText: 'Here—make sure you review the recurrence trees before Day 3!',
          },
          {
            id: 'maya_quiz',
            label: 'Quick 10m flashcard quiz (Focus +8, Stress -4)',
            timeCost: 10,
            deltas: { focus: 8, stress: -4, academicPrep: 5 },
            relationshipDelta: 4,
            cooldownKey: 'npc_maya_quiz',
            cooldownMinutes: 90,
            responseText: 'You actually remember more than you think. Keep pacing yourself!',
          },
        ],
      };

    case 'nair':
      return {
        npcId,
        npcName: npc.name,
        npcRole: npc.role,
        greeting:
          currentScene === 'classroom'
            ? 'Good to see you in class. Are you here to clarify the assignment rubric or attend the lecture?'
            : 'Take a moment to breathe between deadlines, but do not skip morning lectures.',
        options: [
          {
            id: 'nair_clarify',
            label: 'Ask for assignment & exam guidance (15m, Assign +10, Prep +10)',
            timeCost: 15,
            deltas: { assignmentProgress: 10, academicPrep: 10, stress: -6, energy: -3 },
            relationshipDelta: 6,
            cooldownKey: 'npc_nair_clarify',
            cooldownMinutes: 180,
            responseText:
              'Focus on clean complexity analysis and working edge-case proofs. You are on track.',
          },
          {
            id: 'nair_project_feedback',
            label: 'Request quick project architecture feedback (10m, Project +8, Focus +5)',
            timeCost: 10,
            deltas: { projectProgress: 8, focus: 5, stress: -3 },
            relationshipDelta: 4,
            cooldownKey: 'npc_nair_proj',
            cooldownMinutes: 180,
            responseText:
              'Keep your simulation state decoupled from rendering—that will save you debugging hours.',
          },
        ],
      };

    case 'rahul':
      return {
        npcId,
        npcName: npc.name,
        npcRole: npc.role,
        greeting: 'Bro, you look like you have 14 browser tabs open in your head. Take a breather!',
        options: [
          {
            id: 'rahul_banter',
            label: 'Share campus jokes & unwind (15m, Stress -12, Focus +5)',
            timeCost: 15,
            deltas: { stress: -12, focus: 5, energy: -2 },
            relationshipDelta: 8,
            cooldownKey: 'npc_rahul_banter',
            cooldownMinutes: 90,
            responseText: 'Haha, needed that laugh! Go crush that deadline now.',
          },
          {
            id: 'rahul_rumors',
            label: 'Ask about campus updates & canteen deals (5m, Stress -4, Focus +3)',
            timeCost: 5,
            deltas: { stress: -4, focus: 3 },
            relationshipDelta: 3,
            cooldownKey: 'npc_rahul_rumors',
            cooldownMinutes: 120,
            responseText:
              'Chechi puts out hot pazham pori around noon, and Maya is usually in the Library!',
          },
        ],
      };

    case 'manager':
      return {
        npcId,
        npcName: npc.name,
        npcRole: npc.role,
        greeting:
          'Hot pazham pori and sulaimani chai just came out! Eat properly—empty stomachs fail exams.',
        options: [
          {
            id: 'manager_water',
            label: 'Grab complimentary hot tea sample & advice (5m, Stress -5, Hunger -12)',
            timeCost: 5,
            deltas: { stress: -5, hunger: -12, energy: 6 },
            relationshipDelta: 5,
            cooldownKey: 'npc_manager_treat',
            cooldownMinutes: 180,
            responseText: 'Here, beta. Stay hydrated and do not pull too many all-nighters!',
          },
          {
            id: 'manager_menu_tip',
            label: 'Ask for affordable nutrition tips (5m, Focus +4, Stress -3)',
            timeCost: 5,
            deltas: { focus: 4, stress: -3 },
            relationshipDelta: 3,
            cooldownKey: 'npc_manager_tip',
            cooldownMinutes: 150,
            responseText:
              'Even if your wallet is empty, the water cooler and Marie biscuits are always free at the counter.',
          },
        ],
      };

    default:
      return null;
  }
}
