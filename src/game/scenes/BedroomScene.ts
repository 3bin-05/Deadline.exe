import Phaser from 'phaser';
import { gameBus } from '../bridge/eventBus';

export class BedroomScene extends Phaser.Scene {
  private marker?: Phaser.GameObjects.Rectangle;

  constructor() {
    super({ key: 'BedroomScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#161b26');

    const grid = this.add.grid(width / 2, height / 2, 576, 384, 32, 32, 0x22293a, 1, 0x2c354b, 1);
    grid.setStrokeStyle(4, 0x475569, 1);

    this.marker = this.add.rectangle(width / 2, height / 2, 24, 32, 0x38bdf8);
    this.add
      .text(width / 2, 56, 'DEADLINE.EXE — BEDROOM (PHASE 0 ENGINE CHECK)', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#f59e0b',
      })
      .setOrigin(0.5);

    gameBus.emit('SCENE_READY', { scene: 'bedroom' });
  }

  update(time: number): void {
    if (this.marker) {
      this.marker.y = this.scale.height / 2 + Math.sin(time * 0.004) * 3;
    }
  }
}
