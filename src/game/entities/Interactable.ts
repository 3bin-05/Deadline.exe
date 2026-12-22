import Phaser from 'phaser';
import { gameBus } from '../bridge/eventBus';
import { consumeVirtualInteract } from '../input/virtualInput';
import { useGameStore } from '../../store/gameStore';

export interface InteractableDefinition {
  id: string;
  label: string;
  actionHint: string;
  x: number;
  y: number;
  getPosition?: () => { x: number; y: number };
  radius?: number;
  onInteract: () => void;
}

export class InteractableManager {
  private items: InteractableDefinition[] = [];
  private activeItem: InteractableDefinition | null = null;
  private indicator: Phaser.GameObjects.Container;
  private indicatorText: Phaser.GameObjects.Text;
  private eKey: Phaser.Input.Keyboard.Key | null = null;
  private keyInteractQueued = false;
  private onKeyDownHandler: () => void;

  constructor(scene: Phaser.Scene) {
    const bg = scene.add.rectangle(0, 0, 22, 16, 0x0f172a, 0.92).setStrokeStyle(1, 0xf59e0b);
    this.indicatorText = scene.add
      .text(0, 0, 'E', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#fbbf24',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.indicator = scene.add.container(0, 0, [bg, this.indicatorText]);
    this.indicator.setDepth(9999);
    this.indicator.setVisible(false);

    this.onKeyDownHandler = () => {
      if (!useGameStore.getState().inputBlocked) {
        this.keyInteractQueued = true;
      }
    };

    if (scene.input.keyboard) {
      this.eKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.eKey.on('down', this.onKeyDownHandler);
    }
  }

  register(def: InteractableDefinition): void {
    this.items.push(def);
  }

  clear(): void {
    this.items = [];
    this.activeItem = null;
    this.keyInteractQueued = false;
    this.indicator.setVisible(false);
    useGameStore.getState().setInteractPrompt(null);
    gameBus.emit('INTERACT_PROMPT', null);
  }

  update(playerX: number, playerY: number): void {
    if (useGameStore.getState().inputBlocked) {
      if (this.activeItem) {
        this.activeItem = null;
        this.indicator.setVisible(false);
        useGameStore.getState().setInteractPrompt(null);
      }
      this.keyInteractQueued = false;
      consumeVirtualInteract();
      return;
    }

    let closest: InteractableDefinition | null = null;
    let bestDistSq = Infinity;

    for (const item of this.items) {
      const r = item.radius ?? 40;
      const pos = item.getPosition ? item.getPosition() : { x: item.x, y: item.y };
      const dx = playerX - pos.x;
      const dy = playerY - pos.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= r * r && distSq < bestDistSq) {
        bestDistSq = distSq;
        closest = item;
      }
    }

    if (closest?.id !== this.activeItem?.id) {
      this.activeItem = closest;
      if (closest) {
        const prompt = {
          objectId: closest.id,
          label: closest.label,
          actionHint: closest.actionHint,
        };
        useGameStore.getState().setInteractPrompt(prompt);
        gameBus.emit('INTERACT_PROMPT', prompt);
      } else {
        useGameStore.getState().setInteractPrompt(null);
        gameBus.emit('INTERACT_PROMPT', null);
      }
    }

    if (closest) {
      const pos = closest.getPosition ? closest.getPosition() : { x: closest.x, y: closest.y };
      this.indicator.setPosition(pos.x, pos.y - 24);
      this.indicator.setVisible(true);
      const justPressedE =
        this.keyInteractQueued || (this.eKey ? Phaser.Input.Keyboard.JustDown(this.eKey) : false);
      this.keyInteractQueued = false;
      const virtualPressed = consumeVirtualInteract();
      if (justPressedE || virtualPressed) {
        closest.onInteract();
      }
    } else {
      this.indicator.setVisible(false);
      this.keyInteractQueued = false;
      consumeVirtualInteract();
    }
  }

  destroy(): void {
    if (this.eKey) {
      this.eKey.off('down', this.onKeyDownHandler);
    }
    this.clear();
    this.indicator.destroy(true);
  }
}
