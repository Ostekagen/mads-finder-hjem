import Phaser from 'phaser';
import { playMusic } from '../audio';
import { GAME_WIDTH } from '../config';
import { TEXT } from '../text';
import { addButton, addText } from '../ui';

// The ending at home. Agent D replaces this placeholder (see docs/CONTRACTS.md).
export class VictoryScene extends Phaser.Scene {
  constructor() {
    super('victory');
  }

  create() {
    if (this.textures.exists('bg-hjem')) this.add.image(0, 0, 'bg-hjem').setOrigin(0);
    playMusic(this, 'music-fodselsdag');
    addText(this, GAME_WIDTH / 2, 90, TEXT.ending.title, 28, '#ffe14d');
    addText(this, GAME_WIDTH / 2, 136, TEXT.ending.body, 14).setWordWrapWidth(GAME_WIDTH - 60).setAlign('center');
    this.add.sprite(GAME_WIDTH / 2, 280, 'mads').setScale(2).play('mads-idle');

    const toMenu = () => this.scene.start('menu');
    addButton(this, GAME_WIDTH / 2, 200, TEXT.backToMenu, toMenu);
    addText(this, GAME_WIDTH / 2, 342, TEXT.credits, 10);
    this.input.keyboard!.once('keydown-ENTER', toMenu);
  }
}
