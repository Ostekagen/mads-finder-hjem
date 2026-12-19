import Phaser from 'phaser';
import { playMusic } from '../audio';
import { GAME_WIDTH } from '../config';
import { getSavedStars } from '../features/collectibles';
import { LEVELS } from '../levels';
import { TEXT } from '../text';
import { addButton, addStars, addText } from '../ui';

const ROW_HEIGHT = 32;
const FIRST_ROW_Y = 140;

// Agent D replaces this placeholder menu (see docs/CONTRACTS.md).
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  create() {
    if (this.textures.exists('bg-rema')) this.add.image(0, 0, 'bg-rema').setOrigin(0);
    addText(this, GAME_WIDTH / 2, 50, TEXT.title, 40, '#ffe14d');
    addText(this, GAME_WIDTH / 2, 86, TEXT.tagline, 14);
    this.add.sprite(70, 300, 'mads').setScale(2).play('mads-run');
    playMusic(this, 'music-fodselsdag');

    // Space starts the first level still to finish.
    const next = LEVELS.find((level, index) => this.isUnlocked(index) && getSavedStars(level) === 0) ?? LEVELS[0];
    LEVELS.forEach((level, index) => {
      const y = FIRST_ROW_Y + index * ROW_HEIGHT;
      const name = TEXT.levelNames[level];
      if (this.isUnlocked(index)) addButton(this, GAME_WIDTH / 2 - 60, y, name, () => this.startLevel(level));
      else addText(this, GAME_WIDTH / 2 - 60, y, name, 18, '#8a8ea3');
      addStars(this, GAME_WIDTH / 2 + 150, y, getSavedStars(level), 9);
    });

    const usesTouch = this.sys.game.device.input.touch;
    addText(this, GAME_WIDTH / 2, 310, usesTouch ? TEXT.controlsTouch : TEXT.start, 12);
    if (!usesTouch) addText(this, GAME_WIDTH / 2, 332, TEXT.controlsKeys, 10);

    const keyboard = this.input.keyboard!;
    keyboard.once('keydown-SPACE', () => this.startLevel(next));
    keyboard.once('keydown-ENTER', () => this.startLevel(next));
  }

  // A level unlocks when the one before it has stars.
  private isUnlocked(index: number) {
    return index === 0 || getSavedStars(LEVELS[index - 1]) > 0;
  }

  private startLevel(level: string) {
    this.scene.start('game', { level });
  }
}
