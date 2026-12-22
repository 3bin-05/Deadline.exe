import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { gameBus } from '../game/bridge/eventBus';
import { createPhaserConfig } from '../game/config/phaserConfig';
import { SCENE_KEY_BY_ID } from '../game/scenes/BaseRoomScene';
import { audioManager } from '../game/systems/AudioSystem';

interface GameContainerProps {
  onInitError?: (message: string) => void;
}

export function GameContainer({ onInitError }: GameContainerProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const parent = hostRef.current;
    if (!parent || gameRef.current) return;

    let unsubReset: (() => void) | undefined;
    let unsubLoad: (() => void) | undefined;

    try {
      const config = createPhaserConfig(parent);
      const game = new Phaser.Game(config);
      gameRef.current = game;
      setStatus('ready');

      unsubReset = gameBus.on('CAMPAIGN_RESET', () => {
        const scenes = game.scene.getScenes(true);
        for (const s of scenes) {
          if (s.scene.key !== 'BootScene' && s.scene.key !== 'PreloadScene') {
            game.scene.stop(s.scene.key);
          }
        }
        game.scene.start('BedroomScene');
      });

      unsubLoad = gameBus.on('LOAD_SAVED_SCENE', ({ scene, x, y }) => {
        const scenes = game.scene.getScenes(true);
        for (const s of scenes) {
          if (s.scene.key !== 'BootScene' && s.scene.key !== 'PreloadScene') {
            game.scene.stop(s.scene.key);
          }
        }
        game.scene.start(SCENE_KEY_BY_ID[scene], { customX: x, customY: y });
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to initialize Phaser game engine.';
      setStatus('error');
      onInitError?.(msg);
    }

    return () => {
      unsubReset?.();
      unsubLoad?.();
      audioManager.detach();
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [onInitError]);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#0e1118]">
      <div
        ref={hostRef}
        id="phaser-container"
        data-engine-status={status}
        className="w-full h-full flex items-center justify-center"
      />
    </div>
  );
}
