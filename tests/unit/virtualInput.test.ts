import { describe, expect, it } from 'vitest';
import {
  consumeVirtualInteract,
  queueVirtualInteract,
  resetVirtualInput,
  setVirtualJoystick,
  virtualInput,
} from '../../src/game/input/virtualInput';

describe('virtualInput', () => {
  it('normalizes diagonal joystick vectors above unit length', () => {
    setVirtualJoystick(1, 1);
    const mag = Math.hypot(virtualInput.moveX, virtualInput.moveY);
    expect(mag).toBeCloseTo(1, 4);
    resetVirtualInput();
  });

  it('consumes queued interact once', () => {
    resetVirtualInput();
    expect(consumeVirtualInteract()).toBe(false);
    queueVirtualInteract();
    expect(consumeVirtualInteract()).toBe(true);
    expect(consumeVirtualInteract()).toBe(false);
  });
});
