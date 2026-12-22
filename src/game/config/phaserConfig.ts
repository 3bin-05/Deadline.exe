import Phaser from 'phaser';
import { BedroomScene } from '../scenes/BedroomScene';
import { BootScene } from '../scenes/BootScene';
import { CafeteriaScene } from '../scenes/CafeteriaScene';
import { CampusScene } from '../scenes/CampusScene';
import { ClassroomScene } from '../scenes/ClassroomScene';
import { LibraryScene } from '../scenes/LibraryScene';
import { PreloadScene } from '../scenes/PreloadScene';

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

export function createPhaserConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#0e1118',
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [
      BootScene,
      PreloadScene,
      BedroomScene,
      CampusScene,
      ClassroomScene,
      LibraryScene,
      CafeteriaScene,
    ],
  };
}
