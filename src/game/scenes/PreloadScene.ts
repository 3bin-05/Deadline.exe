import Phaser from 'phaser';

export class PreloadScene extends Phaser.Scene {
  private loadFailed = false;

  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0e1118');

    const title = this.add
      .text(width / 2, height / 2 - 42, 'DEADLINE.EXE', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#f59e0b',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const statusText = this.add
      .text(width / 2, height / 2 + 28, 'Loading pixel-art campus assets...', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#94a3b8',
      })
      .setOrigin(0.5);

    const barBg = this.add.rectangle(width / 2, height / 2, 320, 16, 0x1e293b);
    barBg.setStrokeStyle(2, 0x475569);
    const barFill = this.add.rectangle(width / 2 - 156, height / 2, 0, 10, 0x38bdf8).setOrigin(0, 0.5);

    this.load.on('progress', (val: number) => {
      barFill.width = Math.round(312 * val);
    });

    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      this.loadFailed = true;
      statusText.setColor('#fb7185');
      statusText.setText(`Asset load error: ${file.key}. Click to retry.`);
      title.setText('LOAD INTERRUPTED');
      this.input.once('pointerdown', () => {
        this.loadFailed = false;
        this.scene.restart();
      });
    });

    // Core initial assets (tilesets, player, bedroom map, essentials)
    this.load.image('interior_tiles', '/assets/tilesets/interior_tiles.png');
    this.load.image('campus_tiles', '/assets/tilesets/campus_tiles.png');
    this.load.spritesheet('player', '/assets/characters/player.png', {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.tilemapTiledJSON('bedroom_map', '/assets/maps/bedroom.json');
    this.load.image('rain_drop', '/assets/ui/rain_drop.png');
    this.load.image('sparkle', '/assets/ui/sparkle.png');

    // Essential SFX
    this.load.audio('sfx_interact', '/assets/audio/interact.wav');
    this.load.audio('sfx_footstep', '/assets/audio/footstep.wav');
    this.load.audio('sfx_notify', '/assets/audio/notify.wav');
    this.load.audio('sfx_transition', '/assets/audio/transition.wav');
  }

  create(): void {
    if (this.loadFailed) return;
    this.scene.start('BedroomScene');
  }
}
