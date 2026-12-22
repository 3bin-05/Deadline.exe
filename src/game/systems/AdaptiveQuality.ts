import { useGameStore } from '../../store/gameStore';

export class AdaptiveQualityMonitor {
  private sampleTimeMs = 0;
  private frameCount = 0;
  private lastDowngradeAt = 0;

  sample(deltaMs: number, nowMs: number): void {
    if (deltaMs <= 0 || deltaMs > 250) return;
    this.sampleTimeMs += deltaMs;
    this.frameCount++;

    if (this.sampleTimeMs < 2000) return;

    const avgFrameMs = this.sampleTimeMs / Math.max(1, this.frameCount);
    this.sampleTimeMs = 0;
    this.frameCount = 0;

    // Hysteresis: only step down if sustained avg < ~32 FPS and cooldown elapsed
    if (avgFrameMs > 31 && nowMs - this.lastDowngradeAt > 15000) {
      const store = useGameStore.getState();
      const cur = store.accessibility.graphicsQuality;
      if (cur === 'high') {
        store.updateAccessibilitySettings({ graphicsQuality: 'medium' });
        this.lastDowngradeAt = nowMs;
      } else if (cur === 'medium') {
        store.updateAccessibilitySettings({ graphicsQuality: 'low', reducedParticles: true });
        this.lastDowngradeAt = nowMs;
      }
    }
  }
}
