import Phaser from 'phaser';
import { degToRad, radToDeg } from '../utils';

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
  
  private currentLength: number = 0;
  private maxLength: number = 400;
  private hookSpeed: number = 5;
  private baseReturnSpeed: number = 6;
  private currentReturnSpeed: number = 6;
  
  private isShooting: boolean = false;
  private isReturning: boolean = false;
  private attachedMineralWeight: number = 0;
  private onHookReturn?: (mineralValue: number, mineralWeight: number) => void;
  private onMiss?: () => void;

  constructor(scene: Phaser.Scene, anchorX: number, anchorY: number) {
    this.scene = scene;
    this.anchorX = anchorX;
    this.anchorY = anchorY;
    this.createGraphics();
  }

  private createGraphics(): void {
    this.rope = this.scene.add.line(
      this.anchorX, this.anchorY,
      0, 0, 0, 0,
      0x8B4513, 1
    );
    this.rope.setLineWidth(3);
    this.rope.setOrigin(0, 0);

    this.hookSprite = this.scene.add.circle(0, 0, 8, 0x333333);
    this.hookSprite.setStrokeStyle(2, 0x666666);
    
    this.updateHookPosition();
  }

  private updateHookPosition(): void {
    const rad = degToRad(this.angle);
    const hookX = this.anchorX + Math.sin(rad) * this.currentLength;
    const hookY = this.anchorY + Math.cos(rad) * this.currentLength;

    this.rope.setTo(0, 0, Math.sin(rad) * this.currentLength, Math.cos(rad) * this.currentLength);
    this.hookSprite.setPosition(hookX, hookY);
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
    const weight = this.attachedMineralWeight;
    this.attachedMineralWeight = 0;
    this.updateHookPosition();
    
    if (this.onHookReturn) {
      this.onHookReturn(weight > 0 ? (this.onHookReturn as any).mineralValue : 0, weight);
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

  public setHookReturnCallback(callback: (value: number, weight: number) => void): void {
    this.onHookReturn = callback;
  }

  public setMissCallback(callback: () => void): void {
    this.onMiss = callback;
  }

  public setMineralValue(value: number): void {
    (this.onHookReturn as any).mineralValue = value;
  }

  public destroy(): void {
    this.rope.destroy();
    this.hookSprite.destroy();
  }
}
