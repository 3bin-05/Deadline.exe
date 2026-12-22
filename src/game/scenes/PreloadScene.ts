import Phaser from 'phaser';

export class PreloadScene extends Phaser.Scene {
  private loadFailed = false;

  constructor() {
    super({ key: 'PreloadScene' });
  }

  private safeLoadImage(key: string, url: string): void {
    if (!this.textures.exists(key)) {
      this.load.image(key, url);
    }
  }

  private safeLoadSpritesheet(key: string, url: string): void {
    if (!this.textures.exists(key)) {
      this.load.spritesheet(key, url, { frameWidth: 32, frameHeight: 32 });
    }
  }

  private safeLoadTilemap(key: string, url: string): void {
    if (!this.cache.tilemap.exists(key)) {
      this.load.tilemapTiledJSON(key, url);
    }
  }

  private safeLoadAudio(key: string, url: string): void {
    if (!this.cache.audio.exists(key)) {
      this.load.audio(key, url);
    }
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
    const barFill = this.add
      .rectangle(width / 2 - 156, height / 2, 0, 10, 0x38bdf8)
      .setOrigin(0, 0.5);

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

    // Core Tilesets & Particles
    this.safeLoadImage('interior_tiles', '/assets/tilesets/interior_tiles.png');
    this.safeLoadImage('campus_tiles', '/assets/tilesets/campus_tiles.png');
    this.safeLoadImage('rain_drop', '/assets/ui/rain_drop.png');
    this.safeLoadImage('sparkle', '/assets/ui/sparkle.png');

    // Characters
    this.safeLoadSpritesheet('player', '/assets/characters/player.png');
    this.safeLoadSpritesheet('npc_arjun', '/assets/characters/npc_arjun.png');
    this.safeLoadSpritesheet('npc_maya', '/assets/characters/npc_maya.png');
    this.safeLoadSpritesheet('npc_nair', '/assets/characters/npc_nair.png');
    this.safeLoadSpritesheet('npc_rahul', '/assets/characters/npc_rahul.png');
    this.safeLoadSpritesheet('npc_manager', '/assets/characters/npc_manager.png');

    // Maps
    this.safeLoadTilemap('bedroom_map', '/assets/maps/bedroom.json');
    this.safeLoadTilemap('campus_map', '/assets/maps/campus.json');
    this.safeLoadTilemap('classroom_map', '/assets/maps/classroom.json');
    this.safeLoadTilemap('library_map', '/assets/maps/library.json');
    this.safeLoadTilemap('cafeteria_map', '/assets/maps/cafeteria.json');

    // Audio cues & ambience
    this.safeLoadAudio('sfx_interact', '/assets/audio/interact.wav');
    this.safeLoadAudio('sfx_footstep', '/assets/audio/footstep.wav');
    this.safeLoadAudio('sfx_notify', '/assets/audio/notify.wav');
    this.safeLoadAudio('sfx_bell', '/assets/audio/bell.wav');
    this.safeLoadAudio('sfx_warning', '/assets/audio/warning.wav');
    this.safeLoadAudio('sfx_complete', '/assets/audio/complete.wav');
    this.safeLoadAudio('sfx_transition', '/assets/audio/transition.wav');
    this.safeLoadAudio('bgm_menu', '/assets/audio/menu_bgm.wav');
    this.safeLoadAudio('bgm_bedroom', '/assets/audio/bedroom_ambience.wav');
    this.safeLoadAudio('bgm_campus', '/assets/audio/campus_ambience.wav');
    this.safeLoadAudio('bgm_rain', '/assets/audio/rain_ambience.wav');
  }

  create(): void {
    if (this.loadFailed) return;
    this.scene.start('BedroomScene');
  }
}
