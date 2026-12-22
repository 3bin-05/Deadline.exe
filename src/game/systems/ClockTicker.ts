import { useGameStore } from '../../store/gameStore';

export class ClockTicker {
  private accumulatorMs = 0;

  reset(): void {
    this.accumulatorMs = 0;
  }

  tick(deltaMs: number): void {
    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }

    const state = useGameStore.getState();
    if (state.screen !== 'playing' || state.inputBlocked) {
      return;
    }

    // Clamp large deltas to prevent browser throttling catch-up spikes
    const safeDelta = Math.min(Math.max(0, deltaMs), 100);
    const msPerGameMinute = 1000 / Math.max(0.1, state.minutesPerRealSecond);

    this.accumulatorMs += safeDelta;
    if (this.accumulatorMs >= msPerGameMinute) {
      const minutesToAdd = Math.floor(this.accumulatorMs / msPerGameMinute);
      this.accumulatorMs -= minutesToAdd * msPerGameMinute;
      // Advance at most 2 minutes per tick to guarantee smooth deterministic steps
      state.advanceTime(Math.min(minutesToAdd, 2), true);
    }
  }
}
