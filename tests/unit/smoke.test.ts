import { describe, expect, it } from 'vitest';
import { gameBus } from '../../src/game/bridge/eventBus';

describe('Phase 0 smoke checks', () => {
  it('delivers typed bridge events and unsubscribes cleanly', () => {
    const received: number[] = [];
    const unsubscribe = gameBus.on('DAY_CHANGED', ({ day }) => {
      received.push(day);
    });

    gameBus.emit('DAY_CHANGED', { day: 1 });
    unsubscribe();
    gameBus.emit('DAY_CHANGED', { day: 2 });

    expect(received).toEqual([1]);
  });
});
