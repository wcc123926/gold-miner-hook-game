import Phaser from 'phaser';
import { GameScene } from './GameScene';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    this.scene.start('GameScene', { level: 1 });
  }
}

export const Scenes = [BootScene, GameScene];
