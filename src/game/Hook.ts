import Phaser from 'phaser';
import { degToRad } from '../utils';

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
  private angleSpeed: number = 1.5;
  private angleDirection: number = 1;
  private maxAngle: number = 70;
  private minAngle: number = -70;
  
  private rope!: Phaser.GameObjects.Line;
  private hookContainer!: Phaser.GameObjects.Container;
  private hookBase!: Phaser.GameObjects.Rectangle;
  private hookLeft!: Phaser.GameObjects.Triangle;
  private hookRight!: Phaser.GameObjects.Triangle;
  private hookTip!: Phaser.GameObjects.Triangle;
  private hookShine!: Phaser.GameObjects.Arc;
  
  private currentLength: number = 0;
  private maxLength: number = 450;
  private hookSpeed: number = 5;
  private baseReturnSpeed: number = 6;
  private currentReturnSpeed: number = 6;
  
  private state: HookState = HookState.SWINGING;
  private attachedMineralWeight: number = 0;
  private attachedMineralValue: number = 0;
  private onHookReturn?: (mineralValue: number, mineralWeight: number) => void;
  private onMiss?: () => void;
  
  private swingBobOffset: number = 0;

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
    this.rope.setDepth(1);
    
    const ropeStrand1: Phaser.GameObjects.Line = this.scene.add.line(
      this.anchorX, this.anchorY,
      0, 0, 0, 0,
      0xA0522D, 0.8
    );
    ropeStrand1.setLineWidth(1.5);
    ropeStrand1.setOrigin(0, 0);
    ropeStrand1.setDepth(1);
    
    const ropeStrand2: Phaser.GameObjects.Line = this.scene.add.line(
      this.anchorX, this.anchorY,
      0, 0, 0, 0,
      0x654321, 0.6
    );
    ropeStrand2.setLineWidth(1.5);
    ropeStrand2.setOrigin(0, 0);
    ropeStrand2.setDepth(1);
    
    this.hookContainer = this.scene.add.container(0, 0);
    this.hookContainer.setDepth(2);
    
    const hookSize: number = 14;
    
    this.hookBase = this.scene.add.rectangle(0, 0, hookSize * 0.6, hookSize * 0.4, 0x4A4A4A);
    this.hookBase.setStrokeStyle(2, 0x2F2F2F);
    
    this.hookLeft = this.scene.add.triangle(
      -hookSize * 0.5, hookSize * 0.1,
      0, 0,
      -hookSize * 0.3, hookSize * 0.8,
      -hookSize * 0.6, hookSize * 0.3,
      0x5A5A5A
    );
    this.hookLeft.setStrokeStyle(2, 0x2F2F2F);
    
    this.hookRight = this.scene.add.triangle(
      hookSize * 0.5, hookSize * 0.1,
      0, 0,
      hookSize * 0.3, hookSize * 0.8,
      hookSize * 0.6, hookSize * 0.3,
      0x5A5A5A
    );
    this.hookRight.setStrokeStyle(2, 0x2F2F2F);
    
    this.hookTip = this.scene.add.triangle(
      0, hookSize * 0.6,
      0, hookSize,
      -hookSize * 0.2, hookSize * 0.4,
      hookSize * 0.2, hookSize * 0.4,
      0x6A6A6A
    );
    this.hookTip.setStrokeStyle(2, 0x2F2F2F);
    
    this.hookShine = this.scene.add.circle(-hookSize * 0.2, -hookSize * 0.1, hookSize * 0.15, 0xC0C0C0);
    this.hookShine.setAlpha(0.6);
    
    this.hookContainer.add([
      this.hookBase, this.hookLeft, this.hookRight, 
      this.hookTip, this.hookShine
    ]);
    
    this.updateHookPosition();
  }

  private updateHookPosition(): void {
    const rad: number = degToRad(this.angle);
    const bobOffset: number = Math.sin(this.swingBobOffset) * 2;
    const effectiveLength: number = this.currentLength + bobOffset;
    
    const hookX: number = this.anchorX + Math.sin(rad) * effectiveLength;
    const hookY: number = this.anchorY + Math.cos(rad) * effectiveLength;

    this.rope.setTo(0, 0, Math.sin(rad) * this.currentLength, Math.cos(rad) * this.currentLength);
    this.hookContainer.setPosition(hookX, hookY);
    this.hookContainer.setRotation(rad);
    
    if (this.state === HookState.SWINGING) {
      const scale: number = 1 + Math.sin(this.swingBobOffset * 2) * 0.02;
      this.hookContainer.setScale(scale);
    }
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
      scale: { from: 1, to: 1.3 },
      duration: 100,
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
      const weightFactor: number = 1 / (1 + weight * 0.12);
      this.currentReturnSpeed = this.baseReturnSpeed * weightFactor;
      
      this.scene.tweens.add({
        targets: this.hookContainer,
        scaleY: { from: 1, to: 0.85 },
        scaleX: { from: 1, to: 1.15 },
        duration: 150,
        yoyo: true,
        ease: 'Elastic.Out'
      });
    }
  }

  private finishReturning(): void {
    this.state = HookState.SWINGING;
    this.currentLength = 0;
    const value: number = this.attachedMineralValue;
    const weight: number = this.attachedMineralWeight;
    this.attachedMineralValue = 0;
    this.attachedMineralWeight = 0;
    
    this.scene.tweens.add({
      targets: this.hookContainer,
      scale: { from: 0.9, to: 1 },
      duration: 200,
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

  public isActive(): boolean {
    return this.state === HookState.SHOOTING || this.state === HookState.RETURNING;
  }

  public getState(): HookState {
    return this.state;
  }

  public destroy(): void {
    this.rope.destroy();
    this.hookContainer.destroy();
  }
}
