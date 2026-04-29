import Phaser from 'phaser';
import { Mineral, MineralType, MINERAL_CONFIGS, LevelConfig } from '../types';
import { randomInt, randomFloat } from '../utils';

interface ShapePoint {
  x: number;
  y: number;
}

export class MineralManager {
  private scene: Phaser.Scene;
  private minerals: Mineral[] = [];
  private mineralSprites: Map<string, Phaser.GameObjects.GameObject> = new Map();
  private playArea: { x: number; y: number; width: number; height: number };

  constructor(scene: Phaser.Scene, playArea: { x: number; y: number; width: number; height: number }) {
    this.scene = scene;
    this.playArea = playArea;
  }

  private generateGoldNuggetShape(baseSize: number, variant: number): ShapePoint[] {
    const points: ShapePoint[] = [];
    const angles: number[] = [
      0, Math.PI/5, Math.PI/3, Math.PI/2, 2*Math.PI/3, 
      4*Math.PI/5, Math.PI, 6*Math.PI/5, 4*Math.PI/3, 
      3*Math.PI/2, 5*Math.PI/3, 7*Math.PI/4
    ];
    
    const radiusFactors: number[][] = [
      [1.0, 0.85, 0.95, 1.1, 0.9, 0.8, 0.7, 0.85, 0.95, 1.05, 0.9, 0.95],
      [0.9, 1.0, 1.1, 0.95, 0.8, 0.75, 0.85, 1.0, 1.05, 0.9, 0.85, 0.95],
      [1.1, 0.95, 0.85, 0.9, 1.0, 1.05, 0.9, 0.8, 0.9, 1.0, 1.1, 0.95],
      [0.85, 1.05, 1.0, 0.85, 0.9, 1.1, 1.0, 0.85, 0.95, 1.05, 0.9, 0.8]
    ];
    
    const factorIndex: number = variant % radiusFactors.length;
    const factors: number[] = radiusFactors[factorIndex];
    
    for (let i = 0; i < angles.length; i++) {
      const angle: number = angles[i];
      const factor: number = factors[i] + (Math.random() - 0.5) * 0.1;
      const radius: number = baseSize * factor;
      points.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius
      });
    }
    
    return points;
  }

  private generateStoneShape(baseSize: number, variant: number): ShapePoint[] {
    const points: ShapePoint[] = [];
    const numPoints: number = 9 + variant;
    const angleStep: number = (Math.PI * 2) / numPoints;
    
    const bumps: number[] = [];
    for (let i = 0; i < numPoints; i++) {
      bumps.push(0.7 + Math.random() * 0.5);
    }
    
    for (let i = 0; i < numPoints; i++) {
      const angle: number = i * angleStep;
      const bumpFactor: number = bumps[i];
      const smoothFactor: number = (bumps[(i - 1 + numPoints) % numPoints] + bumps[i] + bumps[(i + 1) % numPoints]) / 3;
      const finalFactor: number = bumpFactor * 0.6 + smoothFactor * 0.4;
      
      const radius: number = baseSize * finalFactor;
      points.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius
      });
    }
    
    return points;
  }

  private generateDiamondShape(baseSize: number, variant: number): ShapePoint[] {
    const points: ShapePoint[] = [];
    const tipExtension: number = 1.2 + variant * 0.1;
    const sideWidth: number = 0.65 + variant * 0.1;
    const midWidth: number = 0.85 + variant * 0.05;
    
    points.push({ x: 0, y: -baseSize * tipExtension });
    points.push({ x: baseSize * sideWidth * 0.5, y: -baseSize * 0.6 });
    points.push({ x: baseSize * midWidth, y: -baseSize * 0.3 });
    points.push({ x: baseSize * midWidth * 0.95, y: baseSize * 0.1 });
    points.push({ x: baseSize * sideWidth * 0.8, y: baseSize * 0.5 });
    points.push({ x: 0, y: baseSize * tipExtension * 0.9 });
    points.push({ x: -baseSize * sideWidth * 0.8, y: baseSize * 0.5 });
    points.push({ x: -baseSize * midWidth * 0.95, y: baseSize * 0.1 });
    points.push({ x: -baseSize * midWidth, y: -baseSize * 0.3 });
    points.push({ x: -baseSize * sideWidth * 0.5, y: -baseSize * 0.6 });
    
    return points;
  }

  public generateLevel(levelConfig: LevelConfig): void {
    this.clearMinerals();

    for (const mineralConfig of levelConfig.minerals) {
      const count: number = randomInt(mineralConfig.count.min, mineralConfig.count.max);
      for (let i = 0; i < count; i++) {
        this.createMineral(mineralConfig.type);
      }
    }
  }

  private createMineral(type: MineralType): void {
    const config = MINERAL_CONFIGS[type];
    const size: number = randomFloat(config.size.min, config.size.max);
    const shapeVariant: number = randomInt(0, config.shapeVariants - 1);
    const rotation: number = randomFloat(0, Math.PI * 2);
    
    const valueMultiplier: number = size / config.size.min;
    const value: number = Math.floor(config.baseValue * (0.8 + valueMultiplier * 0.4));
    const weight: number = Math.ceil(config.baseWeight * (0.8 + valueMultiplier * 0.4));

    const id: string = `mineral_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const mineral: Mineral = {
      id,
      type,
      x: 0,
      y: 0,
      size,
      value,
      weight,
      shapeVariant,
      rotation
    };

    this.findValidPosition(mineral);
    this.createMineralSprite(mineral);
    this.minerals.push(mineral);
  }

  private findValidPosition(mineral: Mineral): void {
    let attempts: number = 0;
    const maxAttempts: number = 100;

    while (attempts < maxAttempts) {
      const x: number = randomFloat(
        this.playArea.x + mineral.size,
        this.playArea.x + this.playArea.width - mineral.size
      );
      const y: number = randomFloat(
        this.playArea.y + mineral.size,
        this.playArea.y + this.playArea.height - mineral.size
      );

      let valid: boolean = true;
      for (const existing of this.minerals) {
        const dist: number = Math.sqrt((x - existing.x) ** 2 + (y - existing.y) ** 2);
        if (dist < mineral.size + existing.size + 15) {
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
    const container: Phaser.GameObjects.Container = this.scene.add.container(mineral.x, mineral.y);

    if (mineral.type === MineralType.DYNAMITE) {
      const body: Phaser.GameObjects.Ellipse = this.scene.add.ellipse(0, 0, mineral.size, mineral.size * 1.5, config.color);
      body.setStrokeStyle(3, 0x333333);
      
      const highlight: Phaser.GameObjects.Ellipse = this.scene.add.ellipse(-mineral.size * 0.25, -mineral.size * 0.3, mineral.size * 0.25, mineral.size * 0.5, 0xFF4500);
      highlight.setAlpha(0.6);
      
      const band: Phaser.GameObjects.Rectangle = this.scene.add.rectangle(0, mineral.size * 0.2, mineral.size, mineral.size * 0.3, 0xFFFFFF);
      const text: Phaser.GameObjects.Text = this.scene.add.text(0, mineral.size * 0.2, 'TNT', {
        fontFamily: 'Arial',
        fontSize: `${mineral.size * 0.35}px`,
        color: '#FF0000',
        fontStyle: 'bold'
      }).setOrigin(0.5);
      
      const fuse: Phaser.GameObjects.Line = this.scene.add.line(0, -mineral.size * 0.75, 0, 0, 0, -15, 0x8B4513);
      fuse.setLineWidth(3);
      
      const sparkContainer: Phaser.GameObjects.Container = this.scene.add.container(0, -mineral.size * 0.75 - 15);
      const spark: Phaser.GameObjects.Arc = this.scene.add.circle(0, 0, 4, 0xFFD700);
      spark.setStrokeStyle(2, 0xFF4500);
      sparkContainer.add(spark);
      
      this.scene.tweens.add({
        targets: spark,
        scale: { from: 0.8, to: 1.3 },
        alpha: { from: 0.7, to: 1 },
        duration: 200,
        yoyo: true,
        repeat: -1
      });
      
      container.add([body, highlight, band, text, fuse, sparkContainer]);
    } else {
      let shapePoints: ShapePoint[];
      
      if (mineral.type === MineralType.DIAMOND) {
        shapePoints = this.generateDiamondShape(mineral.size, mineral.shapeVariant);
      } else if (mineral.type === MineralType.GOLD_SMALL || 
                 mineral.type === MineralType.GOLD_MEDIUM || 
                 mineral.type === MineralType.GOLD_LARGE) {
        shapePoints = this.generateGoldNuggetShape(mineral.size, mineral.shapeVariant);
      } else {
        shapePoints = this.generateStoneShape(mineral.size, mineral.shapeVariant);
      }
      
      const flattenedPoints: number[] = [];
      shapePoints.forEach((p: ShapePoint) => {
        flattenedPoints.push(p.x, p.y);
      });
      
      const mineralShape: Phaser.GameObjects.Polygon = this.scene.add.polygon(0, 0, flattenedPoints, config.color);
      mineralShape.setStrokeStyle(2, 0x333333, 0.8);
      
      const highlightPoints: number[] = [];
      const highlightOffset: number = mineral.size * 0.1;
      for (let i = 0; i < shapePoints.length; i++) {
        const p: ShapePoint = shapePoints[i];
        const nextP: ShapePoint = shapePoints[(i + 1) % shapePoints.length];
        const midX: number = (p.x + nextP.x) / 2;
        const midY: number = (p.y + nextP.y) / 2;
        
        const angle: number = Math.atan2(midY, midX);
        highlightPoints.push(p.x - Math.cos(angle) * highlightOffset);
        highlightPoints.push(p.y - Math.sin(angle) * highlightOffset);
      }
      
      const highlight: Phaser.GameObjects.Polygon = this.scene.add.polygon(
        -mineral.size * 0.15, 
        -mineral.size * 0.15, 
        highlightPoints, 
        config.highlightColor
      );
      highlight.setAlpha(0.4);
      highlight.setScale(0.6);
      
      if (mineral.type === MineralType.DIAMOND) {
        const innerGlow: Phaser.GameObjects.Polygon = this.scene.add.polygon(0, 0, flattenedPoints, 0xFFFFFF);
        innerGlow.setAlpha(0.3);
        innerGlow.setScale(0.5);
        
        const sparkle1: Phaser.GameObjects.Arc = this.scene.add.circle(mineral.size * 0.2, -mineral.size * 0.3, mineral.size * 0.08, 0xFFFFFF);
        const sparkle2: Phaser.GameObjects.Arc = this.scene.add.circle(-mineral.size * 0.15, -mineral.size * 0.1, mineral.size * 0.06, 0xFFFFFF);
        sparkle1.setAlpha(0.9);
        sparkle2.setAlpha(0.7);
        
        this.scene.tweens.add({
          targets: [sparkle1, sparkle2],
          alpha: { from: 0.5, to: 1 },
          duration: 800,
          yoyo: true,
          repeat: -1
        });
        
        container.add([mineralShape, innerGlow, highlight, sparkle1, sparkle2]);
      } else if (mineral.type === MineralType.GOLD_SMALL || 
                 mineral.type === MineralType.GOLD_MEDIUM || 
                 mineral.type === MineralType.GOLD_LARGE) {
        const shineSpot: Phaser.GameObjects.Arc = this.scene.add.circle(
          -mineral.size * 0.25, 
          -mineral.size * 0.35, 
          mineral.size * 0.15, 
          0xFFFF00
        );
        shineSpot.setAlpha(0.5);
        
        const smallHighlight: Phaser.GameObjects.Arc = this.scene.add.circle(
          mineral.size * 0.15, 
          -mineral.size * 0.1, 
          mineral.size * 0.08, 
          0xFFFFFF
        );
        smallHighlight.setAlpha(0.4);
        
        container.add([mineralShape, highlight, shineSpot, smallHighlight]);
      } else {
        const textureDots: Phaser.GameObjects.Arc[] = [];
        for (let i = 0; i < 5; i++) {
          const dotX: number = (Math.random() - 0.5) * mineral.size * 1.2;
          const dotY: number = (Math.random() - 0.5) * mineral.size * 1.2;
          const dotSize: number = mineral.size * (0.08 + Math.random() * 0.1);
          const dot: Phaser.GameObjects.Arc = this.scene.add.circle(dotX, dotY, dotSize, 0x333333);
          dot.setAlpha(0.3 + Math.random() * 0.3);
          textureDots.push(dot);
        }
        
        container.add([mineralShape, highlight, ...textureDots]);
      }
      
      container.setRotation(mineral.rotation);
    }

    container.setData('mineralId', mineral.id);
    this.mineralSprites.set(mineral.id, container);
  }

  public checkCollision(hookX: number, hookY: number, hookRadius: number = 12): Mineral | null {
    for (const mineral of this.minerals) {
      const dist: number = Math.sqrt((hookX - mineral.x) ** 2 + (hookY - mineral.y) ** 2);
      if (dist < hookRadius + mineral.size * 0.85) {
        return mineral;
      }
    }
    return null;
  }

  public getMineralSprite(mineral: Mineral): Phaser.GameObjects.GameObject | undefined {
    return this.mineralSprites.get(mineral.id);
  }

  public detachMineral(mineral: Mineral): void {
    const index: number = this.minerals.findIndex((m: Mineral) => m.id === mineral.id);
    if (index !== -1) {
      this.minerals.splice(index, 1);
    }
    this.mineralSprites.delete(mineral.id);
  }

  public removeMineral(mineral: Mineral): void {
    const index: number = this.minerals.findIndex((m: Mineral) => m.id === mineral.id);
    if (index !== -1) {
      this.minerals.splice(index, 1);
    }

    const sprite: Phaser.GameObjects.GameObject | undefined = this.mineralSprites.get(mineral.id);
    if (sprite) {
      sprite.destroy();
      this.mineralSprites.delete(mineral.id);
    }
  }

  public playCollectAnimation(mineral: Mineral, callback: () => void): void {
    const sprite: Phaser.GameObjects.GameObject | undefined = this.mineralSprites.get(mineral.id);
    if (sprite) {
      this.scene.tweens.add({
        targets: sprite,
        scale: { from: 1, to: 0.05 },
        alpha: { from: 1, to: 0 },
        rotation: { from: (sprite as Phaser.GameObjects.Container).rotation, to: (sprite as Phaser.GameObjects.Container).rotation + Math.PI * 2 },
        duration: 400,
        ease: 'Back.easeIn',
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
    const sprite: Phaser.GameObjects.GameObject | undefined = this.mineralSprites.get(mineral.id);
    if (sprite) {
      const particles: Phaser.GameObjects.Particles.ParticleEmitter = this.scene.add.particles(0, 0, undefined, {
        x: mineral.x,
        y: mineral.y,
        speed: { min: -250, max: 250 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.8, end: 0 },
        lifespan: 600,
        quantity: 30,
        tint: [0xFF4500, 0xFFD700, 0xFF6347, 0x8B0000]
      });

      particles.explode();
      
      this.scene.tweens.add({
        targets: sprite,
        scale: { from: 1, to: 2.5 },
        alpha: { from: 1, to: 0 },
        duration: 500,
        ease: 'Expo.out',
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
      const sprite: Phaser.GameObjects.GameObject | undefined = this.mineralSprites.get(mineral.id);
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
