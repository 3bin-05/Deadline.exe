import Phaser from 'phaser';
import { gameBus } from '../bridge/eventBus';
import { InteractableManager } from '../entities/Interactable';
import { Player } from '../entities/Player';
import { useGameStore } from '../../store/gameStore';

export class BedroomScene extends Phaser.Scene {
  private player?: Player;
  private interactables?: InteractableManager;

  constructor() {
    super({ key: 'BedroomScene' });
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0e1118');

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

  private registerBedroomInteractables(): void {
    if (!this.interactables) return;

    const showBanner = (msg: string) => {
      useGameStore.getState().setStatusBanner(msg);
      if (this.sound.get('sfx_interact') || this.cache.audio.exists('sfx_interact')) {
        try {
          this.sound.play('sfx_interact', { volume: 0.35 });
        } catch {
          // Ignore autoplay-blocked audio prior to user unlock
        }
      }
    };

    this.interactables.register({
      id: 'bedroom_bed',
      label: 'Bed',
      actionHint: 'Sleep / Power Nap',
      x: 2 * 32 + 16,
      y: 3 * 32 + 16,
      radius: 52,
      onInteract: () => showBanner('Bed: Sleep or Nap actions will arrive in Phase 2.'),
    });

    this.interactables.register({
      id: 'bedroom_study_desk',
      label: 'Study Desk',
      actionHint: 'Study / Work on Assignment',
      x: 5 * 32 + 16,
      y: 2 * 32 + 24,
      radius: 48,
      onInteract: () => showBanner('Study Desk: Textbook & assignment work ready in Phase 2.'),
    });

    this.interactables.register({
      id: 'bedroom_laptop',
      label: 'Laptop',
      actionHint: 'Code Group Project',
      x: 7 * 32 + 16,
      y: 2 * 32 + 24,
      radius: 48,
      onInteract: () => showBanner('Laptop: Project coding & submissions unlock in Phase 2.'),
    });

    this.interactables.register({
      id: 'bedroom_bookshelf',
      label: 'Bookshelf',
      actionHint: 'Review Semester Notes',
      x: 10 * 32 + 32,
      y: 2 * 32 + 24,
      radius: 52,
      onInteract: () => showBanner('Bookshelf: Stack of semester textbooks and sticky notes.'),
    });

    this.interactables.register({
      id: 'bedroom_door',
      label: 'Front Door',
      actionHint: 'Head to College Campus',
      x: 8 * 32 + 16,
      y: 10 * 32 + 16,
      radius: 48,
      onInteract: () => showBanner('Front Door: Campus transition opens in Phase 4!'),
    });
  }

  update(): void {
    if (!this.player) return;
    this.player.updateMovement();
    this.interactables?.update(this.player.x, this.player.y);
  }
}
