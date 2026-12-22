import Phaser from 'phaser';
import type { NavGrid } from '../algorithms/pathfinding';
import { gameBus } from '../bridge/eventBus';
import { InteractableManager } from '../entities/Interactable';
import { NPC } from '../entities/NPC';
import { Player } from '../entities/Player';
import { ClockTicker } from '../systems/ClockTicker';
import { AdaptiveQualityMonitor } from '../systems/AdaptiveQuality';
import { audioManager } from '../systems/AudioSystem';
import { getNPCsInScene } from '../systems/NPCSystem';
import { deriveGameTime } from '../systems/TimeSystem';
import { WeatherEffectController } from '../systems/WeatherSystem';
import { useGameStore } from '../../store/gameStore';
import type { SceneId } from '../../types/game';

export interface SpawnPoint {
  x: number;
  y: number;
}

export interface RoomSceneInitData {
  spawnKey?: string;
  customX?: number;
  customY?: number;
}

export const SCENE_KEY_BY_ID: Record<SceneId, string> = {
  bedroom: 'BedroomScene',
  campus: 'CampusScene',
  classroom: 'ClassroomScene',
  library: 'LibraryScene',
  cafeteria: 'CafeteriaScene',
};

export abstract class BaseRoomScene extends Phaser.Scene {
  protected player?: Player;
  protected interactables?: InteractableManager;
  protected clockTicker = new ClockTicker();
  protected wallsLayer?: Phaser.Tilemaps.TilemapLayer | null;
  protected furnitureLayer?: Phaser.Tilemaps.TilemapLayer | null;
  protected npcs: NPC[] = [];
  private isTransitioning = false;
  private lightingOverlay?: Phaser.GameObjects.Rectangle;
  private weatherController?: WeatherEffectController;
  private qualityMonitor = new AdaptiveQualityMonitor();
  private footstepCooldownMs = 0;

  protected abstract readonly sceneId: SceneId;
  protected abstract readonly mapKey: string;
  protected abstract readonly tilesetName: string;
  protected abstract readonly cameraZoom: number;
  protected abstract readonly isOutdoor: boolean;
  protected abstract getSpawnPoints(): Record<string, SpawnPoint>;
  protected abstract registerSceneInteractables(): void;

  create(data?: RoomSceneInitData): void {
    this.isTransitioning = false;
    this.cameras.main.setBackgroundColor('#0e1118');
    this.clockTicker.reset();

    const map = this.make.tilemap({ key: this.mapKey });
    const tileset = map.addTilesetImage(this.tilesetName, this.tilesetName);
    if (!tileset) {
      throw new Error(`Failed to load tileset ${this.tilesetName} for ${this.sceneId}.`);
    }

    const groundLayer = map.createLayer('ground', tileset, 0, 0);
    this.wallsLayer = map.createLayer('walls', tileset, 0, 0);
    this.furnitureLayer = map.createLayer('furniture', tileset, 0, 0);

    groundLayer?.setDepth(0);
    this.wallsLayer?.setDepth(2);
    this.furnitureLayer?.setDepth(3);

    this.wallsLayer?.setCollisionByExclusion([-1, 0]);
    this.furnitureLayer?.setCollisionByExclusion([-1, 0]);

    const worldWidth = map.widthInPixels;
    const worldHeight = map.heightInPixels;
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);

    const spawns = this.getSpawnPoints();
    const fallbackSpawn = (data?.spawnKey && spawns[data.spawnKey]) ||
      spawns.default || { x: 256, y: 200 };
    const spawn =
      data?.customX !== undefined && data?.customY !== undefined
        ? { x: data.customX, y: data.customY }
        : fallbackSpawn;

    this.player = new Player(this, spawn.x, spawn.y, 'player');
    if (this.wallsLayer) this.physics.add.collider(this.player, this.wallsLayer);
    if (this.furnitureLayer) this.physics.add.collider(this.player, this.furnitureLayer);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, worldWidth, worldHeight);
    cam.setZoom(this.cameraZoom);
    cam.startFollow(this.player, true, 0.14, 0.14);

    // Lightweight day/night overlay
    this.lightingOverlay = this.add
      .rectangle(worldWidth / 2, worldHeight / 2, worldWidth + 200, worldHeight + 200, 0x0f172a, 0)
      .setDepth(9000);
    this.updateAmbientLighting();

    audioManager.attach(this.sound);
    this.weatherController = new WeatherEffectController(
      this,
      worldWidth,
      worldHeight,
      this.isOutdoor
    );

    this.interactables = new InteractableManager(this);
    this.registerSceneInteractables();
    this.spawnScheduledNPCs(map);

    const unsubTime = gameBus.on('TIME_ADVANCED', () => {
      this.updateAmbientLighting();
      this.weatherController?.syncWeather();
    });

    if (!useGameStore.getState().accessibility.reducedMotion) {
      cam.fadeIn(180, 14, 17, 24);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsubTime();
      if (this.player) {
        useGameStore.getState().setPlayerPosition({ x: this.player.x, y: this.player.y });
      }
      for (const npc of this.npcs) {
        npc.destroy();
      }
      this.npcs = [];
      this.weatherController?.destroy();
      this.weatherController = undefined;
      this.interactables?.destroy();
      this.interactables = undefined;
      this.player?.destroy();
      this.player = undefined;
      this.lightingOverlay?.destroy();
      this.lightingOverlay = undefined;
    });

    useGameStore.getState().setCurrentScene(this.sceneId);
    gameBus.emit('SCENE_READY', { scene: this.sceneId });
  }

  protected updateAmbientLighting(): void {
    if (!this.lightingOverlay) return;
    const totalMinutes = useGameStore.getState().totalMinutes;
    const { period } = deriveGameTime(totalMinutes);
    const quality = useGameStore.getState().accessibility.graphicsQuality;
    if (quality === 'low') {
      this.lightingOverlay.setFillStyle(0x0f172a, 0);
      return;
    }

    if (!this.isOutdoor) {
      if (period === 'night') {
        this.lightingOverlay.setFillStyle(0x1e1b4b, 0.16);
      } else if (period === 'evening') {
        this.lightingOverlay.setFillStyle(0x78350f, 0.08);
      } else {
        this.lightingOverlay.setFillStyle(0x0f172a, 0);
      }
      return;
    }

    if (period === 'morning') {
      this.lightingOverlay.setFillStyle(0xfef3c7, 0.06);
    } else if (period === 'daytime') {
      this.lightingOverlay.setFillStyle(0x0f172a, 0);
    } else if (period === 'evening') {
      this.lightingOverlay.setFillStyle(0xc2410c, 0.18);
    } else {
      this.lightingOverlay.setFillStyle(0x0f172a, 0.42);
    }
  }

  protected playSfx(key: string, volumeScale = 0.5): void {
    if (!this.cache.audio.exists(key)) return;
    const audio = useGameStore.getState().audio;
    if (audio.muted) return;
    try {
      this.sound.play(key, { volume: audio.sfxVolume * volumeScale });
    } catch {
      // Autoplay blocked before user gesture
    }
  }

  protected transitionToScene(
    targetId: SceneId,
    spawnKey: string,
    commuteMinutes = 0,
    commuteEnergyCost = 0
  ): void {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    const fromId = this.sceneId;
    const store = useGameStore.getState();
    store.setInputBlocked(true);
    this.player?.clearHeldInputs();
    this.playSfx('sfx_transition', 0.45);

    if (commuteMinutes > 0) {
      store.advanceTime(commuteMinutes, true);
      if (commuteEnergyCost > 0) {
        // Apply light commute stamina cost without blocking
        const cur = useGameStore.getState().resources;
        useGameStore.setState({
          resources: {
            ...cur,
            energy: Math.max(0, cur.energy - commuteEnergyCost),
          },
        });
      }
    }

    const doSwitch = () => {
      const s = useGameStore.getState();
      s.setInputBlocked(
        s.screen !== 'playing' ||
          Boolean(s.activeEvent) ||
          Boolean(s.activeDialogue) ||
          Boolean(s.activeActivityModal) ||
          s.journalOpen ||
          s.phoneOpen
      );
      gameBus.emit('LOCATION_CHANGED', { from: fromId, to: targetId, spawnKey });
      this.scene.start(SCENE_KEY_BY_ID[targetId], { spawnKey });
    };

    if (useGameStore.getState().accessibility.reducedMotion) {
      doSwitch();
    } else {
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, doSwitch);
      this.cameras.main.fadeOut(180, 14, 17, 24);
    }
  }

  private spawnScheduledNPCs(map: Phaser.Tilemaps.Tilemap): void {
    const navGrid: NavGrid = {
      mapKey: this.mapKey,
      version: 1,
      width: map.width,
      height: map.height,
      isWalkable: (tx, ty) => {
        const wTile = this.wallsLayer?.getTileAt(tx, ty);
        const fTile = this.furnitureLayer?.getTileAt(tx, ty);
        const blockedWall = Boolean(wTile && wTile.index > 0);
        const blockedFurn = Boolean(fTile && fTile.index > 0);
        return !blockedWall && !blockedFurn;
      },
    };

    const scheduled = getNPCsInScene(this.sceneId, useGameStore.getState().totalMinutes);
    for (const { npc, slot } of scheduled) {
      const entity = new NPC(
        this,
        npc.id,
        npc.name,
        npc.spriteKey,
        slot.state,
        slot.tile,
        slot.patrolTile,
        navGrid
      );
      if (this.player) {
        this.physics.add.collider(this.player, entity);
      }
      this.npcs.push(entity);

      this.interactables?.register({
        id: `npc_${npc.id}`,
        label: npc.name,
        actionHint: `Talk (${npc.role})`,
        x: entity.x,
        y: entity.y,
        getPosition: () => ({ x: entity.x, y: entity.y }),
        radius: 52,
        onInteract: () => {
          this.playSfx('sfx_interact');
          useGameStore.getState().openNPCDialogue(npc.id);
        },
      });
    }
  }

  override update(time: number, delta: number): void {
    this.clockTicker.tick(delta);
    this.qualityMonitor.sample(delta, time);
    const blocked = useGameStore.getState().inputBlocked || this.isTransitioning;
    for (const npc of this.npcs) {
      npc.updateNPC(delta, blocked);
    }
    if (!this.player || this.isTransitioning) return;
    this.player.updateMovement();
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (body && !blocked && (Math.abs(body.velocity.x) > 10 || Math.abs(body.velocity.y) > 10)) {
      this.footstepCooldownMs -= delta;
      if (this.footstepCooldownMs <= 0) {
        audioManager.playSfx('sfx_footstep', 0.16);
        this.footstepCooldownMs = 280;
      }
    } else {
      this.footstepCooldownMs = 0;
    }
    this.interactables?.update(this.player.x, this.player.y);
  }
}
