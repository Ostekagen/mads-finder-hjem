import Phaser from 'phaser';
import { ART_SCALE, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { artScale, ensureTexture, setUpCamera, showArt } from '../art';
import { getLevelStats } from '../features/collectibles';
import { LEVELS, isBossLevel } from '../levels';
import { TEXT } from '../text';
import { clearTouch, touch } from '../touch';
import { COLORS, addButton, addText, drawPanel, toggleMute, usesTouch } from '../ui';
import type { GameScene } from './GameScene';

const HEART_SIZE = 16;
const BAR = { x: 6, y: 4, h: 28 };
const ROUND_BUTTON_RADIUS = 14;
const TOUCH_BUTTON_RADIUS = 32;
const TOUCH_BUTTON_ALPHA = 0.35;
const TOUCH_BUTTON_PRESSED_ALPHA = 0.6;
const BANNER_MS = 2600;

type HoldButton = { circle: Phaser.GameObjects.Arc; release: () => void; pointerId: number | null };

// Runs on top of GameScene: status, pause, mute and the on-screen buttons.
export class HudScene extends Phaser.Scene {
  private hearts: Phaser.GameObjects.Image[] = [];
  private shownHearts = -1;
  private powerUpSlot!: Phaser.GameObjects.Container;
  private powerUpIcon!: Phaser.GameObjects.Image;
  private shownPowerUp: string | null = null;
  private kiksText!: Phaser.GameObjects.Text;
  private gaveText!: Phaser.GameObjects.Text;
  private kiksIcon!: Phaser.GameObjects.Image;
  private gaveIcon!: Phaser.GameObjects.Image;
  private shownKiks = 0;
  private shownGaver = 0;
  private pauseLayer!: Phaser.GameObjects.Container;
  private muteIcon!: Phaser.GameObjects.Text;
  private holdButtons: HoldButton[] = [];

  constructor() {
    super('hud');
  }

  create() {
    setUpCamera(this);
    clearTouch();
    this.holdButtons = [];
    this.shownHearts = -1;
    this.shownPowerUp = null;
    this.shownKiks = 0;
    this.shownGaver = 0;
    this.drawHeart();
    this.createStatusBar();

    this.muteIcon = this.addRoundButton(GAME_WIDTH - 54, 18, this.sound.mute ? '×' : '♪', () => this.toggleSound()).label;
    this.addRoundButton(GAME_WIDTH - 20, 18, 'II', () => this.togglePause());
    this.pauseLayer = this.createPauseLayer();

    const keyboard = this.input.keyboard!;
    keyboard.on('keydown-P', () => this.togglePause());
    keyboard.on('keydown-ESC', () => this.togglePause());
    keyboard.on('keydown-M', () => this.toggleSound());
    if (usesTouch(this)) this.createTouchButtons();
    this.showLevelBanner();

    // A window that loses focus mid-press never hears the finger lift, so let go of everything.
    this.game.events.on(Phaser.Core.Events.BLUR, this.releaseAll, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, this.releaseAll, this);
      clearTouch();
    });
  }

  update() {
    const game = this.gameScene();
    if (!game.mads?.active) return;

    if (game.mads.hearts !== this.shownHearts) {
      const lost = game.mads.hearts < this.shownHearts;
      this.hearts.forEach((heart, i) => heart.setAlpha(i < game.mads.hearts ? 1 : 0.25));
      if (this.shownHearts >= 0) {
        const changed = this.hearts[lost ? game.mads.hearts : game.mads.hearts - 1];
        if (changed) this.pop(changed, lost ? 1.6 : 1.4);
      }
      this.shownHearts = game.mads.hearts;
    }

    const kind = game.mads.powerUp;
    if (kind !== this.shownPowerUp) {
      this.powerUpSlot.setAlpha(kind ? 1 : 0.35);
      this.powerUpIcon.setVisible(kind !== null);
      if (kind) {
        this.powerUpIcon.setTexture(ensureTexture(this, `powerup-${kind}`, 0xff9eb5, 24, 24));
        this.pop(this.powerUpIcon, 1.5, 0.75);
      }
      this.shownPowerUp = kind;
    }

    const stats = getLevelStats(game);
    if (stats.kiks !== this.shownKiks) {
      this.shownKiks = stats.kiks;
      this.pop(this.kiksIcon, 1.4);
    }
    if (stats.gaver !== this.shownGaver) {
      this.shownGaver = stats.gaver;
      this.pop(this.gaveIcon, 1.6, 0.8);
    }
    this.kiksText.setText(String(stats.kiks));
    this.gaveText.setText(`${stats.gaver}/${stats.gaveTotal}`);
  }

  private gameScene() {
    return this.scene.get('game') as GameScene;
  }

  // Hearts, power-up, biscuits and presents on a dark strip in the top-left corner.
  private createStatusBar() {
    const maxHearts = this.gameScene().mads.maxHearts;
    const heartsWidth = maxHearts * (HEART_SIZE + 4);
    const powerUpX = BAR.x + 10 + heartsWidth + 16;
    const kiksX = powerUpX + 26;
    const gaveX = kiksX + 62;
    const barWidth = gaveX + 58 - BAR.x;

    const bar = this.add.graphics();
    bar.fillStyle(COLORS.ink, 0.55).fillRoundedRect(BAR.x, BAR.y, barWidth, BAR.h, 8);
    bar.lineStyle(2, COLORS.white, 0.5).strokeRoundedRect(BAR.x, BAR.y, barWidth, BAR.h, 8);
    const midY = BAR.y + BAR.h / 2;

    this.hearts = Array.from({ length: maxHearts }, (_, i) =>
      showArt(this.add.image(BAR.x + 10 + HEART_SIZE / 2 + i * (HEART_SIZE + 4), midY, 'heart')));

    // The power-up sits in a little round slot, empty until Mads picks one up.
    const slot = this.add.graphics();
    slot.fillStyle(COLORS.white, 0.18).fillCircle(0, 0, 12);
    slot.lineStyle(1, COLORS.white, 0.6).strokeCircle(0, 0, 12);
    this.powerUpIcon = showArt(this.add.image(0, 0, ensureTexture(this, 'powerup-lagkage', 0xff9eb5, 24, 24)), 0.75).setVisible(false);
    this.powerUpSlot = this.add.container(powerUpX, midY, [slot, this.powerUpIcon]).setAlpha(0.35);

    this.kiksIcon = showArt(this.add.image(kiksX, midY, ensureTexture(this, 'kiks', 0xd9b382, 16, 16)));
    this.kiksText = addText(this, kiksX + 12, midY, '0', 14).setOrigin(0, 0.5);
    this.gaveIcon = showArt(this.add.image(gaveX, midY, ensureTexture(this, 'gave', 0xe5383b, 20, 20)), 0.8);
    this.gaveText = addText(this, gaveX + 12, midY, '0/3', 14).setOrigin(0, 0.5);
  }

  // Base is the icon's size, as given to showArt.
  private pop(target: Phaser.GameObjects.Image, scale: number, base = 1) {
    this.tweens.killTweensOf(target);
    showArt(target, base);
    this.tweens.add({ targets: target, scale: artScale(base * scale), duration: 110, yoyo: true, ease: 'Quad.out' });
  }

  // "Bane 1: Rema 1000" slides in at the start of a level, with a tip for the boss.
  private showLevelBanner() {
    const level = this.gameScene().levelKey;
    const name = TEXT.levelNames[level] ?? level;
    const boss = isBossLevel(level);
    const title = boss ? TEXT.hud.bossBanner : TEXT.hud.levelBanner(LEVELS.indexOf(level) + 1, name);
    const tip = boss ? TEXT.hud.bossHint : usesTouch(this) ? TEXT.sniffHintTouch : TEXT.sniffHint;

    const w = 300;
    const h = 52;
    const g = this.add.graphics();
    drawPanel(g, -w / 2, -h / 2, w, h, COLORS.red, 8);
    g.lineStyle(2, COLORS.white).strokeRoundedRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 6);
    const banner = this.add.container(GAME_WIDTH / 2, -40, [
      g,
      addText(this, 0, -8, title, 17),
      addText(this, 0, 13, tip, 10, COLORS.yellowCss),
    ]).setDepth(5);
    this.tweens.add({
      targets: banner, y: 78, duration: 450, ease: 'Back.out',
      onComplete: () => this.tweens.add({ targets: banner, y: -40, duration: 350, delay: BANNER_MS, ease: 'Quad.in', onComplete: () => banner.destroy() }),
    });
  }

  private toggleSound() {
    this.muteIcon.setText(toggleMute(this) ? '×' : '♪');
  }

  private togglePause() {
    const paused = this.scene.isPaused('game');
    if (!paused && this.gameScene().isFinished) return;
    if (paused) this.scene.resume('game');
    else this.scene.pause('game');
    this.pauseLayer.setVisible(!paused);
    this.releaseAll();
  }

  private createPauseLayer() {
    const w = 300;
    const h = 200;
    const x = (GAME_WIDTH - w) / 2;
    const y = (GAME_HEIGHT - h) / 2;
    const panel = this.add.graphics();
    drawPanel(panel, x, y, w, h, 0x2b3150, 10);
    panel.fillStyle(COLORS.red).fillRect(x + 2, y + 2, w - 3, 34);
    const layer = this.add.container(0, 0, [
      this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.5).setOrigin(0).setInteractive(),
      panel,
      addText(this, GAME_WIDTH / 2, y + 19, TEXT.paused, 20),
      addButton(this, GAME_WIDTH / 2, y + 70, TEXT.resume, () => this.togglePause(), { width: 170 }),
      addButton(this, GAME_WIDTH / 2, y + 116, TEXT.quit, () => {
        this.scene.stop('game');
        this.scene.start('menu');
      }, { width: 170, color: COLORS.grey }),
      addText(this, GAME_WIDTH / 2, y + 166, usesTouch(this) ? TEXT.controlsTouch : TEXT.controlsKeys, 10)
        .setWordWrapWidth(w - 30),
    ]);
    return layer.setDepth(10).setVisible(false);
  }

  private addRoundButton(x: number, y: number, label: string, onPress: () => void) {
    const circle = this.add.circle(x, y, ROUND_BUTTON_RADIUS, COLORS.ink, 0.55).setStrokeStyle(2, COLORS.white, 0.8);
    const text = addText(this, x, y, label, 13);
    // A slightly bigger touch area than it looks, for fingers.
    circle.setInteractive(new Phaser.Geom.Circle(ROUND_BUTTON_RADIUS, ROUND_BUTTON_RADIUS, ROUND_BUTTON_RADIUS + 6), Phaser.Geom.Circle.Contains);
    circle.on('pointerdown', onPress);
    return { circle, label: text };
  }

  // Big see-through buttons along the bottom for phones and tablets.
  private createTouchButtons() {
    this.input.addPointer(3);
    const y = GAME_HEIGHT - 44;
    this.addHoldButton(46, y, 'left', (held) => { touch.left = held; });
    this.addHoldButton(126, y, 'right', (held) => { touch.right = held; });
    this.addHoldButton(GAME_WIDTH - 46, y, 'jump', (held) => { touch.jump = held; });
    this.addHoldButton(GAME_WIDTH - 126, y, 'WUF', (held) => {
      if (held) this.gameScene().events.emit('input:action');
    });
    this.addHoldButton(GAME_WIDTH - 86, y - 68, '?', (held) => {
      if (held) this.gameScene().events.emit('input:sniff');
    }, 0.72);

    // A finger lifted anywhere, even off its button, lets go of that button.
    const lift = (pointer: Phaser.Input.Pointer) => {
      for (const button of this.holdButtons) if (button.pointerId === pointer.id) button.release();
    };
    this.input.on('pointerup', lift);
    this.input.on('pointerupoutside', lift);
  }

  private addHoldButton(x: number, y: number, label: string, onChange: (held: boolean) => void, size = 1) {
    const radius = TOUCH_BUTTON_RADIUS * size;
    const circle = this.add.circle(x, y, radius, COLORS.ink, TOUCH_BUTTON_ALPHA).setStrokeStyle(3, COLORS.white, 0.8);
    this.drawTouchLabel(x, y, label, size);
    const button: HoldButton = {
      circle,
      pointerId: null,
      release: () => {
        if (button.pointerId === null) return;
        button.pointerId = null;
        circle.setFillStyle(COLORS.ink, TOUCH_BUTTON_ALPHA).setScale(1);
        onChange(false);
      },
    };
    this.holdButtons.push(button);
    circle.setInteractive();
    circle.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      button.pointerId = pointer.id;
      circle.setFillStyle(COLORS.yellow, TOUCH_BUTTON_PRESSED_ALPHA).setScale(0.94);
      onChange(true);
    });
    // Sliding a finger off a direction button lets go of it.
    circle.on('pointerout', (pointer: Phaser.Input.Pointer) => {
      if (button.pointerId === pointer.id) button.release();
    });
  }

  private drawTouchLabel(x: number, y: number, label: string, size: number) {
    if (label === 'left' || label === 'right' || label === 'jump') {
      const g = this.add.graphics({ x, y });
      g.fillStyle(COLORS.white).lineStyle(3, COLORS.ink);
      const points = label === 'jump'
        ? [new Phaser.Math.Vector2(-13, 8), new Phaser.Math.Vector2(13, 8), new Phaser.Math.Vector2(0, -12)]
        : [new Phaser.Math.Vector2(-10, -13), new Phaser.Math.Vector2(-10, 13), new Phaser.Math.Vector2(12, 0)];
      if (label === 'left') points.forEach((p) => { p.x = -p.x; });
      g.fillPoints(points, true).strokePoints(points, true);
      return;
    }
    addText(this, x, y, label, label === 'WUF' ? 16 : Math.round(24 * size));
  }

  private releaseAll() {
    for (const button of this.holdButtons) button.release();
    clearTouch();
  }

  // Drawn at ART_SCALE, like the art.
  private drawHeart() {
    if (this.textures.exists('heart')) return;
    const s = ART_SCALE;
    const g = this.add.graphics();
    g.fillStyle(0xe5383b);
    g.fillCircle(4 * s, 5 * s, 4 * s).fillCircle(12 * s, 5 * s, 4 * s);
    g.fillTriangle(0, 6 * s, 16 * s, 6 * s, 8 * s, 15 * s);
    g.fillStyle(0xffffff, 0.7).fillRect(3 * s, 3 * s, 2 * s, 2 * s);
    g.generateTexture('heart', HEART_SIZE * s, HEART_SIZE * s);
    g.destroy();
  }
}
