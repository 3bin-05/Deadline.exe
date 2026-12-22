import Phaser from 'phaser';
import { findPathAStar, type GridPoint, type NavGrid } from '../algorithms/pathfinding';
import { registerCharacterAnimations, type FacingDirection } from './Player';
import type { NPCState } from '../systems/NPCSystem';

export class NPC extends Phaser.Physics.Arcade.Sprite {
  readonly npcId: string;
  readonly npcName: string;
  private fsmState: NPCState;
  private facing: FacingDirection = 'down';
  private nameTag: Phaser.GameObjects.Text;
  private homeTile: GridPoint;
  private patrolTile?: GridPoint;
  private navGrid: NavGrid;
  private path: GridPoint[] = [];
  private pathIdx = 0;
  private headingToPatrol = true;
  private pauseTimerMs = 1500;
  private moveSpeed = 48;

  constructor(
    scene: Phaser.Scene,
    npcId: string,
    npcName: string,
    spriteKey: string,
    initialState: NPCState,
    homeTile: GridPoint,
    patrolTile: GridPoint | undefined,
    navGrid: NavGrid
  ) {
    super(scene, homeTile.x * 32 + 16, homeTile.y * 32 + 16, spriteKey, 0);
    this.npcId = npcId;
    this.npcName = npcName;
    this.fsmState = initialState;
    this.homeTile = homeTile;
    this.patrolTile = patrolTile;
    this.navGrid = navGrid;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    registerCharacterAnimations(scene.anims, spriteKey);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(14, 10);
    body.setOffset(9, 20);
    body.setImmovable(true);

    this.nameTag = scene.add
      .text(this.x, this.y - 20, npcName, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e2e8f0',
        backgroundColor: '#0f172acc',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(9500);

    this.anims.play(`${spriteKey}_idle_down`, true);
    this.setDepth(this.y);
  }

  getFSMState(): NPCState {
    return this.fsmState;
  }

  updateNPC(deltaMs: number, paused: boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (!body) return;

    this.nameTag.setPosition(this.x, this.y - 20);
    this.setDepth(this.y);

    if (paused || !this.patrolTile) {
      body.setVelocity(0, 0);
      this.anims.play(`${this.texture.key}_idle_${this.facing}`, true);
      return;
    }

    if (this.path.length === 0 || this.pathIdx >= this.path.length) {
      body.setVelocity(0, 0);
      this.anims.play(`${this.texture.key}_idle_${this.facing}`, true);
      this.pauseTimerMs -= deltaMs;
      if (this.pauseTimerMs <= 0) {
        const curTile = {
          x: Math.floor(this.x / 32),
          y: Math.floor(this.y / 32),
        };
        const target = this.headingToPatrol ? this.patrolTile : this.homeTile;
        this.headingToPatrol = !this.headingToPatrol;
        this.path = findPathAStar(this.navGrid, curTile, target);
        this.pathIdx = this.path.length > 1 ? 1 : 0;
        this.pauseTimerMs = 2400;
        this.fsmState = this.path.length > 1 ? 'walking' : 'idle';
      }
      return;
    }

    const wp = this.path[this.pathIdx]!;
    const tx = wp.x * 32 + 16;
    const ty = wp.y * 32 + 16;
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= 3) {
      this.setPosition(tx, ty);
      this.pathIdx++;
      if (this.pathIdx >= this.path.length) {
        this.fsmState = 'idle';
      }
      return;
    }

    const vx = (dx / dist) * this.moveSpeed;
    const vy = (dy / dist) * this.moveSpeed;
    body.setVelocity(vx, vy);

    if (Math.abs(vx) > Math.abs(vy)) {
      this.facing = vx < 0 ? 'left' : 'right';
    } else {
      this.facing = vy < 0 ? 'up' : 'down';
    }
    this.anims.play(`${this.texture.key}_walk_${this.facing}`, true);
  }

  override destroy(fromScene?: boolean): void {
    this.nameTag.destroy();
    super.destroy(fromScene);
  }
}
