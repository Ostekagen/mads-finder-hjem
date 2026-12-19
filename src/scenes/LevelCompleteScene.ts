import Phaser from 'phaser';
import { playSound } from '../audio';
import { artScale, ensureTexture, setUpCamera, showArt } from '../art';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { LevelStats } from '../features/collectibles';
import { nextLevel } from '../levels';
import { TEXT } from '../text';
import { COLORS, addBunting, addButton, addConfetti, addInkText, addStars, addText, drawPanel } from '../ui';

const CARD = { w: 420, h: 270 };
const STAR_DELAY_MS = 350;

// Shown over the finished level: a happy message, what Mads found out on the way home,
// stars, biscuits and presents.
export class LevelCompleteScene extends Phaser.Scene {
  private leaving = false;

  constructor() {
    super('level-complete');
  }

  create(data: { level: string; stats: LevelStats }) {
    setUpCamera(this);
    const { level, stats } = data;
    this.leaving = false;
    const next = nextLevel(level);

    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.5).setOrigin(0);
    addConfetti(this, GAME_WIDTH, 60);

    const x = (GAME_WIDTH - CARD.w) / 2;
    const y = (GAME_HEIGHT - CARD.h) / 2 + 6;
    const card = this.add.container(0, 0);
    const g = this.add.graphics();
    drawPanel(g, x, y, CARD.w, CARD.h, COLORS.cream, 10);
    g.fillStyle(COLORS.red).fillRect(x + 2, y + 2, CARD.w - 3, 44);
    card.add(g);
    card.add(addBunting(this, x + 8, x + CARD.w - 8, y + 44, 10, 12));
    card.add(addText(this, GAME_WIDTH / 2, y + 23, TEXT.levelComplete, 24, COLORS.yellowCss));
    card.add(addInkText(this, GAME_WIDTH / 2, y + 74, TEXT.levelNames[level] ?? level, 13).setAlpha(0.7));
    card.add(addInkText(this, GAME_WIDTH / 2, y + 108, TEXT.levelClue[level] ?? '', 13, CARD.w - 120));

    // Mads hops for joy on the left of the card.
    const mads = this.add.sprite(x + 36, y + 128, 'mads').setOrigin(0.5, 1).setScale(artScale(2)).play('mads-idle');
    this.tweens.add({ targets: mads, y: mads.y - 12, duration: 260, yoyo: true, repeat: -1, ease: 'Quad.out' });
    card.add(mads);
    const cake = showArt(this.add.image(x + CARD.w - 38, y + 128, ensureTexture(this, 'lagkage-stor', 0xff9eb5, 48, 40))).setOrigin(0.5, 1);
    card.add(cake);

    // Stars light up one at a time.
    const stars = addStars(this, GAME_WIDTH / 2, y + 160, 0, 15);
    stars.forEach((star, i) => {
      card.add(star);
      if (i >= stats.stars) return;
      this.time.delayedCall(500 + i * STAR_DELAY_MS, () => {
        star.setFillStyle(COLORS.yellow);
        this.tweens.add({ targets: star, scale: { from: 1.8, to: 1 }, angle: { from: -90, to: 0 }, duration: 300, ease: 'Back.out' });
        playSound(this, 'sfx-gave');
      });
    });
    if (stats.stars < 3 && stats.gaveTotal > 0) card.add(addInkText(this, GAME_WIDTH / 2, y + 184, TEXT.starsHint, 10).setAlpha(0.6));

    // Biscuits and presents.
    const rowY = y + 206;
    card.add(showArt(this.add.image(GAME_WIDTH / 2 - 90, rowY, ensureTexture(this, 'kiks', 0xd9b382, 16, 16))));
    card.add(addInkText(this, GAME_WIDTH / 2 - 78, rowY, `${TEXT.kiks}: ${stats.kiks}/${stats.kiksTotal}`, 13).setOrigin(0, 0.5));
    if (stats.gaveTotal > 0) {
      card.add(showArt(this.add.image(GAME_WIDTH / 2 + 34, rowY, ensureTexture(this, 'gave', 0xe5383b, 20, 20))));
      card.add(addInkText(this, GAME_WIDTH / 2 + 48, rowY, `${TEXT.gaver}: ${stats.gaver}/${stats.gaveTotal}`, 13).setOrigin(0, 0.5));
    }

    const proceed = () => {
      if (this.leaving) return;
      this.leaving = true;
      this.scene.stop('hud');
      if (next) {
        this.scene.start('game', { level: next });
      } else {
        this.scene.stop('game');
        this.scene.start('victory');
      }
    };
    const toMenu = () => {
      if (this.leaving) return;
      this.leaving = true;
      this.scene.stop('hud');
      this.scene.stop('game');
      this.scene.start('menu');
    };
    card.add(addButton(this, GAME_WIDTH / 2 + 60, y + CARD.h - 24, next ? TEXT.continueGame : TEXT.goHome, proceed, { width: 140 }));
    card.add(addButton(this, GAME_WIDTH / 2 - 90, y + CARD.h - 24, TEXT.quit, toMenu, { width: 120, size: 13, color: COLORS.grey }));

    // The card drops in.
    card.setY(-GAME_HEIGHT);
    this.tweens.add({ targets: card, y: 0, duration: 500, ease: 'Back.out' });
    playSound(this, 'sfx-hurra');

    const keyboard = this.input.keyboard!;
    keyboard.once('keydown-SPACE', proceed);
    keyboard.once('keydown-ENTER', proceed);
  }
}
