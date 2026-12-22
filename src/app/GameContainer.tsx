import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { createPhaserConfig } from '../game/config/phaserConfig';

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

    try {
      const config = createPhaserConfig(parent);
      const game = new Phaser.Game(config);
      gameRef.current = game;
      setStatus('ready');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to initialize Phaser game engine.';
      setStatus('error');
      onInitError?.(msg);
    }

    return () => {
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
