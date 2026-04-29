import Phaser from 'phaser';
import { Hook, HookState } from '../game/Hook';
import { MineralManager } from '../game/MineralManager';
import { SoundManager } from '../game/SoundManager';
import { Miner } from '../game/Miner';
import { GameState, LevelConfig, LEVEL_CONFIGS, Mineral, MineralType } from '../types';

export class GameScene extends Phaser.Scene {
  private hook!: Hook;
  private mineralManager!: MineralManager;
  private soundManager!: SoundManager;
  private miner!: Miner;
  
  private gameState!: GameState;
  private currentLevelConfig!: LevelConfig;
  
  private timerEvent!: Phaser.Time.TimerEvent;
  
  private topPanel!: Phaser.GameObjects.Container;
  private scoreText!: Phaser.GameObjects.Text;
  private targetScoreText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  
  private controlButtons!: Phaser.GameObjects.Container;
  private shootButton!: Phaser.GameObjects.Rectangle;
  private restartButton!: Phaser.GameObjects.Rectangle;
  
  private resultOverlay!: Phaser.GameObjects.Rectangle | null;
  private resultPanel!: Phaser.GameObjects.Container | null;
  
  private scorePopupTween: Phaser.Tweens.Tween | null = null;
  private scorePopupText: Phaser.GameObjects.Text | null = null;
  
  private backgroundElements: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('GameScene');
  }

  init(data: { level?: number }): void {
    const level: number = data.level || 1;
    const levelIndex: number = Math.min(level - 1, LEVEL_CONFIGS.length - 1);
    this.currentLevelConfig = LEVEL_CONFIGS[levelIndex];
    
    this.gameState = {
      currentLevel: level,
      score: 0,
      timeLeft: this.currentLevelConfig.timeLimit,
      isPlaying: true,
      isGameOver: false,
      isLevelComplete: false
    };
    
    this.resultOverlay = null;
    this.resultPanel = null;
    this.backgroundElements = [];
  }

  create(): void {
    this.createBackground();
    this.createTopPanel();
    this.createMineralManager();
    this.createHook();
    this.createMiner();
    this.createSoundManager();
    this.createControlButtons();
    this.createInputHandlers();
    this.startTimer();
    this.updateUI();
  }

  private createBackground(): void {
    const width: number = this.scale.width;
    const height: number = this.scale.height;

    const skyGradient: Phaser.GameObjects.Graphics = this.add.graphics();
    skyGradient.fillGradientStyle(0x87CEEB, 0x5DADE2, 0x5DADE2, 0x87CEEB, 1);
    skyGradient.fillRect(0, 0, width, 85);
    this.backgroundElements.push(skyGradient);

    const sun: Phaser.GameObjects.Arc = this.add.circle(width - 80, 50, 30, 0xFFD700);
    sun.setAlpha(0.8);
    const sunGlow: Phaser.GameObjects.Arc = this.add.circle(width - 80, 50, 45, 0xFFFF00);
    sunGlow.setAlpha(0.3);
    this.backgroundElements.push(sun, sunGlow);

    const clouds: Phaser.GameObjects.Arc[] = [];
    for (let i: number = 0; i < 3; i++) {
      const cloudX: number = 100 + i * 250 + Math.random() * 50;
      const cloudY: number = 30 + Math.random() * 30;
      const cloud1: Phaser.GameObjects.Arc = this.add.circle(cloudX, cloudY, 20, 0xFFFFFF);
      const cloud2: Phaser.GameObjects.Arc = this.add.circle(cloudX + 20, cloudY - 5, 25, 0xFFFFFF);
      const cloud3: Phaser.GameObjects.Arc = this.add.circle(cloudX + 40, cloudY, 22, 0xFFFFFF);
      const cloud4: Phaser.GameObjects.Arc = this.add.circle(cloudX + 20, cloudY + 10, 18, 0xFFFFFF);
      cloud1.setAlpha(0.9);
      cloud2.setAlpha(0.9);
      cloud3.setAlpha(0.9);
      cloud4.setAlpha(0.9);
      clouds.push(cloud1, cloud2, cloud3, cloud4);
    }
    this.backgroundElements.push(...clouds);

    const groundGradient: Phaser.GameObjects.Graphics = this.add.graphics();
    groundGradient.fillGradientStyle(0x8B4513, 0x654321, 0x4A2F1A, 0x8B4513, 1);
    groundGradient.fillRect(0, 85, width, height - 85);
    this.backgroundElements.push(groundGradient);

    for (let i: number = 0; i < 20; i++) {
      const rockX: number = Math.random() * width;
      const rockY: number = 85 + Math.random() * (height - 85);
      const rockSize: number = 3 + Math.random() * 8;
      const rock: Phaser.GameObjects.Arc = this.add.circle(rockX, rockY, rockSize, 0x3E2723);
      rock.setAlpha(0.3 + Math.random() * 0.3);
      this.backgroundElements.push(rock);
    }

    for (let layer: number = 0; layer < 3; layer++) {
      const layerY: number = 150 + layer * 120;
      const layerAlpha: number = 0.15 - layer * 0.04;
      
      const layerBg: Phaser.GameObjects.Graphics = this.add.graphics();
      layerBg.fillStyle(0x2E1B0F, layerAlpha);
      layerBg.fillRect(0, layerY, width, 100);
      this.backgroundElements.push(layerBg);
      
      for (let i: number = 0; i < 8; i++) {
        const veinX: number = Math.random() * width;
        const veinWidth: number = 30 + Math.random() * 60;
        const vein: Phaser.GameObjects.Rectangle = this.add.rectangle(veinX, layerY + 50, veinWidth, 8, 0x6B4423);
        vein.setAlpha(layerAlpha + 0.1);
        this.backgroundElements.push(vein);
      }
    }

    const mineBorder: Phaser.GameObjects.Graphics = this.add.graphics();
    mineBorder.lineStyle(4, 0x5D4037, 1);
    mineBorder.strokeRect(10, 85, width - 20, height - 200);
    this.backgroundElements.push(mineBorder);

    const mineCorner: Phaser.GameObjects.Graphics = this.add.graphics();
    mineCorner.fillStyle(0x4E342E, 1);
    mineCorner.fillRect(0, 0, width, 85);
    mineCorner.fillRect(0, height - 115, width, 115);
    this.backgroundElements.push(mineCorner);

    for (let i: number = 0; i < 3; i++) {
      const supportX: number = 100 + i * 300;
      const supportLeft: Phaser.GameObjects.Rectangle = this.add.rectangle(supportX, 70, 8, 30, 0x8B4513);
      const supportRight: Phaser.GameObjects.Rectangle = this.add.rectangle(supportX + 60, 70, 8, 30, 0x8B4513);
      const supportTop: Phaser.GameObjects.Rectangle = this.add.rectangle(supportX + 30, 55, 70, 10, 0xA0522D);
      supportLeft.setStrokeStyle(2, 0x654321);
      supportRight.setStrokeStyle(2, 0x654321);
      supportTop.setStrokeStyle(2, 0x654321);
      this.backgroundElements.push(supportLeft, supportRight, supportTop);
    }

    const topBorder: Phaser.GameObjects.Graphics = this.add.graphics();
    topBorder.lineStyle(2, 0xF39C12, 1);
    topBorder.strokeRect(5, 5, width - 10, 75);
    this.backgroundElements.push(topBorder);
  }

  private createTopPanel(): void {
    const width: number = this.scale.width;

    this.topPanel = this.add.container(0, 0);

    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#FFFFFF',
      fontStyle: 'bold'
    };

    const restartBg: Phaser.GameObjects.Rectangle = this.add.rectangle(width - 85, 42, 150, 50, 0xE74C3C);
    restartBg.setStrokeStyle(3, 0xC0392B);
    restartBg.setInteractive();
    this.restartButton = restartBg;

    const restartText: Phaser.GameObjects.Text = this.add.text(width - 85, 42, '重新开始', { ...style, fontSize: '18px' });
    restartText.setOrigin(0.5);

    this.topPanel.add([restartBg, restartText]);

    this.levelText = this.add.text(80, 42, `关卡 ${this.gameState.currentLevel}`, style);
    this.levelText.setOrigin(0.5);
    this.topPanel.add(this.levelText);

    this.scoreText = this.add.text(220, 42, `得分: 0`, { ...style, fontSize: '20px' });
    this.scoreText.setOrigin(0.5);
    this.topPanel.add(this.scoreText);

    this.targetScoreText = this.add.text(370, 42, `/ ${this.currentLevelConfig.targetScore}`, { ...style, fontSize: '16px', color: '#AAAAAA' });
    this.targetScoreText.setOrigin(0, 0.5);
    this.topPanel.add(this.targetScoreText);

    this.timeText = this.add.text(520, 42, `时间: ${this.gameState.timeLeft}s`, { ...style, fontSize: '20px' });
    this.timeText.setOrigin(0.5);
    this.topPanel.add(this.timeText);

    this.hintText = this.add.text(
      width / 2, 0,
      '空格 / 点击屏幕 / 点击下方按钮 发射钩子',
      { ...style, fontSize: '12px', color: '#FFD700' }
    );
    this.hintText.setOrigin(0.5, 0);
    this.topPanel.add(this.hintText);
  }

  private createMineralManager(): void {
    const width: number = this.scale.width;
    const height: number = this.scale.height;

    this.mineralManager = new MineralManager(this, {
      x: 20,
      y: 100,
      width: width - 40,
      height: height - 215
    });

    this.mineralManager.generateLevel(this.currentLevelConfig);
  }

  private createHook(): void {
    const width: number = this.scale.width;
    this.hook = new Hook(this, width / 2, 85);
  }

  private createMiner(): void {
    const width: number = this.scale.width;
    this.miner = new Miner(this, width / 2 - 60, 65, this.hook);
  }

  private createSoundManager(): void {
    this.soundManager = new SoundManager(this);
  }

  private createControlButtons(): void {
    const width: number = this.scale.width;
    const height: number = this.scale.height;

    this.controlButtons = this.add.container(0, 0);

    const buttonStyle = {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#FFFFFF',
      fontStyle: 'bold'
    };

    const shootBg: Phaser.GameObjects.Rectangle = this.add.rectangle(width / 2, height - 55, width - 40, 80, 0x27AE60);
    shootBg.setStrokeStyle(4, 0x2ECC71);
    shootBg.setInteractive();

    const shootText: Phaser.GameObjects.Text = this.add.text(width / 2, height - 55, '🎯 发射钩子', buttonStyle);
    shootText.setOrigin(0.5);

    this.controlButtons.add([shootBg, shootText]);
    this.shootButton = shootBg;
  }

  private createInputHandlers(): void {
    this.input.keyboard?.on('keydown-SPACE', () => {
      this.shootHook();
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y > 85 && pointer.y < this.scale.height - 115) {
        this.shootHook();
      }
    });

    this.shootButton.on('pointerdown', () => {
      this.soundManager.playClick();
      this.shootHook();
    });

    this.shootButton.on('pointerover', () => {
      this.shootButton.setFillStyle(0x2ECC71);
    });

    this.shootButton.on('pointerout', () => {
      this.shootButton.setFillStyle(0x27AE60);
    });

    this.restartButton.on('pointerdown', () => {
      this.soundManager.playClick();
      this.restartGame();
    });

    this.restartButton.on('pointerover', () => {
      this.restartButton.setFillStyle(0xC0392B);
    });

    this.restartButton.on('pointerout', () => {
      this.restartButton.setFillStyle(0xE74C3C);
    });
  }

  private shootHook(): void {
    if (!this.gameState.isPlaying || this.hook.isActive()) return;

    this.soundManager.playShoot();
    this.miner.onHookShoot();
    
    this.hook.shoot(
      (value: number, weight: number) => {
        console.log('Hook returned with value:', value, 'weight:', weight);
        this.miner.onHookReturned();
      },
      () => {
        console.log('Hook missed');
        this.miner.onHookReturned();
      },
      this.currentLevelConfig.hookSpeed,
      this.currentLevelConfig.hookReturnSpeed
    );
  }

  private startTimer(): void {
    this.timerEvent = this.time.addEvent({
      delay: 1000,
      callback: this.updateTimer,
      callbackScope: this,
      loop: true
    });
  }

  private updateTimer(): void {
    if (!this.gameState.isPlaying) return;

    this.gameState.timeLeft--;
    this.updateUI();

    if (this.gameState.timeLeft <= 0) {
      this.endGame(false);
    }
  }

  update(): void {
    if (!this.gameState.isPlaying) return;

    this.hook.update();
    this.miner.update();
    
    if (this.hook.isActive()) {
      this.hook.updateShoot();
      
      const hookState: HookState = this.hook.getState();
      if (hookState === HookState.RETURNING) {
        this.miner.onHookReturning(this.hook.hasAttachedMineral());
      }
      
      const hookPos: { x: number; y: number } = this.hook.getHookCollisionPoint();
      const hitMineral: Mineral | null = this.mineralManager.checkCollision(hookPos.x, hookPos.y, 15);
      
      if (hitMineral) {
        this.handleMineralCollision(hitMineral);
      }
    }
  }

  private handleMineralCollision(mineral: Mineral): void {
    this.soundManager.playCollect(mineral.type);
    this.showScorePopup(mineral.value, mineral.x, mineral.y);
    
    if (mineral.type === MineralType.DYNAMITE) {
      this.addScore(mineral.value);
      this.hook.attachMineral(mineral.value, mineral.weight);
      this.mineralManager.playExplosion(mineral, () => {});
    } else {
      const sprite: Phaser.GameObjects.GameObject | undefined = this.mineralManager.getMineralSprite(mineral);
      if (sprite && sprite instanceof Phaser.GameObjects.Container) {
        sprite.setDepth(3);
        this.mineralManager.detachMineral(mineral);
        this.hook.attachMineralWithSprite(mineral.value, mineral.weight, mineral, sprite);
        this.addScore(mineral.value);
      } else {
        this.addScore(mineral.value);
        this.hook.attachMineral(mineral.value, mineral.weight);
        this.mineralManager.playCollectAnimation(mineral, () => {});
      }
    }
  }

  private addScore(value: number): void {
    this.gameState.score += value;
    if (this.gameState.score < 0) {
      this.gameState.score = 0;
    }
    this.updateUI();

    if (this.gameState.score >= this.currentLevelConfig.targetScore) {
      this.endGame(true);
    }
  }

  private showScorePopup(value: number, x: number, y: number): void {
    if (this.scorePopupText) {
      this.scorePopupText.destroy();
    }
    if (this.scorePopupTween) {
      this.scorePopupTween.stop();
    }

    const text: string = value >= 0 ? `+${value}` : `${value}`;
    const color: string = value >= 0 ? '#00FF00' : '#FF0000';

    this.scorePopupText = this.add.text(x, y, text, {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: color,
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3
    });
    this.scorePopupText.setOrigin(0.5);
    this.scorePopupText.setDepth(10);

    this.scorePopupTween = this.tweens.add({
      targets: this.scorePopupText,
      y: y - 80,
      alpha: { from: 1, to: 0 },
      scale: { from: 1, to: 1.5 },
      duration: 1200,
      ease: 'Power2',
      onComplete: () => {
        if (this.scorePopupText) {
          this.scorePopupText.destroy();
          this.scorePopupText = null;
        }
      }
    });
  }

  private updateUI(): void {
    this.levelText.setText(`关卡 ${this.gameState.currentLevel}`);
    this.scoreText.setText(`得分: ${this.gameState.score}`);
    this.targetScoreText.setText(`/ ${this.currentLevelConfig.targetScore}`);
    
    if (this.gameState.timeLeft <= 10) {
      this.timeText.setColor('#FF0000');
      this.timeText.setFontSize(24);
    } else {
      this.timeText.setColor('#FFFFFF');
      this.timeText.setFontSize(20);
    }
    this.timeText.setText(`时间: ${this.gameState.timeLeft}s`);

    if (this.gameState.score >= this.currentLevelConfig.targetScore) {
      this.scoreText.setColor('#00FF00');
    } else {
      this.scoreText.setColor('#FFFFFF');
    }
  }

  private endGame(isWin: boolean): void {
    this.gameState.isPlaying = false;
    
    if (isWin) {
      this.gameState.isLevelComplete = true;
      this.soundManager.playWin();
      this.showResultScreen('🎉 恭喜过关！', true);
    } else {
      this.gameState.isGameOver = true;
      this.soundManager.playLose();
      this.showResultScreen('⏱ 时间到！', false);
    }
  }

  private showResultScreen(title: string, isWin: boolean): void {
    const width: number = this.scale.width;
    const height: number = this.scale.height;

    this.resultOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.85);
    this.resultOverlay.setDepth(200);
    this.resultOverlay.setInteractive();

    this.resultPanel = this.add.container(width / 2, height / 2);
    this.resultPanel.setDepth(201);

    const panelWidth: number = Math.min(400, width - 40);
    const panelHeight: number = isWin ? 280 : 220;

    const panelBg: Phaser.GameObjects.Rectangle = this.add.rectangle(0, 0, panelWidth, panelHeight, 0x2C3E50);
    panelBg.setStrokeStyle(6, isWin ? 0x2ECC71 : 0xE74C3C);
    this.resultPanel.add(panelBg);

    const titleStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: isWin ? '#2ECC71' : '#E74C3C',
      fontStyle: 'bold'
    };

    const titleText: Phaser.GameObjects.Text = this.add.text(0, -panelHeight / 2 + 50, title, titleStyle);
    titleText.setOrigin(0.5);
    this.resultPanel.add(titleText);

    const infoStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#FFFFFF'
    };

    const scoreInfo: Phaser.GameObjects.Text = this.add.text(
      0, -panelHeight / 2 + 100,
      `得分: ${this.gameState.score} / 目标: ${this.currentLevelConfig.targetScore}`,
      infoStyle
    );
    scoreInfo.setOrigin(0.5);
    this.resultPanel.add(scoreInfo);

    const buttonWidth: number = 140;
    const buttonHeight: number = 50;
    const buttonY: number = panelHeight / 2 - 50;

    const restartBg: Phaser.GameObjects.Rectangle = this.add.rectangle(-panelWidth / 4, buttonY, buttonWidth, buttonHeight, 0xE74C3C);
    restartBg.setStrokeStyle(4, 0xC0392B);
    restartBg.setInteractive();

    const restartText: Phaser.GameObjects.Text = this.add.text(-panelWidth / 4, buttonY, '重新开始', { ...infoStyle, fontStyle: 'bold' });
    restartText.setOrigin(0.5);

    this.resultPanel.add([restartBg, restartText]);

    restartBg.on('pointerdown', () => {
      this.soundManager.playClick();
      this.closeResultScreen();
      this.restartGame();
    });

    restartBg.on('pointerover', () => {
      restartBg.setFillStyle(0xC0392B);
    });

    restartBg.on('pointerout', () => {
      restartBg.setFillStyle(0xE74C3C);
    });

    if (isWin) {
      const nextBg: Phaser.GameObjects.Rectangle = this.add.rectangle(panelWidth / 4, buttonY, buttonWidth, buttonHeight, 0x3498DB);
      nextBg.setStrokeStyle(4, 0x2980B9);
      nextBg.setInteractive();

      const nextText: Phaser.GameObjects.Text = this.add.text(panelWidth / 4, buttonY, '下一关', { ...infoStyle, fontStyle: 'bold' });
      nextText.setOrigin(0.5);

      this.resultPanel.add([nextBg, nextText]);

      nextBg.on('pointerdown', () => {
        this.soundManager.playClick();
        this.closeResultScreen();
        this.nextLevel();
      });

      nextBg.on('pointerover', () => {
        nextBg.setFillStyle(0x2980B9);
      });

      nextBg.on('pointerout', () => {
        nextBg.setFillStyle(0x3498DB);
      });
    }
  }

  private closeResultScreen(): void {
    if (this.resultPanel) {
      this.resultPanel.destroy();
      this.resultPanel = null;
    }
    if (this.resultOverlay) {
      this.resultOverlay.destroy();
      this.resultOverlay = null;
    }
  }

  private restartGame(): void {
    this.closeResultScreen();
    this.scene.start('GameScene', { level: 1 });
  }

  private nextLevel(): void {
    const nextLevel: number = this.gameState.currentLevel + 1;
    const hasMoreLevels: boolean = nextLevel <= LEVEL_CONFIGS.length;
    
    if (hasMoreLevels) {
      this.scene.start('GameScene', { level: nextLevel });
    } else {
      this.showFinalWinScreen();
    }
  }

  private showFinalWinScreen(): void {
    this.closeResultScreen();
    
    const width: number = this.scale.width;
    const height: number = this.scale.height;

    this.resultOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.9);
    this.resultOverlay.setDepth(200);
    this.resultOverlay.setInteractive();

    this.resultPanel = this.add.container(width / 2, height / 2);
    this.resultPanel.setDepth(201);

    const panelWidth: number = Math.min(450, width - 40);
    const panelHeight: number = 320;

    const panelBg: Phaser.GameObjects.Rectangle = this.add.rectangle(0, 0, panelWidth, panelHeight, 0x2C3E50);
    panelBg.setStrokeStyle(6, 0xF39C12);
    this.resultPanel.add(panelBg);

    const titleStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '36px',
      color: '#F39C12',
      fontStyle: 'bold'
    };

    const titleText: Phaser.GameObjects.Text = this.add.text(0, -panelHeight / 2 + 60, '🏆 全部通关！🏆', titleStyle);
    titleText.setOrigin(0.5);
    this.resultPanel.add(titleText);

    const infoStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#FFFFFF'
    };

    const lines: string[] = [
      '恭喜你完成了所有关卡！',
      `最终得分: ${this.gameState.score}`,
      `总关卡数: ${LEVEL_CONFIGS.length}`
    ];

    if (this.resultPanel) {
      for (let i: number = 0; i < lines.length; i++) {
        const text: Phaser.GameObjects.Text = this.add.text(0, -panelHeight / 2 + 110 + i * 35, lines[i], infoStyle);
        text.setOrigin(0.5);
        this.resultPanel.add(text);
      }
    }

    const restartBg: Phaser.GameObjects.Rectangle = this.add.rectangle(0, panelHeight / 2 - 60, 180, 55, 0x3498DB);
    restartBg.setStrokeStyle(4, 0x2980B9);
    restartBg.setInteractive();

    const restartText: Phaser.GameObjects.Text = this.add.text(0, panelHeight / 2 - 60, '🔄 重新开始', { ...infoStyle, fontStyle: 'bold', fontSize: '20px' });
    restartText.setOrigin(0.5);

    this.resultPanel.add([restartBg, restartText]);

    restartBg.on('pointerdown', () => {
      this.soundManager.playClick();
      this.closeResultScreen();
      this.restartGame();
    });

    restartBg.on('pointerover', () => {
      restartBg.setFillStyle(0x2980B9);
    });

    restartBg.on('pointerout', () => {
      restartBg.setFillStyle(0x3498DB);
    });
  }

  destroy(): void {
    this.closeResultScreen();
    this.hook.destroy();
    this.mineralManager.destroy();
    this.soundManager.destroy();
    this.miner.destroy();
    if (this.timerEvent) {
      this.timerEvent.destroy();
    }
  }
}
