import Phaser from 'phaser';
import { resetVirtualInput, virtualInput } from '../input/virtualInput';
import { useGameStore } from '../../store/gameStore';

export type FacingDirection = 'down' | 'left' | 'right' | 'up';

export function registerCharacterAnimations(
  anims: Phaser.Animations.AnimationManager,
  textureKey: string
): void {
  const dirs: FacingDirection[] = ['down', 'left', 'right', 'up'];
  dirs.forEach((dir, row) => {
    const start = row * 4;
    const walkKey = `${textureKey}_walk_${dir}`;
    const idleKey = `${textureKey}_idle_${dir}`;
    if (!anims.exists(walkKey)) {
      anims.create({
        key: walkKey,
        frames: anims.generateFrameNumbers(textureKey, {
          frames: [start + 1, start, start + 3, start + 2],
        }),
        frameRate: 8,
        repeat: -1,
      });
    }
    if (!anims.exists(idleKey)) {
      anims.create({
        key: idleKey,
        frames: [{ key: textureKey, frame: start }],
        frameRate: 2,
        repeat: -1,
      });
    }
  });
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasd: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
  } | null = null;
  private facing: FacingDirection = 'down';
  private baseSpeed = 128;
  private sprintMultiplier = 1.45;
  private blurHandler: () => void;

  constructor(scene: Phaser.Scene, x: number, y: number, textureKey = 'player') {
    super(scene, x, y, textureKey, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    registerCharacterAnimations(scene.anims, textureKey);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(14, 10);
    body.setOffset(9, 20);
    body.setCollideWorldBounds(true);

    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.wasd = {
        w: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        shift: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      };
    }

    this.blurHandler = () => {
      this.clearHeldInputs();
    };
    window.addEventListener('blur', this.blurHandler);
    this.anims.play('player_idle_down', true);
    this.setDepth(this.y);
  }

  clearHeldInputs(): void {
    resetVirtualInput();
    this.setVelocity(0, 0);
    this.scene?.input?.keyboard?.resetKeys();
  }

  getFacing(): FacingDirection {
    return this.facing;
  }

  updateMovement(): void {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (!body) return;

    if (useGameStore.getState().inputBlocked) {
      body.setVelocity(0, 0);
      this.anims.play(`player_idle_${this.facing}`, true);
      return;
    }

    let vx = virtualInput.moveX;
    let vy = virtualInput.moveY;

    if (this.cursors && this.wasd) {
      if (this.cursors.left.isDown || this.wasd.a.isDown) vx -= 1;
      if (this.cursors.right.isDown || this.wasd.d.isDown) vx += 1;
      if (this.cursors.up.isDown || this.wasd.w.isDown) vy -= 1;
      if (this.cursors.down.isDown || this.wasd.s.isDown) vy += 1;
    }

    const len = Math.hypot(vx, vy);
    if (len > 0.05) {
      const nx = vx / Math.max(1, len);
      const ny = vy / Math.max(1, len);
      const sprinting = Boolean(this.wasd?.shift.isDown || virtualInput.sprint);
      const speed = this.baseSpeed * (sprinting ? this.sprintMultiplier : 1);
      body.setVelocity(nx * speed, ny * speed);

      if (Math.abs(nx) > Math.abs(ny)) {
        this.facing = nx < 0 ? 'left' : 'right';
      } else {
        this.facing = ny < 0 ? 'up' : 'down';
      }

      const walkAnim = `player_walk_${this.facing}`;
      this.anims.play(walkAnim, true);
      this.anims.msPerFrame = sprinting ? 85 : 125;
    } else {
      body.setVelocity(0, 0);
      this.anims.play(`player_idle_${this.facing}`, true);
    }

    this.setDepth(this.y);
  }

  override destroy(fromScene?: boolean): void {
    window.removeEventListener('blur', this.blurHandler);
    super.destroy(fromScene);
  }
}
