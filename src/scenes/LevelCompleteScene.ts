import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { LevelStats } from '../features/collectibles';
import { nextLevel } from '../levels';
import { TEXT } from '../text';
import { addButton, addStars, addText } from '../ui';

// Agent D restyles this screen (see docs/CONTRACTS.md).
export class LevelCompleteScene extends Phaser.Scene {
  constructor() {
    super('level-complete');
  }

  create(data: { level: string; stats: LevelStats }) {
    const { level, stats } = data;
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.55).setOrigin(0);
    addText(this, GAME_WIDTH / 2, 80, TEXT.levelComplete, 32, '#ffe14d');
    addText(this, GAME_WIDTH / 2, 116, TEXT.levelNames[level], 16);
    addStars(this, GAME_WIDTH / 2, 158, stats.stars, 16);
    addText(this, GAME_WIDTH / 2, 200, `${TEXT.kiks}: ${stats.kiks}/${stats.kiksTotal}`, 14);
    if (stats.gaveTotal > 0) addText(this, GAME_WIDTH / 2, 222, `${TEXT.gaver}: ${stats.gaver}/${stats.gaveTotal}`, 14);

    const next = nextLevel(level);
    const proceed = () => {
      this.scene.stop('hud');
      if (next) {
        this.scene.start('game', { level: next });
      } else {
        this.scene.stop('game');
        this.scene.start('victory');
      }
    };
    addButton(this, GAME_WIDTH / 2, 280, TEXT.continueGame, proceed);
    this.input.keyboard!.once('keydown-SPACE', proceed);
    this.input.keyboard!.once('keydown-ENTER', proceed);
  }
}
