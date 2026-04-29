import Phaser from 'phaser';
import { MineralType } from '../types';

export class SoundManager {
  private sounds: Map<string, Phaser.Sound.BaseSound> = new Map();

  constructor(_scene: Phaser.Scene) {
    this.createSoundPlaceholders();
  }

  private createSoundPlaceholders(): void {
    const soundTypes = [
      'shoot',
      'return',
      'collect_gold',
      'collect_stone',
      'collect_diamond',
      'explosion',
      'win',
      'lose',
      'click'
    ];

    for (const type of soundTypes) {
      const placeholderSound = this.createPlaceholderSound(type);
      this.sounds.set(type, placeholderSound);
    }
  }

  private createPlaceholderSound(_type: string): Phaser.Sound.BaseSound {
    return {
      play: () => {
        console.log(`[Sound] Playing: ${_type}`);
      },
      pause: () => {},
      resume: () => {},
      stop: () => {},
      setVolume: () => {},
      isPlaying: false,
      isPaused: false,
      setMute: () => {},
      setLoop: () => {},
      setRate: () => {},
      setDetune: () => {},
      setSeek: () => {},
      setPan: () => {},
      addMarker: () => {},
      removeMarker: () => {},
      updateMarker: () => {},
      destroy: () => {}
    } as unknown as Phaser.Sound.BaseSound;
  }

  public playShoot(): void {
    this.play('shoot');
  }

  public playReturn(): void {
    this.play('return');
  }

  public playCollect(type: MineralType): void {
    switch (type) {
      case MineralType.GOLD_SMALL:
      case MineralType.GOLD_MEDIUM:
      case MineralType.GOLD_LARGE:
        this.play('collect_gold');
        break;
      case MineralType.STONE_SMALL:
      case MineralType.STONE_MEDIUM:
      case MineralType.STONE_LARGE:
        this.play('collect_stone');
        break;
      case MineralType.DIAMOND:
        this.play('collect_diamond');
        break;
      case MineralType.DYNAMITE:
        this.play('explosion');
        break;
    }
  }

  public playExplosion(): void {
    this.play('explosion');
  }

  public playWin(): void {
    this.play('win');
  }

  public playLose(): void {
    this.play('lose');
  }

  public playClick(): void {
    this.play('click');
  }

  private play(key: string): void {
    const sound = this.sounds.get(key);
    if (sound) {
      sound.play();
    }
  }

  public destroy(): void {
    for (const sound of this.sounds.values()) {
      sound.destroy();
    }
    this.sounds.clear();
  }
}
