import { BaseRoomScene, type SpawnPoint } from './BaseRoomScene';
import { useGameStore } from '../../store/gameStore';
import type { SceneId } from '../../types/game';

export class CafeteriaScene extends BaseRoomScene {
  protected readonly sceneId: SceneId = 'cafeteria';
  protected readonly mapKey = 'cafeteria_map';
  protected readonly tilesetName = 'interior_tiles';
  protected readonly cameraZoom = 1.65;
  protected readonly isOutdoor = false;

  constructor() {
    super({ key: 'CafeteriaScene' });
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
      id: 'cafeteria_counter',
      label: 'Food & Chai Counter',
      actionHint: 'Buy Meals / Free Water & Biscuit',
      x: 6 * 32 + 32,
      y: 3 * 32 + 24,
      radius: 56,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Cafeteria Counter — Meals & Chai',
          activityIds: ['eat_kerala_meal', 'eat_tea_snack', 'drink_free_water'],
        });
      },
    });

    this.interactables.register({
      id: 'cafeteria_table',
      label: 'Dining Table',
      actionHint: 'Socialize & De-stress',
      x: 11 * 32 + 16,
      y: 6 * 32 + 16,
      radius: 52,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Cafeteria Table — Friends & Break',
          activityIds: ['socialize_friends', 'eat_tea_snack', 'scroll_social'],
        });
      },
    });

    this.interactables.register({
      id: 'cafeteria_exit',
      label: 'Cafeteria Exit',
      actionHint: 'Return to Campus Courtyard',
      x: 8 * 32 + 16,
      y: 10 * 32 + 16,
      radius: 48,
      onInteract: () => this.transitionToScene('campus', 'from_cafeteria'),
    });
  }
}
