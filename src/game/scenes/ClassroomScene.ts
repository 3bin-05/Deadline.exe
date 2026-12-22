import { BaseRoomScene, type SpawnPoint } from './BaseRoomScene';
import { useGameStore } from '../../store/gameStore';
import type { SceneId } from '../../types/game';

export class ClassroomScene extends BaseRoomScene {
  protected readonly sceneId: SceneId = 'classroom';
  protected readonly mapKey = 'classroom_map';
  protected readonly tilesetName = 'interior_tiles';
  protected readonly cameraZoom = 1.65;
  protected readonly isOutdoor = false;

  constructor() {
    super({ key: 'ClassroomScene' });
  }

  protected getSpawnPoints(): Record<string, SpawnPoint> {
    return {
      default: { x: 8 * 32 + 16, y: 9 * 32 + 16 },
      from_campus: { x: 8 * 32 + 16, y: 9 * 32 + 16 },
    };
  }

  protected registerSceneInteractables(): void {
    if (!this.interactables) return;

    this.interactables.register({
      id: 'classroom_podium',
      label: 'Prof. Nair Podium',
      actionHint: 'Submit Assignment / Take Exam',
      x: 8 * 32 + 16,
      y: 3 * 32 + 24,
      radius: 52,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Faculty Podium — Submissions & Exam',
          activityIds: ['attend_lecture'],
          submittableTaskIds: ['task_assignment', 'task_exam'],
          theme: 'book',
        });
      },
    });

    this.interactables.register({
      id: 'classroom_desk',
      label: 'Student Desk',
      actionHint: 'Attend Lecture & Take Notes',
      x: 6 * 32 + 16,
      y: 5 * 32 + 16,
      radius: 52,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Classroom — Lecture & Notes',
          activityIds: ['attend_lecture'],
          theme: 'book',
        });
      },
    });

    this.interactables.register({
      id: 'classroom_exit',
      label: 'Classroom Exit',
      actionHint: 'Return to Campus Courtyard',
      x: 8 * 32 + 16,
      y: 10 * 32 + 16,
      radius: 48,
      onInteract: () => this.transitionToScene('campus', 'from_classroom'),
    });
  }
}
