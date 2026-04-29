import Phaser from 'phaser';
import { Mineral, MineralType, MINERAL_CONFIGS, LevelConfig } from '../types';
import { randomInt, randomFloat } from '../utils';

export class MineralManager {
  private scene: Phaser.Scene;
  private minerals: Mineral[] = [];
  private mineralSprites: Map<string, Phaser.GameObjects.GameObject> = new Map();
  private playArea: { x: number; y: number; width: number; height: number };

  constructor(scene: Phaser.Scene, playArea: { x: number; y: number; width: number; height: number }) {
    this.scene = scene;
    this.playArea = playArea;
  }

  public generateLevel(levelConfig: LevelConfig): void {
    this.clearMinerals();

    for (const mineralConfig of levelConfig.minerals) {
      const count = randomInt(mineralConfig.count.min, mineralConfig.count.max);
      for (let i = 0; i < count; i++) {
        this.createMineral(mineralConfig.type);
      }
    }
  }

  private createMineral(type: MineralType): void {
    const config = MINERAL_CONFIGS[type];
    const size = randomFloat(config.size.min, config.size.max);
    
    const valueMultiplier = size / config.size.min;
    const value = Math.floor(config.baseValue * valueMultiplier);
    const weight = Math.ceil(config.baseWeight * valueMultiplier);

    const id = `mineral_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const mineral: Mineral = {
      id,
      type,
      x: 0,
      y: 0,
      size,
      value,
      weight
    };

    this.findValidPosition(mineral);
    this.createMineralSprite(mineral);
    this.minerals.push(mineral);
  }

  private findValidPosition(mineral: Mineral): void {
    let attempts = 0;
    const maxAttempts = 100;

    while (attempts < maxAttempts) {
      const x = randomFloat(
        this.playArea.x + mineral.size,
        this.playArea.x + this.playArea.width - mineral.size
      );
      const y = randomFloat(
        this.playArea.y + mineral.size,
        this.playArea.y + this.playArea.height - mineral.size
      );

      let valid = true;
      for (const existing of this.minerals) {
        const dist = Math.sqrt((x - existing.x) ** 2 + (y - existing.y) ** 2);
        if (dist < mineral.size + existing.size + 10) {
          valid = false;
          break;
        }
      }

      if (valid) {
        mineral.x = x;
        mineral.y = y;
        return;
      }
      attempts++;
    }

    mineral.x = randomFloat(this.playArea.x + mineral.size, this.playArea.x + this.playArea.width - mineral.size);
    mineral.y = randomFloat(this.playArea.y + mineral.size, this.playArea.y + this.playArea.height - mineral.size);
  }

  private createMineralSprite(mineral: Mineral): void {
    const config = MINERAL_CONFIGS[mineral.type];
    let sprite: Phaser.GameObjects.GameObject;

    if (mineral.type === MineralType.DIAMOND) {
      const diamond = this.scene.add.polygon(
        mineral.x, mineral.y,
        [0, -mineral.size, mineral.size * 0.7, 0, 0, mineral.size, -mineral.size * 0.7, 0],
        config.color
      );
      diamond.setStrokeStyle(2, 0xFFFFFF);
      diamond.setData('mineralId', mineral.id);
      sprite = diamond;
    } else if (mineral.type === MineralType.DYNAMITE) {
      const container = this.scene.add.container(mineral.x, mineral.y);
      
      const body = this.scene.add.ellipse(0, 0, mineral.size, mineral.size * 1.5, 0x8B0000);
      body.setStrokeStyle(2, 0x000000);
      
      const fuse = this.scene.add.line(0, -mineral.size * 0.75, 0, 0, 0, -10, 0x8B4513);
      fuse.setLineWidth(2);
      
      const spark = this.scene.add.circle(0, -mineral.size * 0.75 - 10, 3, 0xFFD700);
      
      container.add([body, fuse, spark]);
      container.setData('mineralId', mineral.id);
      sprite = container;
    } else {
      const circle = this.scene.add.circle(mineral.x, mineral.y, mineral.size, config.color);
      circle.setStrokeStyle(3, 0x000000, 0.5);
      circle.setData('mineralId', mineral.id);
      sprite = circle;
    }

    this.mineralSprites.set(mineral.id, sprite);
  }

  public checkCollision(hookX: number, hookY: number, hookRadius: number = 10): Mineral | null {
    for (const mineral of this.minerals) {
      const dist = Math.sqrt((hookX - mineral.x) ** 2 + (hookY - mineral.y) ** 2);
      if (dist < hookRadius + mineral.size) {
        return mineral;
      }
    }
    return null;
  }

  public removeMineral(mineral: Mineral): void {
    const index = this.minerals.findIndex(m => m.id === mineral.id);
    if (index !== -1) {
      this.minerals.splice(index, 1);
    }

    const sprite = this.mineralSprites.get(mineral.id);
    if (sprite) {
      sprite.destroy();
      this.mineralSprites.delete(mineral.id);
    }
  }

  public playCollectAnimation(mineral: Mineral, callback: () => void): void {
    const sprite = this.mineralSprites.get(mineral.id);
    if (sprite) {
      this.scene.tweens.add({
        targets: sprite,
        scale: { from: 1, to: 0.1 },
        alpha: { from: 1, to: 0 },
        duration: 300,
        onComplete: () => {
          this.removeMineral(mineral);
          callback();
        }
      });
    } else {
      callback();
    }
  }

  public playExplosion(mineral: Mineral, callback: () => void): void {
    const sprite = this.mineralSprites.get(mineral.id);
    if (sprite) {
      const particles = this.scene.add.particles(0, 0, undefined, {
        x: mineral.x,
        y: mineral.y,
        speed: { min: -200, max: 200 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.5, end: 0 },
        lifespan: 500,
        quantity: 20,
        tint: [0xFF4500, 0xFFD700, 0xFF6347],
        on: true
      });

      particles.explode();
      
      this.scene.tweens.add({
        targets: sprite,
        scale: { from: 1, to: 2 },
        alpha: { from: 1, to: 0 },
        duration: 400,
        onComplete: () => {
          particles.destroy();
          this.removeMineral(mineral);
          callback();
        }
      });
    } else {
      callback();
    }
  }

  private clearMinerals(): void {
    for (const mineral of this.minerals) {
      const sprite = this.mineralSprites.get(mineral.id);
      if (sprite) {
        sprite.destroy();
      }
    }
    this.minerals = [];
    this.mineralSprites.clear();
  }

  public getMinerals(): Mineral[] {
    return [...this.minerals];
  }

  public destroy(): void {
    this.clearMinerals();
  }
}
