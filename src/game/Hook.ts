import Phaser from 'phaser';
import { degToRad } from '../utils';
import { Mineral } from '../types';

export enum HookState {
  IDLE = 'idle',
  SWINGING = 'swinging',
  SHOOTING = 'shooting',
  RETURNING = 'returning'
}

export class Hook {
  private scene: Phaser.Scene;
  private anchorX: number;
  private anchorY: number;
  
  private angle: number = 0;
  private angleSpeed: number = 1.2;
  private angleDirection: number = 1;
  private maxAngle: number = 70;
  private minAngle: number = -70;
  
  private ropeLines: Phaser.GameObjects.Line[] = [];
  private hookContainer!: Phaser.GameObjects.Container;
  
  private hookEye!: Phaser.GameObjects.Arc;
  private hookShank!: Phaser.GameObjects.Rectangle;
  private hookJawOuter!: Phaser.GameObjects.Graphics;
  private hookJawInner!: Phaser.GameObjects.Graphics;
  private hookTipPoint!: Phaser.GameObjects.Triangle;
  private hookShine!: Phaser.GameObjects.Arc;
  
  private trailDots: Phaser.GameObjects.Arc[] = [];
  private trailMaxLength: number = 8;
  
  private currentLength: number = 0;
  private maxLength: number = 450;
  private hookSpeed: number = 5;
  private baseReturnSpeed: number = 6;
  private currentReturnSpeed: number = 6;
  
  private state: HookState = HookState.SWINGING;
  private attachedMineralWeight: number = 0;
  private attachedMineralValue: number = 0;
  private attachedMineral: Mineral | null = null;
  private attachedMineralSprite: Phaser.GameObjects.Container | null = null;
  
  private onHookReturn?: (mineralValue: number, mineralWeight: number) => void;
  private onMiss?: () => void;
  
  private swingBobOffset: number = 0;

  constructor(scene: Phaser.Scene, anchorX: number, anchorY: number) {
    this.scene = scene;
    this.anchorX = anchorX;
    this.anchorY = anchorY;
    this.createGraphics();
  }

  private getWeightFactor(weight: number): number {
    if (weight <= 1) {
      return 0.95;
    } else if (weight <= 2) {
      return 0.85;
    } else if (weight <= 4) {
      return 0.65;
    } else if (weight <= 7) {
      return 0.4;
    } else if (weight <= 10) {
      return 0.25;
    } else {
      return 0.15;
    }
  }

  private createGraphics(): void {
    const ropeColors: number[] = [0x8B4513, 0xA0522D, 0x654321];
    const ropeWidths: number[] = [3, 1.5, 1.5];
    const ropeOffsets: number[] = [0, -1.5, 1.5];
    
    for (let i: number = 0; i < 3; i++) {
      const rope: Phaser.GameObjects.Line = this.scene.add.line(
        this.anchorX + ropeOffsets[i], this.anchorY,
        0, 0, 0, 0,
        ropeColors[i], 1
      );
      rope.setLineWidth(ropeWidths[i]);
      rope.setOrigin(0, 0);
      rope.setDepth(1);
      this.ropeLines.push(rope);
    }
    
    this.hookContainer = this.scene.add.container(0, 0);
    this.hookContainer.setDepth(2);
    
    this.createJCraneHook();
    this.createTrail();
    this.updateHookPosition();
  }

  private createJCraneHook(): void {
    const hookSize: number = 20;
    
    this.hookEye = this.scene.add.circle(0, -hookSize * 0.8, hookSize * 0.25, 0x5A5A5A);
    this.hookEye.setStrokeStyle(2, 0x2F2F2F);
    
    const innerEye: Phaser.GameObjects.Arc = this.scene.add.circle(0, -hookSize * 0.8, hookSize * 0.12, 0x3A3A3A);
    
    this.hookShank = this.scene.add.rectangle(0, 0, hookSize * 0.3, hookSize * 0.7, 0x6A6A6A);
    this.hookShank.setStrokeStyle(2, 0x2F2F2F);
    
    const jawOuterPoints: number[] = [
      -hookSize * 0.15, hookSize * 0.25,
      hookSize * 0.15, hookSize * 0.25,
      hookSize * 0.15, hookSize * 0.35,
      hookSize * 0.15, hookSize * 0.55,
      hookSize * 0.05, hookSize * 0.65,
      -hookSize * 0.15, hookSize * 0.7,
      -hookSize * 0.35, hookSize * 0.65,
      -hookSize * 0.5, hookSize * 0.5,
      -hookSize * 0.52, hookSize * 0.35,
      -hookSize * 0.5, hookSize * 0.1,
      -hookSize * 0.35, hookSize * 0.15,
      -hookSize * 0.25, hookSize * 0.35,
      -hookSize * 0.15, hookSize * 0.35
    ];
    
    this.hookJawOuter = this.scene.add.graphics();
    this.hookJawOuter.fillStyle(0x6A6A6A, 1);
    this.hookJawOuter.lineStyle(3, 0x4A4A4A, 1);
    this.hookJawOuter.beginPath();
    this.hookJawOuter.moveTo(jawOuterPoints[0], jawOuterPoints[1]);
    for (let i: number = 2; i < jawOuterPoints.length; i += 2) {
      this.hookJawOuter.lineTo(jawOuterPoints[i], jawOuterPoints[i + 1]);
    }
    this.hookJawOuter.closePath();
    this.hookJawOuter.fillPath();
    this.hookJawOuter.strokePath();
    
    const jawInnerPoints: number[] = [
      -hookSize * 0.1, hookSize * 0.35,
      -hookSize * 0.18, hookSize * 0.2,
      -hookSize * 0.3, hookSize * 0.25,
      -hookSize * 0.38, hookSize * 0.4,
      -hookSize * 0.38, hookSize * 0.55,
      -hookSize * 0.28, hookSize * 0.6,
      -hookSize * 0.1, hookSize * 0.45
    ];
    
    this.hookJawInner = this.scene.add.graphics();
    this.hookJawInner.fillStyle(0x4A4A4A, 1);
    this.hookJawInner.beginPath();
    this.hookJawInner.moveTo(jawInnerPoints[0], jawInnerPoints[1]);
    for (let i: number = 2; i < jawInnerPoints.length; i += 2) {
      this.hookJawInner.lineTo(jawInnerPoints[i], jawInnerPoints[i + 1]);
    }
    this.hookJawInner.closePath();
    this.hookJawInner.fillPath();
    
    this.hookTipPoint = this.scene.add.triangle(
      -hookSize * 0.48, hookSize * 0.08,
      -hookSize * 0.6, hookSize * 0.05,
      -hookSize * 0.38, hookSize * 0.18,
      -hookSize * 0.38, hookSize * 0.02,
      0x7A7A7A
    );
    this.hookTipPoint.setStrokeStyle(1, 0x2F2F2F);
    
    const tipHighlight: Phaser.GameObjects.Arc = this.scene.add.circle(
      -hookSize * 0.5, hookSize * 0.1, hookSize * 0.06, 0x9A9A9A
    );
    tipHighlight.setAlpha(0.7);
    
    this.hookShine = this.scene.add.circle(
      hookSize * 0.05, -hookSize * 0.3, hookSize * 0.1, 0xB0B0B0
    );
    this.hookShine.setAlpha(0.6);
    
    const directionArrow: Phaser.GameObjects.Triangle = this.scene.add.triangle(
      0, -hookSize * 1.0,
      0, -hookSize * 1.35,
      -hookSize * 0.12, -hookSize * 1.15,
      hookSize * 0.12, -hookSize * 1.15,
      0xFFD700
    );
    directionArrow.setAlpha(0.4);
    
    const hookBase: Phaser.GameObjects.Graphics = this.scene.add.graphics();
    hookBase.fillStyle(0x6A6A6A, 1);
    hookBase.lineStyle(2, 0x2F2F2F, 1);
    hookBase.beginPath();
    hookBase.moveTo(-hookSize * 0.2, -hookSize * 0.55);
    hookBase.lineTo(hookSize * 0.2, -hookSize * 0.55);
    hookBase.lineTo(hookSize * 0.15, -hookSize * 0.35);
    hookBase.lineTo(-hookSize * 0.15, -hookSize * 0.35);
    hookBase.closePath();
    hookBase.fillPath();
    hookBase.strokePath();
    
    this.hookContainer.add([
      this.hookEye, innerEye,
      hookBase,
      this.hookShank,
      this.hookJawOuter, this.hookJawInner,
      this.hookTipPoint, tipHighlight,
      this.hookShine,
      directionArrow
    ]);
  }

  private createTrail(): void {
    for (let i: number = 0; i < this.trailMaxLength; i++) {
      const dot: Phaser.GameObjects.Arc = this.scene.add.circle(0, 0, 3 - i * 0.2, 0xFFD700);
      dot.setAlpha(0.6 - i * 0.06);
      dot.setVisible(false);
      dot.setDepth(0);
      this.trailDots.push(dot);
    }
  }

  private updateTrail(): void {
    if (this.state === HookState.SHOOTING || this.state === HookState.RETURNING) {
      const rad: number = degToRad(this.angle);
      const hookX: number = this.anchorX + Math.sin(rad) * this.currentLength;
      const hookY: number = this.anchorY + Math.cos(rad) * this.currentLength;
      
      for (let i: number = 0; i < this.trailMaxLength; i++) {
        const offset: number = (i + 1) * 8;
        const trailX: number = hookX - Math.sin(rad) * offset;
        const trailY: number = hookY - Math.cos(rad) * offset;
        
        if (this.currentLength > offset * 1.5) {
          this.trailDots[i].setPosition(trailX, trailY);
          this.trailDots[i].setVisible(true);
        } else {
          this.trailDots[i].setVisible(false);
        }
      }
    } else {
      for (const dot of this.trailDots) {
        dot.setVisible(false);
      }
    }
  }

  private updateHookPosition(): void {
    const rad: number = degToRad(this.angle);
    const bobOffset: number = Math.sin(this.swingBobOffset) * 2;
    const effectiveLength: number = this.currentLength + bobOffset;
    
    const hookX: number = this.anchorX + Math.sin(rad) * effectiveLength;
    const hookY: number = this.anchorY + Math.cos(rad) * effectiveLength;

    for (let i: number = 0; i < this.ropeLines.length; i++) {
      const offsets: number[] = [0, -1.5, 1.5];
      const ropeX: number = this.anchorX + offsets[i] * Math.cos(rad);
      const ropeY: number = this.anchorY - offsets[i] * Math.sin(rad);
      
      this.ropeLines[i].setPosition(ropeX, ropeY);
      this.ropeLines[i].setTo(0, 0, Math.sin(rad) * this.currentLength, Math.cos(rad) * this.currentLength);
    }
    
    this.hookContainer.setPosition(hookX, hookY);
    this.hookContainer.setRotation(rad);
    
    if (this.state === HookState.SWINGING) {
      const scale: number = 1 + Math.sin(this.swingBobOffset * 2) * 0.015;
      this.hookContainer.setScale(scale);
    }
    
    this.updateTrail();
    
    if (this.attachedMineralSprite && this.state === HookState.RETURNING) {
      this.updateAttachedMineralPosition();
    }
  }

  private updateAttachedMineralPosition(): void {
    if (!this.attachedMineralSprite || !this.attachedMineral) return;
    
    const rad: number = degToRad(this.angle);
    const hookX: number = this.anchorX + Math.sin(rad) * this.currentLength;
    const hookY: number = this.anchorY + Math.cos(rad) * this.currentLength;
    
    const jawRad: number = rad + Math.PI * 0.4;
    const offset: number = this.attachedMineral.size * 0.3;
    
    const mineralX: number = hookX + Math.cos(jawRad) * offset;
    const mineralY: number = hookY + Math.sin(jawRad) * offset;
    
    this.attachedMineralSprite.setPosition(mineralX, mineralY);
    this.attachedMineralSprite.setRotation(jawRad + this.attachedMineral.rotation);
  }

  public attachMineralWithSprite(
    value: number, 
    weight: number, 
    mineral: Mineral,
    sprite: Phaser.GameObjects.Container
  ): void {
    if (this.state !== HookState.SHOOTING) return;
    
    this.attachedMineralValue = value;
    this.attachedMineralWeight = weight;
    this.attachedMineral = mineral;
    this.attachedMineralSprite = sprite;
    this.startReturning(value, weight);
  }

  public update(): void {
    if (this.state === HookState.SWINGING) {
      this.angle += this.angleSpeed * this.angleDirection;
      this.swingBobOffset += 0.08;
      
      if (this.angle >= this.maxAngle) {
        this.angle = this.maxAngle;
        this.angleDirection = -1;
      } else if (this.angle <= this.minAngle) {
        this.angle = this.minAngle;
        this.angleDirection = 1;
      }
      
      this.updateHookPosition();
    } else if (this.state === HookState.SHOOTING || this.state === HookState.RETURNING) {
      this.swingBobOffset += 0.05;
    }
  }

  public shoot(
    onHookReturn: (value: number, weight: number) => void, 
    onMiss: () => void, 
    hookSpeed: number, 
    baseReturnSpeed: number
  ): void {
    if (this.state === HookState.SHOOTING || this.state === HookState.RETURNING) return;
    
    this.state = HookState.SHOOTING;
    this.hookSpeed = hookSpeed;
    this.baseReturnSpeed = baseReturnSpeed;
    this.currentReturnSpeed = baseReturnSpeed;
    this.onHookReturn = onHookReturn;
    this.onMiss = onMiss;
    
    this.animateHookShoot();
  }

  private animateHookShoot(): void {
    this.scene.tweens.add({
      targets: this.hookContainer,
      scale: { from: 1, to: 1.25 },
      duration: 120,
      yoyo: true,
      ease: 'Power2'
    });
  }

  public updateShoot(): void {
    if (this.state === HookState.SHOOTING) {
      this.currentLength += this.hookSpeed;
      this.updateHookPosition();

      if (this.currentLength >= this.maxLength) {
        this.startReturning(0, 0);
      }
    } else if (this.state === HookState.RETURNING) {
      this.currentLength -= this.currentReturnSpeed;
      this.updateHookPosition();

      if (this.currentLength <= 0) {
        this.finishReturning();
      }
    }
  }

  public attachMineral(value: number, weight: number): void {
    if (this.state !== HookState.SHOOTING) return;
    
    this.attachedMineralValue = value;
    this.attachedMineralWeight = weight;
    this.startReturning(value, weight);
  }

  private startReturning(_value: number, weight: number): void {
    this.state = HookState.RETURNING;
    
    if (weight > 0) {
      const weightFactor: number = this.getWeightFactor(weight);
      this.currentReturnSpeed = this.baseReturnSpeed * weightFactor;
      
      this.scene.tweens.add({
        targets: this.hookContainer,
        scaleY: { from: 1, to: 0.88 },
        scaleX: { from: 1, to: 1.12 },
        duration: 200,
        yoyo: true,
        ease: 'Elastic.Out'
      });
      
      for (const rope of this.ropeLines) {
        this.scene.tweens.add({
          targets: rope,
          scaleY: { from: 1, to: 0.95 },
          duration: 300,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut'
        });
      }
    }
  }

  private finishReturning(): void {
    this.state = HookState.SWINGING;
    this.currentLength = 0;
    const value: number = this.attachedMineralValue;
    const weight: number = this.attachedMineralWeight;
    this.attachedMineralValue = 0;
    this.attachedMineralWeight = 0;
    
    if (this.attachedMineralSprite) {
      this.attachedMineralSprite.destroy();
      this.attachedMineralSprite = null;
    }
    this.attachedMineral = null;
    
    for (const rope of this.ropeLines) {
      this.scene.tweens.killTweensOf(rope);
      rope.setScale(1);
    }
    
    for (const dot of this.trailDots) {
      dot.setVisible(false);
    }
    
    this.scene.tweens.add({
      targets: this.hookContainer,
      scale: { from: 0.92, to: 1 },
      duration: 250,
      ease: 'Elastic.Out'
    });
    
    this.updateHookPosition();
    
    if (this.onHookReturn) {
      this.onHookReturn(value, weight);
    }
    
    if (weight === 0 && this.onMiss) {
      this.onMiss();
    }
  }

  public getAngle(): number {
    return this.angle;
  }

  public getHookPosition(): { x: number; y: number } {
    const rad: number = degToRad(this.angle);
    return {
      x: this.anchorX + Math.sin(rad) * this.currentLength,
      y: this.anchorY + Math.cos(rad) * this.currentLength
    };
  }

  public getHookCollisionPoint(): { x: number; y: number } {
    const rad: number = degToRad(this.angle);
    const hookX: number = this.anchorX + Math.sin(rad) * this.currentLength;
    const hookY: number = this.anchorY + Math.cos(rad) * this.currentLength;
    
    const jawRad: number = rad + Math.PI * 0.4;
    return {
      x: hookX + Math.cos(jawRad) * 15,
      y: hookY + Math.sin(jawRad) * 15
    };
  }

  public isActive(): boolean {
    return this.state === HookState.SHOOTING || this.state === HookState.RETURNING;
  }

  public getState(): HookState {
    return this.state;
  }

  public hasAttachedMineral(): boolean {
    return this.attachedMineralWeight > 0;
  }

  public destroy(): void {
    for (const rope of this.ropeLines) {
      rope.destroy();
    }
    for (const dot of this.trailDots) {
      dot.destroy();
    }
    this.hookContainer.destroy();
    if (this.attachedMineralSprite) {
      this.attachedMineralSprite.destroy();
    }
  }
}
