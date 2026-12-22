import Phaser from 'phaser';
import { BaseRoomScene, type SpawnPoint } from './BaseRoomScene';
import { useGameStore } from '../../store/gameStore';
import type { SceneId } from '../../types/game';

export class BedroomScene extends BaseRoomScene {
  protected readonly sceneId: SceneId = 'bedroom';
  protected readonly mapKey = 'bedroom_map';
  protected readonly tilesetName = 'interior_tiles';
  protected readonly cameraZoom = 1.65;
  protected readonly isOutdoor = false;
  private laptopGlow?: Phaser.GameObjects.Rectangle;

  constructor() {
    super({ key: 'BedroomScene' });
  }

  override create(data?: { spawnKey?: string }): void {
    super.create(data);
    // Environmental storytelling: glowing laptop screen & scattered study papers
    this.laptopGlow = this.add
      .rectangle(7 * 32 + 16, 2 * 32 + 12, 26, 20, 0x38bdf8, 0.16)
      .setDepth(5);
    const incomplete = useGameStore.getState().tasks.filter((t) => t.status !== 'submitted').length;
    if (incomplete > 0) {
      // Subtle paper/sticky-note clutter near study desk
      this.add.rectangle(5 * 32 + 24, 3 * 32 + 8, 6, 4, 0xfef3c7, 0.85).setDepth(4);
      this.add.rectangle(6 * 32 + 4, 3 * 32 + 12, 5, 4, 0xfca5a5, 0.8).setDepth(4);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.laptopGlow?.destroy();
      this.laptopGlow = undefined;
    });
  }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    if (this.laptopGlow) {
      this.laptopGlow.setAlpha(0.12 + Math.sin(time * 0.004) * 0.06);
    }
  }

  protected getSpawnPoints(): Record<string, SpawnPoint> {
    return {
      default: { x: 8 * 32 + 16, y: 6 * 32 + 16 },
      from_campus: { x: 8 * 32 + 16, y: 9 * 32 + 16 },
    };
  }

  protected registerSceneInteractables(): void {
    if (!this.interactables) return;

    this.interactables.register({
      id: 'bedroom_bed',
      label: 'Bed',
      actionHint: 'Sleep / Power Nap',
      x: 2 * 32 + 16,
      y: 3 * 32 + 16,
      radius: 52,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Bed — Rest & Sleep',
          activityIds: ['power_nap', 'sleep_full'],
        });
      },
    });

    this.interactables.register({
      id: 'bedroom_study_desk',
      label: 'Study Desk',
      actionHint: 'Study / Assignment',
      x: 5 * 32 + 16,
      y: 2 * 32 + 24,
      radius: 48,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Study Desk — Academics',
          activityIds: ['study_bedroom', 'assignment_bedroom'],
          submittableTaskIds: ['task_assignment', 'task_exam'],
          theme: 'book',
        });
      },
    });

    this.interactables.register({
      id: 'bedroom_laptop',
      label: 'Laptop',
      actionHint: 'Code Group Project',
      x: 7 * 32 + 16,
      y: 2 * 32 + 24,
      radius: 48,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Laptop — Group Project & Digital Work',
          activityIds: ['coding_project', 'scroll_social'],
          submittableTaskIds: ['task_project'],
          theme: 'laptop',
        });
      },
    });

    this.interactables.register({
      id: 'bedroom_bookshelf',
      label: 'Bookshelf',
      actionHint: 'Skim Reference Notes',
      x: 10 * 32 + 32,
      y: 2 * 32 + 24,
      radius: 52,
      onInteract: () => {
        this.playSfx('sfx_interact');
        useGameStore.getState().openActivityModal({
          title: 'Bookshelf — Quick Review',
          activityIds: ['review_notes', 'drink_free_water'],
          theme: 'book',
        });
      },
    });

    this.interactables.register({
      id: 'bedroom_door',
      label: 'Front Door',
      actionHint: 'Commute to College (20m)',
      x: 8 * 32 + 16,
      y: 10 * 32 + 16,
      radius: 48,
      onInteract: () => {
        this.transitionToScene('campus', 'from_bedroom', 20, 4);
      },
    });
  }
}
