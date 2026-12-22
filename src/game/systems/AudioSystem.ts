import Phaser from 'phaser';
import { gameBus } from '../bridge/eventBus';
import { useGameStore } from '../../store/gameStore';
import type { SceneId } from '../../types/game';

class GameAudioManager {
  private soundManager: Phaser.Sound.BaseSoundManager | null = null;
  private currentBgmKey: string | null = null;
  private currentBgm: Phaser.Sound.BaseSound | null = null;
  private unsubs: Array<() => void> = [];
  private attached = false;

  attach(soundManager: Phaser.Sound.BaseSoundManager): void {
    this.soundManager = soundManager;
    if (this.attached) return;
    this.attached = true;

    this.unsubs.push(
      gameBus.on('TASK_SUBMITTED', () => this.playSfx('sfx_complete', 0.55)),
      gameBus.on('DEADLINE_REACHED', () => this.playSfx('sfx_warning', 0.6)),
      gameBus.on('EVENT_TRIGGERED', () => this.playSfx('sfx_notify', 0.5)),
      gameBus.on('GAME_FINISHED', () => this.playSfx('sfx_complete', 0.65)),
      gameBus.on('SCENE_READY', ({ scene }) => this.syncBackgroundMusic(scene))
    );
  }

  playSfx(key: string, scale = 0.5): void {
    if (!this.soundManager) return;
    const { muted, sfxVolume } = useGameStore.getState().audio;
    if (muted || sfxVolume <= 0) return;
    try {
      const game = (this.soundManager as Phaser.Sound.WebAudioSoundManager).game;
      if (!game?.cache?.audio?.exists(key)) return;
      this.soundManager.play(key, { volume: Math.min(1, sfxVolume * scale) });
    } catch {
      // Autoplay or missing audio guard
    }
  }

  syncBackgroundMusic(scene?: SceneId): void {
    if (!this.soundManager) return;
    const state = useGameStore.getState();
    const { muted, musicVolume } = state.audio;

    const targetScene = scene ?? state.currentScene;
    let desiredKey = 'bgm_bedroom';
    if (state.screen === 'menu') desiredKey = 'bgm_menu';
    else if (targetScene === 'campus') desiredKey = 'bgm_campus';

    if (muted || musicVolume <= 0) {
      this.stopBgm();
      return;
    }

    if (this.currentBgmKey === desiredKey && this.currentBgm?.isPlaying) {
      if ('setVolume' in this.currentBgm && typeof this.currentBgm.setVolume === 'function') {
        this.currentBgm.setVolume(musicVolume * 0.45);
      }
      return;
    }

    this.stopBgm();
    try {
      const game = (this.soundManager as Phaser.Sound.WebAudioSoundManager).game;
      if (!game?.cache?.audio?.exists(desiredKey)) return;
      const track = this.soundManager.add(desiredKey, {
        loop: true,
        volume: musicVolume * 0.45,
      });
      track.play();
      this.currentBgm = track;
      this.currentBgmKey = desiredKey;
    } catch {
      // Browser autoplay may defer until first pointer/key gesture
    }
  }

  stopBgm(): void {
    if (this.currentBgm) {
      try {
        this.currentBgm.stop();
        this.currentBgm.destroy();
      } catch {
        // Ignore cleanup errors
      }
      this.currentBgm = null;
      this.currentBgmKey = null;
    }
  }

  detach(): void {
    this.stopBgm();
    for (const u of this.unsubs) u();
    this.unsubs = [];
    this.attached = false;
    this.soundManager = null;
  }
}

export const audioManager = new GameAudioManager();
