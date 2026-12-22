import { BaseRoomScene, type SpawnPoint } from './BaseRoomScene';
import { useGameStore } from '../../store/gameStore';
import type { SceneId } from '../../types/game';

export class LibraryScene extends BaseRoomScene {
  protected readonly sceneId: SceneId = 'library';
  protected readonly mapKey = 'library_map';
  protected readonly tilesetName = 'interior_tiles';
  protected readonly cameraZoom = 1.65;
  protected readonly isOutdoor = false;

  constructor() {
    super({ key: 'LibraryScene' });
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
      id: 'library_study_carrel',
      label: 'Quiet Reading Desk',
      actionHint: 'Deep Study (+28 Exam Prep)',
      x: 6 * 32 + 16,
      y: 6 * 32 + 16,
      radius: 52,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Library — Quiet Study Carrel',
          activityIds: ['library_deep_study', 'library_research'],
          theme: 'book',
        });
      },
    });

    this.interactables.register({
      id: 'library_computer',
      label: 'Library Workstation',
      actionHint: 'Code & Submit Group Project',
      x: 2 * 32 + 16,
      y: 5 * 32 + 16,
      radius: 52,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Library Terminal — Project Work',
          activityIds: ['coding_project', 'library_research'],
          submittableTaskIds: ['task_project'],
          theme: 'laptop',
        });
      },
    });

    this.interactables.register({
      id: 'library_shelves',
      label: 'Reference Shelves',
      actionHint: 'Research Assignment',
      x: 5 * 32 + 16,
      y: 2 * 32 + 24,
      radius: 52,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Reference Section — Assignment Research',
          activityIds: ['library_research', 'library_deep_study'],
          theme: 'book',
        });
      },
    });

    this.interactables.register({
      id: 'library_exit',
      label: 'Library Exit',
      actionHint: 'Return to Campus Courtyard',
      x: 8 * 32 + 16,
      y: 10 * 32 + 16,
      radius: 48,
      onInteract: () => this.transitionToScene('campus', 'from_library'),
    });
  }
}
