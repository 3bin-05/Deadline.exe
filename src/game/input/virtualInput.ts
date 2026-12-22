export interface VirtualInputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  interactQueued: boolean;
}

export const virtualInput: VirtualInputState = {
  moveX: 0,
  moveY: 0,
  sprint: false,
  interactQueued: false,
};

export function setVirtualJoystick(x: number, y: number): void {
  const mag = Math.hypot(x, y);
  if (mag > 1) {
    virtualInput.moveX = x / mag;
    virtualInput.moveY = y / mag;
  } else {
    virtualInput.moveX = x;
    virtualInput.moveY = y;
  }
}

export function resetVirtualInput(): void {
  virtualInput.moveX = 0;
  virtualInput.moveY = 0;
  virtualInput.sprint = false;
  virtualInput.interactQueued = false;
}

export function queueVirtualInteract(): void {
  virtualInput.interactQueued = true;
}

export function consumeVirtualInteract(): boolean {
  if (!virtualInput.interactQueued) return false;
  virtualInput.interactQueued = false;
  return true;
}
