import Phaser from 'phaser';
import { degToRad } from '../utils';

export class Hook {
  private scene: Phaser.Scene;
  private anchorX: number;
  private anchorY: number;
  private angle: number = 0;
  private angleSpeed: number = 2;
  private angleDirection: number = 1;
  private maxAngle: number = 75;
  private minAngle: number = -75;
  
  private rope!: Phaser.GameObjects.Line;
  private hookSprite!: Phaser.GameObjects.Arc;
  
  private trajectoryLine!: Phaser.GameObjects.Line;
  private trajectoryEnd!: Phaser.GameObjects.Arc;
  
  private currentLength: number = 0;
  private maxLength: number = 400;
  private hookSpeed: number = 5;
  private baseReturnSpeed: number = 6;
  private currentReturnSpeed: number = 6;
  
  private isShooting: boolean = false;
  private isReturning: boolean = false;
  private attachedMineralWeight: number = 0;
  private attachedMineralValue: number = 0;
  private onHookReturn?: (mineralValue: number, mineralWeight: number) => void;
  private onMiss?: () => void;

  constructor(scene: Phaser.Scene, anchorX: number, anchorY: number) {
    this.scene = scene;
    this.anchorX = anchorX;
    this.anchorY = anchorY;
    this.createGraphics();
  }

  private createGraphics(): void {
    this.trajectoryLine = this.scene.add.line(
      this.anchorX, this.anchorY,
      0, 0, 0, 0,
      0xFFFFFF, 0.4
    );
    this.trajectoryLine.setLineWidth(2, 10);
    this.trajectoryLine.setOrigin(0, 0);
    this.trajectoryLine.setAlpha(0.6);

    this.trajectoryEnd = this.scene.add.circle(0, 0, 6, 0xFFFFFF, 0.4);
    this.trajectoryEnd.setStrokeStyle(2, 0xFFFFFF, 0.6);

    this.rope = this.scene.add.line(
      this.anchorX, this.anchorY,
      0, 0, 0, 0,
      0x8B4513, 1
    );
    this.rope.setLineWidth(3);
    this.rope.setOrigin(0, 0);

    this.hookSprite = this.scene.add.circle(0, 0, 10, 0x333333);
    this.hookSprite.setStrokeStyle(3, 0xFFD700);
    
    this.updateHookPosition();
  }

  private updateHookPosition(): void {
    const rad = degToRad(this.angle);
    const hookX = this.anchorX + Math.sin(rad) * this.currentLength;
    const hookY = this.anchorY + Math.cos(rad) * this.currentLength;

    this.rope.setTo(0, 0, Math.sin(rad) * this.currentLength, Math.cos(rad) * this.currentLength);
    this.hookSprite.setPosition(hookX, hookY);

    if (!this.isShooting && !this.isReturning) {
      const previewLength = this.maxLength;
      const endX = this.anchorX + Math.sin(rad) * previewLength;
      const endY = this.anchorY + Math.cos(rad) * previewLength;
      
      this.trajectoryLine.setTo(0, 0, Math.sin(rad) * previewLength, Math.cos(rad) * previewLength);
      this.trajectoryEnd.setPosition(endX, endY);
      this.trajectoryLine.setAlpha(0.5 + Math.sin(Date.now() / 300) * 0.2);
    }
  }

  public update(): void {
    if (!this.isShooting && !this.isReturning) {
      this.angle += this.angleSpeed * this.angleDirection;
      
      if (this.angle >= this.maxAngle) {
        this.angle = this.maxAngle;
        this.angleDirection = -1;
      } else if (this.angle <= this.minAngle) {
        this.angle = this.minAngle;
        this.angleDirection = 1;
      }
      
      this.updateHookPosition();
    }
  }

  public shoot(onHookReturn: (value: number, weight: number) => void, onMiss: () => void, hookSpeed: number, baseReturnSpeed: number): void {
    if (this.isShooting || this.isReturning) return;
    
    this.isShooting = true;
    this.hookSpeed = hookSpeed;
    this.baseReturnSpeed = baseReturnSpeed;
    this.currentReturnSpeed = baseReturnSpeed;
    this.onHookReturn = onHookReturn;
    this.onMiss = onMiss;
    
    this.trajectoryLine.setAlpha(0);
    this.trajectoryEnd.setAlpha(0);
  }

  public updateShoot(): void {
    if (this.isShooting) {
      this.currentLength += this.hookSpeed;
      this.updateHookPosition();

      if (this.currentLength >= this.maxLength) {
        this.startReturning(0, 0);
      }
    } else if (this.isReturning) {
      this.currentLength -= this.currentReturnSpeed;
      this.updateHookPosition();

      if (this.currentLength <= 0) {
        this.finishReturning();
      }
    }
  }

  public attachMineral(value: number, weight: number): void {
    if (!this.isShooting) return;
    
    this.attachedMineralValue = value;
    this.attachedMineralWeight = weight;
    this.startReturning(value, weight);
  }

  private startReturning(value: number, weight: number): void {
    this.isShooting = false;
    this.isReturning = true;
    
    if (weight > 0) {
      const weightFactor = 1 / (1 + weight * 0.15);
      this.currentReturnSpeed = this.baseReturnSpeed * weightFactor;
    }
  }

  private finishReturning(): void {
    this.isReturning = false;
    this.currentLength = 0;
    const value = this.attachedMineralValue;
    const weight = this.attachedMineralWeight;
    this.attachedMineralValue = 0;
    this.attachedMineralWeight = 0;
    
    this.trajectoryLine.setAlpha(0.5);
    this.trajectoryEnd.setAlpha(0.4);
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
    const rad = degToRad(this.angle);
    return {
      x: this.anchorX + Math.sin(rad) * this.currentLength,
      y: this.anchorY + Math.cos(rad) * this.currentLength
    };
  }

  public isActive(): boolean {
    return this.isShooting || this.isReturning;
  }

  public destroy(): void {
    this.trajectoryLine.destroy();
    this.trajectoryEnd.destroy();
    this.rope.destroy();
    this.hookSprite.destroy();
  }
}
