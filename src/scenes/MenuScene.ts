import Phaser from 'phaser';
import { artScale, setUpCamera } from '../art';
import { playMusic, playSound } from '../audio';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { getSavedStars } from '../features/collectibles';
import { LEVELS, isBossLevel } from '../levels';
import { TEXT } from '../text';
import {
  COLORS, addBunting, addFlagPole, addRisingBalloons, addSky, addStars, addText, drawPanel, usesTouch,
} from '../ui';

const CARD_WIDTH = 126;
const CARD_HEIGHT = 74;
const CARD_GAP = 12;
const CARDS_Y = 162;
const GROUND_Y = 326;
// How long Mads takes to chase Kaos-Katten across the bottom of the menu.
const CHASE_MS = 7000;

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  create() {
    setUpCamera(this);
    this.drawBackground();
    playMusic(this, 'music-fodselsdag');

    const title = addText(this, GAME_WIDTH / 2, 58, TEXT.title, 44, COLORS.yellowCss).setStroke(COLORS.inkCss, 9);
    this.tweens.add({ targets: title, angle: { from: -2, to: 2 }, scale: { from: 1, to: 1.04 }, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    addText(this, GAME_WIDTH / 2, 98, TEXT.tagline, 15);

    const touch = usesTouch(this);
    LEVELS.forEach((level, index) => this.addLevelCard(level, index));
    addText(this, GAME_WIDTH / 2, 224, touch ? TEXT.startTouch : TEXT.start, 14, COLORS.yellowCss);
    addText(this, GAME_WIDTH / 2, 248, touch ? TEXT.controlsTouch : TEXT.controlsKeys, 11);

    this.addChase();

    // Space starts the first level still to finish.
    const next = LEVELS.find((level, index) => this.isUnlocked(index) && getSavedStars(level) === 0) ?? LEVELS[0];
    const keyboard = this.input.keyboard!;
    keyboard.once('keydown-SPACE', () => this.startLevel(next));
    keyboard.once('keydown-ENTER', () => this.startLevel(next));
  }

  private drawBackground() {
    addSky(this, 0x4aa8e8, 0xbfe8ff);
    // Soft clouds.
    const clouds = this.add.graphics();
    clouds.fillStyle(0xffffff, 0.85);
    for (const [x, y, s] of [[90, 150, 1], [520, 120, 1.3], [330, 190, 0.8]]) {
      clouds.fillEllipse(x, y, 70 * s, 22 * s).fillEllipse(x - 18 * s, y - 8 * s, 36 * s, 24 * s).fillEllipse(x + 14 * s, y - 10 * s, 40 * s, 28 * s);
    }
    this.tweens.add({ targets: clouds, x: 30, duration: 20000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    addRisingBalloons(this, [30, 600, 70, 560, 612], GAME_HEIGHT);
    addBunting(this, -10, GAME_WIDTH / 2, 0, 18);
    addBunting(this, GAME_WIDTH / 2, GAME_WIDTH + 10, 0, 18);

    // Grass and a path along the bottom.
    const ground = this.add.graphics();
    ground.fillStyle(0x5fb548).fillRect(0, GROUND_Y, GAME_WIDTH, GAME_HEIGHT - GROUND_Y);
    ground.fillStyle(0x4c9a3a).fillRect(0, GROUND_Y, GAME_WIDTH, 4);
    ground.fillStyle(0xd9c08c).fillRect(0, GROUND_Y + 12, GAME_WIDTH, 14);
    addFlagPole(this, 22, GROUND_Y + 2, 100, 34);
    addFlagPole(this, GAME_WIDTH - 60, GROUND_Y + 2, 100, 34);
  }

  // Kaos-Katten runs across the bottom with Mads hot on her heels, again and again.
  private addChase() {
    const feetY = GROUND_Y + 14;
    const cat = this.add.sprite(-60, feetY, 'kaos-kat').setOrigin(0.5, 1).setScale(artScale(1.5)).play('kaos-kat-run');
    const mads = this.add.sprite(-160, feetY, 'mads').setOrigin(0.5, 1).setScale(artScale(2)).play('mads-run');
    const run = () => {
      cat.x = -60;
      mads.x = -160;
      this.tweens.add({ targets: cat, x: GAME_WIDTH + 80, duration: CHASE_MS });
      this.tweens.add({ targets: mads, x: GAME_WIDTH + 40, duration: CHASE_MS, onComplete: () => this.time.delayedCall(1500, run) });
    };
    run();
    // Mads jumps now and then while chasing.
    this.time.addEvent({
      delay: 1400,
      loop: true,
      callback: () => {
        if (mads.anims.currentAnim?.key !== 'mads-run') return;
        mads.play('mads-jump');
        this.tweens.add({
          targets: mads, y: feetY - 30, duration: 220, yoyo: true, ease: 'Quad.out',
          onComplete: () => mads.play('mads-run'),
        });
      },
    });
  }

  private addLevelCard(level: string, index: number) {
    const totalWidth = LEVELS.length * CARD_WIDTH + (LEVELS.length - 1) * CARD_GAP;
    const x = (GAME_WIDTH - totalWidth) / 2 + index * (CARD_WIDTH + CARD_GAP) + CARD_WIDTH / 2;
    const y = CARDS_Y;
    const unlocked = this.isUnlocked(index);
    const card = this.add.container(x, y);

    const g = this.add.graphics();
    const fill = unlocked ? (isBossLevel(level) ? 0xffe1d6 : COLORS.cream) : 0x9aa0b5;
    drawPanel(g, -CARD_WIDTH / 2, -CARD_HEIGHT / 2, CARD_WIDTH, CARD_HEIGHT, fill, 8);
    // A red stripe with the level number on top, like a little flag.
    g.fillStyle(unlocked ? COLORS.red : COLORS.grey).fillRect(-CARD_WIDTH / 2 + 2, -CARD_HEIGHT / 2 + 2, CARD_WIDTH - 3, 18);
    card.add(g);

    const label = isBossLevel(level) ? TEXT.bossNumber : TEXT.levelNumber(index + 1);
    card.add(addText(this, 0, -CARD_HEIGHT / 2 + 11, label, 11));
    card.add(addText(this, 0, -4, TEXT.levelNames[level], 15, unlocked ? '#ffffff' : '#c9cbd6'));

    if (unlocked) {
      card.add(addStars(this, 0, 22, getSavedStars(level), 8));
      card.setSize(CARD_WIDTH, CARD_HEIGHT).setInteractive({ useHandCursor: true });
      card.on('pointerover', () => card.setScale(1.06));
      card.on('pointerout', () => card.setScale(1));
      card.on('pointerdown', () => this.startLevel(level));
    } else {
      card.add(this.drawLock(0, 22));
    }
  }

  private drawLock(x: number, y: number) {
    const g = this.add.graphics({ x, y });
    g.lineStyle(3, COLORS.ink).strokeCircle(0, -6, 5);
    g.fillStyle(COLORS.yellow).fillRect(-8, -4, 16, 12);
    g.lineStyle(2, COLORS.ink).strokeRect(-8, -4, 16, 12);
    g.fillStyle(COLORS.ink).fillRect(-1, 0, 2, 5);
    return g;
  }

  // A level unlocks when the one before it has stars.
  private isUnlocked(index: number) {
    return index === 0 || getSavedStars(LEVELS[index - 1]) > 0;
  }

  private startLevel(level: string) {
    playSound(this, 'sfx-bark');
    // The story comes before the first level.
    if (level === LEVELS[0]) this.scene.start('intro', { level });
    else this.scene.start('game', { level });
  }
}
