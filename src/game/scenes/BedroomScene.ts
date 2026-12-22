import Phaser from 'phaser';
import { gameBus } from '../bridge/eventBus';
import { InteractableManager } from '../entities/Interactable';
import { Player } from '../entities/Player';
import { ClockTicker } from '../systems/ClockTicker';
import { useGameStore } from '../../store/gameStore';

export class BedroomScene extends Phaser.Scene {
  private player?: Player;
  private interactables?: InteractableManager;
  private clockTicker = new ClockTicker();

  constructor() {
    super({ key: 'BedroomScene' });
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0e1118');
    this.clockTicker.reset();

    const map = this.make.tilemap({ key: 'bedroom_map' });
    const tileset = map.addTilesetImage('interior_tiles', 'interior_tiles');
    if (!tileset) {
      throw new Error('Failed to load interior_tiles tileset for BedroomScene.');
    }

    const groundLayer = map.createLayer('ground', tileset, 0, 0);
    const wallsLayer = map.createLayer('walls', tileset, 0, 0);
    const furnitureLayer = map.createLayer('furniture', tileset, 0, 0);

    groundLayer?.setDepth(0);
    wallsLayer?.setDepth(2);
    furnitureLayer?.setDepth(3);

    wallsLayer?.setCollisionByExclusion([-1, 0]);
    furnitureLayer?.setCollisionByExclusion([-1, 0]);

    const worldWidth = map.widthInPixels;
    const worldHeight = map.heightInPixels;

    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);

    this.player = new Player(this, 8 * 32 + 16, 6 * 32 + 16, 'player');

    if (wallsLayer) {
      this.physics.add.collider(this.player, wallsLayer);
    }
    if (furnitureLayer) {
      this.physics.add.collider(this.player, furnitureLayer);
    }

    const cam = this.cameras.main;
    cam.setBounds(0, 0, worldWidth, worldHeight);
    cam.setZoom(1.65);
    cam.startFollow(this.player, true, 0.14, 0.14);

    this.interactables = new InteractableManager(this);
    this.registerBedroomInteractables();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.interactables?.destroy();
      this.interactables = undefined;
      this.player?.destroy();
      this.player = undefined;
    });

    useGameStore.getState().setCurrentScene('bedroom');
    gameBus.emit('SCENE_READY', { scene: 'bedroom' });
  }

  private playInteractSound(): void {
    if (this.cache.audio.exists('sfx_interact')) {
      try {
        const audio = useGameStore.getState().audio;
        if (!audio.muted) {
          this.sound.play('sfx_interact', { volume: audio.sfxVolume * 0.5 });
        }
      } catch {
        // Ignore browser autoplay restrictions before gesture
      }
    }
  }

  private registerBedroomInteractables(): void {
    if (!this.interactables) return;
    const store = useGameStore.getState();

    this.interactables.register({
      id: 'bedroom_bed',
      label: 'Bed',
      actionHint: 'Sleep / Power Nap',
      x: 2 * 32 + 16,
      y: 3 * 32 + 16,
      radius: 52,
      onInteract: () => {
        this.playInteractSound();
        store.openActivityModal({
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
        this.playInteractSound();
        store.openActivityModal({
          title: 'Study Desk — Academics',
          activityIds: ['study_bedroom', 'assignment_bedroom'],
          submittableTaskIds: ['task_assignment', 'task_exam'],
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
        this.playInteractSound();
        store.openActivityModal({
          title: 'Laptop — Group Project & Digital Work',
          activityIds: ['coding_project', 'scroll_social'],
          submittableTaskIds: ['task_project'],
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
        this.playInteractSound();
        store.openActivityModal({
          title: 'Bookshelf — Quick Review',
          activityIds: ['review_notes', 'drink_free_water'],
        });
      },
    });

    this.interactables.register({
      id: 'bedroom_door',
      label: 'Front Door',
      actionHint: 'Head to College Campus',
      x: 8 * 32 + 16,
      y: 10 * 32 + 16,
      radius: 48,
      onInteract: () => {
        this.playInteractSound();
        useGameStore
          .getState()
          .setStatusBanner('Campus courtyard opens in Phase 4! Use your desk/laptop/bed for now.');
      },
    });
  }

  update(_time: number, delta: number): void {
    this.clockTicker.tick(delta);
    if (!this.player) return;
    this.player.updateMovement();
    this.interactables?.update(this.player.x, this.player.y);
  }
}
