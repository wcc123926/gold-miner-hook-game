import Phaser from 'phaser';
import { Hook } from './Hook';

export class Miner {
  private scene: Phaser.Scene;
  private x: number;
  private y: number;
  private hook!: Hook;
  
  private container!: Phaser.GameObjects.Container;
  
  private body!: Phaser.GameObjects.Rectangle;
  private head!: Phaser.GameObjects.Arc;
  private hat!: Phaser.GameObjects.Rectangle;
  private hatBrim!: Phaser.GameObjects.Ellipse;
  private face!: Phaser.GameObjects.Arc;
  private leftEye!: Phaser.GameObjects.Arc;
  private rightEye!: Phaser.GameObjects.Arc;
  private mustache!: Phaser.GameObjects.Ellipse;
  private leftArm!: Phaser.GameObjects.Rectangle;
  private rightArm!: Phaser.GameObjects.Rectangle;
  private leftLeg!: Phaser.GameObjects.Rectangle;
  private rightLeg!: Phaser.GameObjects.Rectangle;
  private lamp!: Phaser.GameObjects.Arc;
  private lampLight!: Phaser.GameObjects.Arc;
  
  private blinkTimer: number = 0;
  private isBlinking: boolean = false;

  constructor(scene: Phaser.Scene, x: number, y: number, hook: Hook) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.hook = hook;
    this.createMiner();
  }

  private createMiner(): void {
    this.container = this.scene.add.container(this.x, this.y);
    this.container.setDepth(5);
    
    const scale: number = 0.7;
    
    this.leftLeg = this.scene.add.rectangle(-12 * scale, 40 * scale, 12 * scale, 20 * scale, 0x1E3A5F);
    this.leftLeg.setStrokeStyle(2, 0x142535);
    
    this.rightLeg = this.scene.add.rectangle(12 * scale, 40 * scale, 12 * scale, 20 * scale, 0x1E3A5F);
    this.rightLeg.setStrokeStyle(2, 0x142535);
    
    const bootLeft: Phaser.GameObjects.Rectangle = this.scene.add.rectangle(-12 * scale, 52 * scale, 16 * scale, 8 * scale, 0x4A2C0A);
    const bootRight: Phaser.GameObjects.Rectangle = this.scene.add.rectangle(12 * scale, 52 * scale, 16 * scale, 8 * scale, 0x4A2C0A);
    
    this.body = this.scene.add.rectangle(0, 10 * scale, 35 * scale, 35 * scale, 0xC19A6B);
    this.body.setStrokeStyle(2, 0x8B6914);
    
    const pocket: Phaser.GameObjects.Rectangle = this.scene.add.rectangle(8 * scale, 15 * scale, 10 * scale, 12 * scale, 0xA67C52);
    pocket.setStrokeStyle(1, 0x8B6914);
    
    this.leftArm = this.scene.add.rectangle(-25 * scale, 10 * scale, 8 * scale, 25 * scale, 0xC19A6B);
    this.leftArm.setStrokeStyle(2, 0x8B6914);
    this.leftArm.setOrigin(0.5, 0.2);
    
    this.rightArm = this.scene.add.rectangle(25 * scale, 10 * scale, 8 * scale, 25 * scale, 0xC19A6B);
    this.rightArm.setStrokeStyle(2, 0x8B6914);
    this.rightArm.setOrigin(0.5, 0.2);
    
    const leftHand: Phaser.GameObjects.Arc = this.scene.add.circle(-25 * scale, 25 * scale, 6 * scale, 0xFDBF6F);
    const rightHand: Phaser.GameObjects.Arc = this.scene.add.circle(25 * scale, 25 * scale, 6 * scale, 0xFDBF6F);
    
    this.head = this.scene.add.circle(0, -18 * scale, 18 * scale, 0xFDBF6F);
    this.head.setStrokeStyle(2, 0xD4A574);
    
    this.face = this.scene.add.circle(0, -15 * scale, 16 * scale, 0xFDBF6F);
    
    this.hat = this.scene.add.rectangle(0, -32 * scale, 30 * scale, 10 * scale, 0x8B4513);
    this.hat.setStrokeStyle(2, 0x654321);
    
    this.hatBrim = this.scene.add.ellipse(0, -26 * scale, 36 * scale, 6 * scale, 0xA0522D);
    this.hatBrim.setStrokeStyle(1, 0x654321);
    
    this.lamp = this.scene.add.circle(0, -38 * scale, 5 * scale, 0xFFD700);
    this.lamp.setStrokeStyle(1, 0xB8860B);
    
    this.lampLight = this.scene.add.circle(0, -38 * scale, 8 * scale, 0xFFFF00);
    this.lampLight.setAlpha(0.3);
    
    this.leftEye = this.scene.add.circle(-6 * scale, -18 * scale, 2.5 * scale, 0x000000);
    this.rightEye = this.scene.add.circle(6 * scale, -18 * scale, 2.5 * scale, 0x000000);
    
    const leftEyeWhite: Phaser.GameObjects.Arc = this.scene.add.circle(-6 * scale, -19 * scale, 4 * scale, 0xFFFFFF);
    const rightEyeWhite: Phaser.GameObjects.Arc = this.scene.add.circle(6 * scale, -19 * scale, 4 * scale, 0xFFFFFF);
    leftEyeWhite.setAlpha(0.8);
    rightEyeWhite.setAlpha(0.8);
    
    this.mustache = this.scene.add.ellipse(0, -8 * scale, 14 * scale, 5 * scale, 0x4A2500);
    
    const nose: Phaser.GameObjects.Arc = this.scene.add.circle(0, -13 * scale, 3 * scale, 0xE8A87C);
    
    this.container.add([
      this.leftLeg, this.rightLeg, bootLeft, bootRight,
      this.body, pocket,
      this.leftArm, this.rightArm, leftHand, rightHand,
      this.head, this.face,
      this.hat, this.hatBrim,
      this.lamp, this.lampLight,
      leftEyeWhite, rightEyeWhite,
      this.leftEye, this.rightEye,
      this.mustache, nose
    ]);
    
    this.startIdleAnimation();
  }

  private startIdleAnimation(): void {
    this.scene.tweens.add({
      targets: this.container,
      y: this.y - 2,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
    
    this.scene.tweens.add({
      targets: this.lampLight,
      alpha: { from: 0.2, to: 0.5 },
      scale: { from: 0.9, to: 1.1 },
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  public update(): void {
    this.blinkTimer += 1;
    if (this.blinkTimer > 180 && !this.isBlinking) {
      this.blink();
      this.blinkTimer = 0;
    }
    
    const hookAngle: number = this.hook.getAngle();
    const targetRotation: number = Phaser.Math.DegToRad(hookAngle * 0.15);
    
    this.container.setRotation(Phaser.Math.Linear(this.container.rotation, targetRotation, 0.05));
    
    const headTilt: number = Phaser.Math.DegToRad(hookAngle * 0.08);
    this.head.setRotation(headTilt);
  }

  private blink(): void {
    this.isBlinking = true;
    
    this.scene.tweens.add({
      targets: [this.leftEye, this.rightEye],
      scaleY: { from: 1, to: 0.1 },
      duration: 100,
      yoyo: true,
      onComplete: () => {
        this.isBlinking = false;
      }
    });
  }

  public onHookShoot(): void {
    this.scene.tweens.add({
      targets: this.rightArm,
      rotation: { from: 0, to: -0.8 },
      duration: 150,
      yoyo: true,
      ease: 'Power2'
    });
    
    this.scene.tweens.add({
      targets: this.container,
      scale: { from: 1, to: 1.05 },
      duration: 100,
      yoyo: true,
      ease: 'Power2'
    });
  }

  public onHookReturning(hasMineral: boolean): void {
    if (hasMineral) {
      this.scene.tweens.add({
        targets: this.leftArm,
        rotation: { from: 0, to: -0.5 },
        duration: 200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
      
      this.scene.tweens.add({
        targets: this.container,
        scaleY: { from: 1, to: 0.95 },
        duration: 300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }
  }

  public onHookReturned(): void {
    this.scene.tweens.killTweensOf(this.leftArm);
    this.scene.tweens.killTweensOf(this.container);
    
    this.scene.tweens.add({
      targets: [this.leftArm, this.rightArm],
      rotation: 0,
      duration: 200,
      ease: 'Power2'
    });
    
    this.scene.tweens.add({
      targets: this.container,
      scale: 1,
      scaleY: 1,
      duration: 200,
      ease: 'Elastic.Out'
    });
  }

  public getHookAngle(): number {
    return this.hook.getAngle();
  }

  public destroy(): void {
    this.container.destroy();
  }
}
