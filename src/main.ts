import Phaser from 'phaser';
import { GameConfig } from './config';
import { Scenes } from './scenes';

const config: Phaser.Types.Core.GameConfig = {
  ...GameConfig,
  scene: Scenes
};

new Phaser.Game(config);
