import Phaser from 'phaser';
import { Hook } from './Hook';
import { MineralManager } from './MineralManager';
import { SoundManager } from './SoundManager';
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
  private restartButton!: Phaser.GameObjects.Rectangle;
  private nextLevelButton!: Phaser.GameObjects.Rectangle;
  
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
    skyGradient.fillRect(0, 0, width, height * 0.3);

    const groundGradient = this.add.graphics();
    groundGradient.fillGradientStyle(0x8B4513, 0x654321, 0x654321, 0x8B4513, 1);
    groundGradient.fillRect(0, height * 0.3, width, height * 0.7);

    const border = this.add.graphics();
    border.lineStyle(4, 0x5D4037, 1);
    border.strokeRect(2, 2, width - 4, height - 4);
  }

  private createTopPanel(): void {
    const width = this.scale.width;
    const height = this.scale.height;

    this.topPanel = this.add.container(0, 0);

    const panelBg = this.add.rectangle(width / 2, 50, width - 20, 80, 0x2C3E50, 0.9);
    panelBg.setStrokeStyle(3, 0xF39C12);
    this.topPanel.add(panelBg);

    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#FFFFFF',
      fontStyle: 'bold'
    };

    this.levelText = this.add.text(width * 0.1, 50, `关卡: ${this.gameState.currentLevel}`, style);
    this.levelText.setOrigin(0.5);
    this.topPanel.add(this.levelText);

    this.scoreText = this.add.text(width * 0.3, 50, `得分: 0`, style);
    this.scoreText.setOrigin(0.5);
    this.topPanel.add(this.scoreText);

    this.targetScoreText = this.add.text(width * 0.5, 50, `目标: ${this.currentLevelConfig.targetScore}`, style);
    this.targetScoreText.setOrigin(0.5);
    this.topPanel.add(this.targetScoreText);

    this.timeText = this.add.text(width * 0.7, 50, `时间: ${this.gameState.timeLeft}s`, style);
    this.timeText.setOrigin(0.5);
    this.topPanel.add(this.timeText);

    this.hintText = this.add.text(width * 0.85, 50, `空格/点击 发射`, { ...style, fontSize: '14px' });
    this.hintText.setOrigin(0.5);
    this.topPanel.add(this.hintText);
  }

  private createMineralManager(): void {
    const width = this.scale.width;
    const height = this.scale.height;

    this.mineralManager = new MineralManager(this, {
      x: 20,
      y: 100,
      width: width - 40,
      height: height - 250
    });

    this.mineralManager.generateLevel(this.currentLevelConfig);
  }

  private createHook(): void {
    const width = this.scale.width;
    this.hook = new Hook(this, width / 2, 100);
  }

  private createSoundManager(): void {
    this.soundManager = new SoundManager(this);
  }

  private createControlButtons(): void {
    const width = this.scale.width;
    const height = this.scale.height;

    this.controlButtons = this.add.container(0, height - 120);

    const buttonStyle = {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#FFFFFF',
      fontStyle: 'bold'
    };

    const shootBg = this.add.rectangle(width * 0.5, 0, 120, 50, 0x27AE60);
    shootBg.setStrokeStyle(3, 0x2ECC71);
    shootBg.setInteractive();

    const shootText = this.add.text(width * 0.5, 0, '发射钩子', buttonStyle);
    shootText.setOrigin(0.5);

    this.controlButtons.add([shootBg, shootText]);
    this.shootButton = shootBg;

    this.restartButton = this.add.rectangle(width * 0.25, 0, 100, 40, 0xE74C3C);
    this.restartButton.setStrokeStyle(2, 0xC0392B);
    this.restartButton.setInteractive();

    const restartText = this.add.text(width * 0.25, 0, '重新开始', { ...buttonStyle, fontSize: '14px' });
    restartText.setOrigin(0.5);

    this.controlButtons.add([this.restartButton, restartText]);

    this.nextLevelButton = this.add.rectangle(width * 0.75, 0, 100, 40, 0x3498DB);
    this.nextLevelButton.setStrokeStyle(2, 0x2980B9);
    this.nextLevelButton.setInteractive();
    this.nextLevelButton.setVisible(false);

    const nextLevelText = this.add.text(width * 0.75, 0, '下一关', { ...buttonStyle, fontSize: '14px' });
    nextLevelText.setOrigin(0.5);
    nextLevelText.setVisible(false);

    this.controlButtons.add([this.nextLevelButton, nextLevelText]);
  }

  private createInputHandlers(): void {
    this.input.keyboard?.on('keydown-SPACE', () => {
      this.shootHook();
    });

    this.input.on('pointerdown', () => {
      this.shootHook();
    });

    this.shootButton.on('pointerdown', () => {
      this.soundManager.playClick();
      this.shootHook();
    });

    this.restartButton.on('pointerdown', () => {
      this.soundManager.playClick();
      this.restartGame();
    });

    this.nextLevelButton.on('pointerdown', () => {
      this.soundManager.playClick();
      this.nextLevel();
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

    const config = MINERAL_CONFIGS[mineral.type];
    
    if (mineral.type === MineralType.DYNAMITE) {
      this.mineralManager.playExplosion(mineral, () => {
        this.addScore(mineral.value, mineral.type);
        this.hook.attachMineral(mineral.value, mineral.weight);
      });
    } else {
      this.mineralManager.playCollectAnimation(mineral, () => {
        this.addScore(mineral.value, mineral.type);
        this.hook.attachMineral(mineral.value, mineral.weight);
      });
    }

    this.showScorePopup(mineral.value, mineral.x, mineral.y);
  }

  private addScore(value: number, type: MineralType): void {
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
      fontSize: '24px',
      color: color,
      fontStyle: 'bold'
    });
    this.scorePopupText.setOrigin(0.5);

    this.scorePopupTween = this.tweens.add({
      targets: this.scorePopupText,
      y: y - 50,
      alpha: 0,
      duration: 1000,
      onComplete: () => {
        if (this.scorePopupText) {
          this.scorePopupText.destroy();
          this.scorePopupText = null;
        }
      }
    });
  }

  private updateUI(): void {
    this.levelText.setText(`关卡: ${this.gameState.currentLevel}`);
    this.scoreText.setText(`得分: ${this.gameState.score}`);
    this.targetScoreText.setText(`目标: ${this.currentLevelConfig.targetScore}`);
    
    if (this.gameState.timeLeft <= 10) {
      this.timeText.setColor('#FF0000');
    } else {
      this.timeText.setColor('#FFFFFF');
    }
    this.timeText.setText(`时间: ${this.gameState.timeLeft}s`);

    if (this.gameState.score >= this.currentLevelConfig.targetScore) {
      this.scoreText.setColor('#00FF00');
    }
  }

  private endGame(isWin: boolean): void {
    this.gameState.isPlaying = false;
    
    if (isWin) {
      this.gameState.isLevelComplete = true;
      this.soundManager.playWin();
      this.showResultScreen('恭喜过关！', true);
    } else {
      this.gameState.isGameOver = true;
      this.soundManager.playLose();
      this.showResultScreen('时间到！', false);
    }
  }

  private showResultScreen(title: string, isWin: boolean): void {
    const width = this.scale.width;
    const height = this.scale.height;

    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);
    overlay.setDepth(100);

    const panel = this.add.container(width / 2, height / 2);
    panel.setDepth(101);

    const panelBg = this.add.rectangle(0, 0, 300, 200, 0x2C3E50);
    panelBg.setStrokeStyle(4, isWin ? 0x2ECC71 : 0xE74C3C);
    panel.add(panelBg);

    const titleStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: isWin ? '#2ECC71' : '#E74C3C',
      fontStyle: 'bold'
    };

    const titleText = this.add.text(0, -60, title, titleStyle);
    titleText.setOrigin(0.5);
    panel.add(titleText);

    const infoStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#FFFFFF'
    };

    const scoreInfo = this.add.text(
      0, 0,
      `得分: ${this.gameState.score} / 目标: ${this.currentLevelConfig.targetScore}`,
      infoStyle
    );
    scoreInfo.setOrigin(0.5);
    panel.add(scoreInfo);

    if (isWin) {
      this.nextLevelButton.setVisible(true);
      this.nextLevelButton.parentContainer?.list.forEach((child) => {
        if (child instanceof Phaser.GameObjects.Text) {
          child.setVisible(true);
        }
      });
    }
  }

  private restartGame(): void {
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
    const width = this.scale.width;
    const height = this.scale.height;

    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8);
    overlay.setDepth(200);

    const panel = this.add.container(width / 2, height / 2);
    panel.setDepth(201);

    const panelBg = this.add.rectangle(0, 0, 350, 250, 0x2C3E50);
    panelBg.setStrokeStyle(4, 0xF39C12);
    panel.add(panelBg);

    const titleStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#F39C12',
      fontStyle: 'bold'
    };

    const titleText = this.add.text(0, -80, '🎉 通关啦！🎉', titleStyle);
    titleText.setOrigin(0.5);
    panel.add(titleText);

    const infoStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#FFFFFF'
    };

    const lines = [
      `恭喜你完成了所有关卡！`,
      `最终得分: ${this.gameState.score}`,
      `总关卡数: ${LEVEL_CONFIGS.length}`
    ];

    lines.forEach((line, index) => {
      const text = this.add.text(0, -30 + index * 35, line, infoStyle);
      text.setOrigin(0.5);
      panel.add(text);
    });
  }

  destroy(): void {
    this.hook.destroy();
    this.mineralManager.destroy();
    this.soundManager.destroy();
    if (this.timerEvent) {
      this.timerEvent.destroy();
    }
    super.destroy();
  }
}
