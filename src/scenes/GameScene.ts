import Phaser from 'phaser';
import { Hook } from '../game/Hook';
import { MineralManager } from '../game/MineralManager';
import { SoundManager } from '../game/SoundManager';
import { GameState, LevelConfig, LEVEL_CONFIGS, Mineral, MineralType, MINERAL_CONFIGS } from '../types';

export class GameScene extends Phaser.Scene {
  private hook!: Hook;
  private mineralManager!: MineralManager;
  private soundManager!: SoundManager;
  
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
  private shootButtonText!: Phaser.GameObjects.Text;
  private restartButton!: Phaser.GameObjects.Rectangle;
  private restartButtonText!: Phaser.GameObjects.Text;
  
  private resultOverlay!: Phaser.GameObjects.Rectangle | null;
  private resultPanel!: Phaser.GameObjects.Container | null;
  private resultRestartButton!: Phaser.GameObjects.Rectangle | null;
  private resultNextButton!: Phaser.GameObjects.Rectangle | null;
  
  private scorePopupTween: Phaser.Tweens.Tween | null = null;
  private scorePopupText: Phaser.GameObjects.Text | null = null;

  constructor() {
    super('GameScene');
  }

  init(data: { level?: number }): void {
    const level = data.level || 1;
    const levelIndex = Math.min(level - 1, LEVEL_CONFIGS.length - 1);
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
    this.resultRestartButton = null;
    this.resultNextButton = null;
  }

  create(): void {
    this.createBackground();
    this.createTopPanel();
    this.createMineralManager();
    this.createHook();
    this.createSoundManager();
    this.createControlButtons();
    this.createInputHandlers();
    this.startTimer();
    this.updateUI();
  }

  private createBackground(): void {
    const width = this.scale.width;
    const height = this.scale.height;

    const skyGradient = this.add.graphics();
    skyGradient.fillGradientStyle(0x87CEEB, 0x4682B4, 0x4682B4, 0x87CEEB, 1);
    skyGradient.fillRect(0, 0, width, 85);

    const groundGradient = this.add.graphics();
    groundGradient.fillGradientStyle(0x8B4513, 0x654321, 0x654321, 0x8B4513, 1);
    groundGradient.fillRect(0, 85, width, height - 85);

    const mineBorder = this.add.graphics();
    mineBorder.lineStyle(4, 0x5D4037, 1);
    mineBorder.strokeRect(10, 85, width - 20, height - 200);

    const mineCorner = this.add.graphics();
    mineCorner.fillStyle(0x4E342E, 1);
    mineCorner.fillRect(0, 0, width, 85);
    mineCorner.fillRect(0, height - 115, width, 115);

    const topBorder = this.add.graphics();
    topBorder.lineStyle(2, 0xF39C12, 1);
    topBorder.strokeRect(5, 5, width - 10, 75);
  }

  private createTopPanel(): void {
    const width = this.scale.width;

    this.topPanel = this.add.container(0, 0);

    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#FFFFFF',
      fontStyle: 'bold'
    };

    const restartBg = this.add.rectangle(width - 85, 42, 150, 50, 0xE74C3C);
    restartBg.setStrokeStyle(3, 0xC0392B);
    restartBg.setInteractive();
    this.restartButton = restartBg;

    const restartText = this.add.text(width - 85, 42, '重新开始', { ...style, fontSize: '18px' });
    restartText.setOrigin(0.5);
    this.restartButtonText = restartText;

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
    const width = this.scale.width;
    const height = this.scale.height;

    this.mineralManager = new MineralManager(this, {
      x: 20,
      y: 100,
      width: width - 40,
      height: height - 215
    });

    this.mineralManager.generateLevel(this.currentLevelConfig);
  }

  private createHook(): void {
    const width = this.scale.width;
    this.hook = new Hook(this, width / 2, 85);
  }

  private createSoundManager(): void {
    this.soundManager = new SoundManager(this);
  }

  private createControlButtons(): void {
    const width = this.scale.width;
    const height = this.scale.height;

    this.controlButtons = this.add.container(0, 0);

    const buttonStyle = {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#FFFFFF',
      fontStyle: 'bold'
    };

    const shootBg = this.add.rectangle(width / 2, height - 55, width - 40, 80, 0x27AE60);
    shootBg.setStrokeStyle(4, 0x2ECC71);
    shootBg.setInteractive();

    const shootText = this.add.text(width / 2, height - 55, '🎯 发射钩子', buttonStyle);
    shootText.setOrigin(0.5);

    this.controlButtons.add([shootBg, shootText]);
    this.shootButton = shootBg;
    this.shootButtonText = shootText;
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
    this.hook.shoot(
      (value: number, weight: number) => {
        console.log('Hook returned with value:', value, 'weight:', weight);
      },
      () => {
        console.log('Hook missed');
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
    
    if (this.hook.isActive()) {
      this.hook.updateShoot();
      
      const hookPos = this.hook.getHookPosition();
      const hitMineral = this.mineralManager.checkCollision(hookPos.x, hookPos.y);
      
      if (hitMineral) {
        this.handleMineralCollision(hitMineral);
      }
    }
  }

  private handleMineralCollision(mineral: Mineral): void {
    this.soundManager.playCollect(mineral.type);
    this.showScorePopup(mineral.value, mineral.x, mineral.y);
    this.addScore(mineral.value);
    this.hook.attachMineral(mineral.value, mineral.weight);
    
    if (mineral.type === MineralType.DYNAMITE) {
      this.mineralManager.playExplosion(mineral, () => {});
    } else {
      this.mineralManager.playCollectAnimation(mineral, () => {});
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

    const text = value >= 0 ? `+${value}` : `${value}`;
    const color = value >= 0 ? '#00FF00' : '#FF0000';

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
      alpha: 0,
      scale: 1.5,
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
    const width = this.scale.width;
    const height = this.scale.height;

    this.resultOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.85);
    this.resultOverlay.setDepth(200);
    this.resultOverlay.setInteractive();

    this.resultPanel = this.add.container(width / 2, height / 2);
    this.resultPanel.setDepth(201);

    const panelWidth = Math.min(400, width - 40);
    const panelHeight = isWin ? 280 : 220;

    const panelBg = this.add.rectangle(0, 0, panelWidth, panelHeight, 0x2C3E50);
    panelBg.setStrokeStyle(6, isWin ? 0x2ECC71 : 0xE74C3C);
    this.resultPanel.add(panelBg);

    const titleStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: isWin ? '#2ECC71' : '#E74C3C',
      fontStyle: 'bold'
    };

    const titleText = this.add.text(0, -panelHeight / 2 + 50, title, titleStyle);
    titleText.setOrigin(0.5);
    this.resultPanel.add(titleText);

    const infoStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#FFFFFF'
    };

    const scoreInfo = this.add.text(
      0, -panelHeight / 2 + 100,
      `得分: ${this.gameState.score} / 目标: ${this.currentLevelConfig.targetScore}`,
      infoStyle
    );
    scoreInfo.setOrigin(0.5);
    this.resultPanel.add(scoreInfo);

    const buttonWidth = 140;
    const buttonHeight = 50;
    const buttonY = panelHeight / 2 - 50;

    const restartBg = this.add.rectangle(-panelWidth / 4, buttonY, buttonWidth, buttonHeight, 0xE74C3C);
    restartBg.setStrokeStyle(4, 0xC0392B);
    restartBg.setInteractive();
    this.resultRestartButton = restartBg;

    const restartText = this.add.text(-panelWidth / 4, buttonY, '重新开始', { ...infoStyle, fontStyle: 'bold' });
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
      const nextBg = this.add.rectangle(panelWidth / 4, buttonY, buttonWidth, buttonHeight, 0x3498DB);
      nextBg.setStrokeStyle(4, 0x2980B9);
      nextBg.setInteractive();
      this.resultNextButton = nextBg;

      const nextText = this.add.text(panelWidth / 4, buttonY, '下一关', { ...infoStyle, fontStyle: 'bold' });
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
    this.resultRestartButton = null;
    this.resultNextButton = null;
  }

  private restartGame(): void {
    this.closeResultScreen();
    this.scene.start('GameScene', { level: 1 });
  }

  private nextLevel(): void {
    const nextLevel = this.gameState.currentLevel + 1;
    const hasMoreLevels = nextLevel <= LEVEL_CONFIGS.length;
    
    if (hasMoreLevels) {
      this.scene.start('GameScene', { level: nextLevel });
    } else {
      this.showFinalWinScreen();
    }
  }

  private showFinalWinScreen(): void {
    this.closeResultScreen();
    
    const width = this.scale.width;
    const height = this.scale.height;

    this.resultOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.9);
    this.resultOverlay.setDepth(200);
    this.resultOverlay.setInteractive();

    this.resultPanel = this.add.container(width / 2, height / 2);
    this.resultPanel.setDepth(201);

    const panelWidth = Math.min(450, width - 40);
    const panelHeight = 320;

    const panelBg = this.add.rectangle(0, 0, panelWidth, panelHeight, 0x2C3E50);
    panelBg.setStrokeStyle(6, 0xF39C12);
    this.resultPanel.add(panelBg);

    const titleStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '36px',
      color: '#F39C12',
      fontStyle: 'bold'
    };

    const titleText = this.add.text(0, -panelHeight / 2 + 60, '🏆 全部通关！🏆', titleStyle);
    titleText.setOrigin(0.5);
    this.resultPanel.add(titleText);

    const infoStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#FFFFFF'
    };

    const lines = [
      '恭喜你完成了所有关卡！',
      `最终得分: ${this.gameState.score}`,
      `总关卡数: ${LEVEL_CONFIGS.length}`
    ];

    lines.forEach((line, index) => {
      const text = this.add.text(0, -panelHeight / 2 + 110 + index * 35, line, infoStyle);
      text.setOrigin(0.5);
      this.resultPanel.add(text);
    });

    const restartBg = this.add.rectangle(0, panelHeight / 2 - 60, 180, 55, 0x3498DB);
    restartBg.setStrokeStyle(4, 0x2980B9);
    restartBg.setInteractive();
    this.resultRestartButton = restartBg;

    const restartText = this.add.text(0, panelHeight / 2 - 60, '🔄 重新开始', { ...infoStyle, fontStyle: 'bold', fontSize: '20px' });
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
    if (this.timerEvent) {
      this.timerEvent.destroy();
    }
    super.destroy();
  }
}
