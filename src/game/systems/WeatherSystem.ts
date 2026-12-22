import Phaser from 'phaser';
import { deriveGameTime } from './TimeSystem';
import { useGameStore } from '../../store/gameStore';

export type WeatherKind = 'clear' | 'overcast' | 'monsoon';

export function getWeatherForTime(totalMinutes: number, storyFlags: string[]): WeatherKind {
  if (storyFlags.includes('force_monsoon')) return 'monsoon';
  const { day, hour } = deriveGameTime(totalMinutes);
  // Kerala afternoon/evening monsoon showers
  if ((day === 1 && hour >= 16 && hour < 19) || (day === 2 && hour >= 13 && hour < 18)) {
    return 'monsoon';
  }
  if (day === 3 && hour >= 15) {
    return 'overcast';
  }
  return 'clear';
}

export class WeatherEffectController {
  private scene: Phaser.Scene;
  private rainEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private sparkleEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;

  constructor(scene: Phaser.Scene, worldWidth: number, worldHeight: number, isOutdoor: boolean) {
    this.scene = scene;
    if (!isOutdoor) return;

    const acc = useGameStore.getState().accessibility;
    if (acc.reducedParticles || acc.graphicsQuality === 'low') {
      return;
    }

    const density = acc.graphicsQuality === 'high' ? 40 : 20;

    if (scene.textures.exists('rain_drop')) {
      this.rainEmitter = scene.add.particles(0, 0, 'rain_drop', {
        x: { min: 0, max: worldWidth },
        y: -16,
        lifespan: 1200,
        speedY: { min: 220, max: 320 },
        speedX: { min: -40, max: -20 },
        quantity: 2,
        frequency: density,
        maxParticles: 120,
        alpha: { start: 0.75, end: 0.25 },
      });
      this.rainEmitter.setDepth(8500);
      this.rainEmitter.stop();
    }

    if (scene.textures.exists('sparkle') && acc.graphicsQuality === 'high') {
      this.sparkleEmitter = scene.add.particles(0, 0, 'sparkle', {
        x: { min: 40, max: worldWidth - 40 },
        y: { min: 40, max: worldHeight - 40 },
        lifespan: 2400,
        speedY: { min: -12, max: 8 },
        speedX: { min: -8, max: 8 },
        scale: { start: 0.7, end: 0.1 },
        alpha: { start: 0.7, end: 0 },
        frequency: 260,
        maxParticles: 24,
      });
      this.sparkleEmitter.setDepth(8400);
      this.sparkleEmitter.stop();
    }

    this.syncWeather();
  }

  syncWeather(): void {
    const state = useGameStore.getState();
    const weather = getWeatherForTime(state.totalMinutes, state.storyFlags);
    const { period } = deriveGameTime(state.totalMinutes);

    if (this.rainEmitter) {
      if (weather === 'monsoon' && !state.accessibility.reducedParticles) {
        if (!this.rainEmitter.emitting) this.rainEmitter.start();
      } else {
        this.rainEmitter.stop();
      }
    }

    if (this.sparkleEmitter) {
      if ((period === 'evening' || period === 'night') && weather === 'clear') {
        if (!this.sparkleEmitter.emitting) this.sparkleEmitter.start();
      } else {
        this.sparkleEmitter.stop();
      }
    }
  }

  destroy(): void {
    this.rainEmitter?.destroy();
    this.rainEmitter = null;
    this.sparkleEmitter?.destroy();
    this.sparkleEmitter = null;
    void this.scene;
  }
}
