import { BaseRoomScene, type SpawnPoint } from './BaseRoomScene';
import { useGameStore } from '../../store/gameStore';
import type { SceneId } from '../../types/game';

export class CampusScene extends BaseRoomScene {
  protected readonly sceneId: SceneId = 'campus';
  protected readonly mapKey = 'campus_map';
  protected readonly tilesetName = 'campus_tiles';
  protected readonly cameraZoom = 1.45;
  protected readonly isOutdoor = true;

  constructor() {
    super({ key: 'CampusScene' });
  }

  protected getSpawnPoints(): Record<string, SpawnPoint> {
    return {
      default: { x: 12 * 32 + 16, y: 11 * 32 + 16 },
      from_bedroom: { x: 5 * 32 + 16, y: 14 * 32 + 16 },
      from_classroom: { x: 5 * 32 + 16, y: 5 * 32 + 16 },
      from_library: { x: 13 * 32 + 16, y: 5 * 32 + 16 },
      from_cafeteria: { x: 20 * 32 + 16, y: 5 * 32 + 16 },
    };
  }

  override create(data?: { spawnKey?: string }): void {
    super.create(data);
    // Crisp building rooftop sign labels
    const labelStyle = {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fef3c7',
      backgroundColor: '#1e293b',
      padding: { x: 4, y: 2 },
    };
    this.add
      .text(5 * 32 + 16, 2 * 32 + 8, 'CLASSROOM', labelStyle)
      .setOrigin(0.5)
      .setDepth(500);
    this.add
      .text(13 * 32 + 16, 2 * 32 + 8, 'LIBRARY', labelStyle)
      .setOrigin(0.5)
      .setDepth(500);
    this.add
      .text(20 * 32 + 16, 2 * 32 + 8, 'CAFETERIA', labelStyle)
      .setOrigin(0.5)
      .setDepth(500);
    this.add
      .text(3 * 32 + 16, 13 * 32 + 18, 'HOSTEL BUS', labelStyle)
      .setOrigin(0.5)
      .setDepth(500);
  }

  protected registerSceneInteractables(): void {
    if (!this.interactables) return;

    this.interactables.register({
      id: 'campus_classroom_door',
      label: 'Classroom Hall',
      actionHint: 'Enter Classroom',
      x: 5 * 32 + 16,
      y: 4 * 32 + 24,
      radius: 48,
      onInteract: () => this.transitionToScene('classroom', 'from_campus'),
    });

    this.interactables.register({
      id: 'campus_library_door',
      label: 'Central Library',
      actionHint: 'Enter Library',
      x: 13 * 32 + 16,
      y: 4 * 32 + 24,
      radius: 48,
      onInteract: () => this.transitionToScene('library', 'from_campus'),
    });

    this.interactables.register({
      id: 'campus_cafeteria_door',
      label: 'Cafeteria',
      actionHint: 'Enter Cafeteria',
      x: 20 * 32 + 16,
      y: 4 * 32 + 24,
      radius: 48,
      onInteract: () => this.transitionToScene('cafeteria', 'from_campus'),
    });

    this.interactables.register({
      id: 'campus_hostel_gate',
      label: 'Hostel Gate / Bus Stop',
      actionHint: 'Commute Home to Bedroom (20m)',
      x: 3 * 32 + 16,
      y: 14 * 32 + 16,
      radius: 52,
      onInteract: () => this.transitionToScene('bedroom', 'from_campus', 20, 4),
    });

    this.interactables.register({
      id: 'campus_noticeboard',
      label: 'Noticeboard',
      actionHint: 'Check Campus Schedule & Deadlines',
      x: 10 * 32 + 16,
      y: 10 * 32 + 16,
      radius: 48,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openJournal();
      },
    });

    this.interactables.register({
      id: 'campus_bench_left',
      label: 'Gulmohar Bench',
      actionHint: 'Take a Short Breather',
      x: 8 * 32 + 16,
      y: 11 * 32 + 16,
      radius: 46,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Campus Courtyard — Gulmohar Shade',
          activityIds: ['campus_bench_rest', 'socialize_friends', 'scroll_social'],
        });
      },
    });
  }
}
