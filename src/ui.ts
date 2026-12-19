import Phaser from 'phaser';
import { playSound } from './audio';
import { RENDER_SCALE } from './config';

const FONT = '"Trebuchet MS", Verdana, "Segoe UI", sans-serif';
// Text is drawn at the canvas' own resolution, one texture pixel per canvas pixel.
const TEXT_RESOLUTION = RENDER_SCALE;
const MUTE_KEY = 'mads-finder-hjem-mute';

export const COLORS = {
  ink: 0x1d2030,
  inkCss: '#1d2030',
  red: 0xc8102e,
  white: 0xffffff,
  cream: 0xfff6e0,
  yellow: 0xffd23f,
  yellowCss: '#ffe14d',
  grey: 0x4a4e63,
  balloons: [0xe5383b, 0xffd23f, 0x4cc9f0, 0x80ed99, 0xff9eb5, 0xffffff, 0xb185db],
};

export function addText(scene: Phaser.Scene, x: number, y: number, text: string, size: number, color = '#ffffff') {
  return scene.add
    .text(x, y, text, {
      fontFamily: FONT,
      fontStyle: 'bold',
      fontSize: `${size}px`,
      color,
      stroke: COLORS.inkCss,
      strokeThickness: Math.max(2, Math.ceil(size / 5)),
      resolution: TEXT_RESOLUTION,
      align: 'center',
    })
    .setOrigin(0.5);
}

// Dark text without an outline, for light boxes such as comic captions.
export function addInkText(scene: Phaser.Scene, x: number, y: number, text: string, size: number, wrapWidth?: number) {
  return scene.add
    .text(x, y, text, {
      fontFamily: FONT,
      fontStyle: 'bold',
      fontSize: `${size}px`,
      color: COLORS.inkCss,
      resolution: TEXT_RESOLUTION,
      align: 'center',
      wordWrap: wrapWidth ? { width: wrapWidth, useAdvancedWrap: true } : undefined,
    })
    .setOrigin(0.5);
}

export interface ButtonOptions {
  size?: number;
  width?: number;
  height?: number;
  color?: number;
}

// A rounded red button with a white border, like a Danish flag.
export class Button extends Phaser.GameObjects.Container {
  private background: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  private boxWidth: number;
  private boxHeight: number;
  private color: number;

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, onPress: () => void, options: ButtonOptions = {}) {
    super(scene, x, y);
    const size = options.size ?? 16;
    this.color = options.color ?? COLORS.red;
    this.label = addText(scene, 0, -1, text, size);
    this.boxWidth = options.width ?? Math.max(this.label.width + 28, 64);
    this.boxHeight = options.height ?? size + 18;
    this.background = scene.add.graphics();
    this.add([this.background, this.label]);
    this.draw(false);
    this.setSize(this.boxWidth, this.boxHeight);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerover', () => this.draw(true));
    this.on('pointerout', () => this.draw(false));
    this.on('pointerdown', () => {
      playSound(scene, 'sfx-bark');
      scene.tweens.add({ targets: this, scale: 0.92, duration: 60, yoyo: true });
      onPress();
    });
    scene.add.existing(this);
  }

  setLabel(text: string) {
    this.label.setText(text);
    return this;
  }

  private draw(hover: boolean) {
    const w = this.boxWidth;
    const h = this.boxHeight;
    const g = this.background.clear();
    g.fillStyle(COLORS.ink, 0.5).fillRoundedRect(-w / 2 + 2, -h / 2 + 3, w, h, 8);
    g.fillStyle(hover ? Phaser.Display.Color.ValueToColor(this.color).lighten(15).color : this.color);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
    g.lineStyle(2, COLORS.white).strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
  }
}

export function addButton(scene: Phaser.Scene, x: number, y: number, label: string, onPress: () => void, options?: ButtonOptions) {
  return new Button(scene, x, y, label, onPress, options);
}

export function addStars(scene: Phaser.Scene, x: number, y: number, stars: number, size = 12) {
  return [0, 1, 2].map((i) => {
    const color = i < stars ? COLORS.yellow : COLORS.grey;
    return scene.add.star(x + (i - 1) * size * 2.4, y, 5, size / 2, size, color).setStrokeStyle(2, COLORS.ink);
  });
}

// A light box with a dark border, like a comic caption or a card.
export function drawPanel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, fill: number = COLORS.cream, radius = 6) {
  g.fillStyle(COLORS.ink, 0.45).fillRoundedRect(x + 3, y + 4, w, h, radius);
  g.fillStyle(fill).fillRoundedRect(x, y, w, h, radius);
  g.lineStyle(3, COLORS.ink).strokeRoundedRect(x, y, w, h, radius);
  return g;
}

// A sky that fades from top to bottom.
export function addSky(scene: Phaser.Scene, top = 0x5fb7f0, bottom = 0xc9ecff, width = 640, height = 360) {
  const g = scene.add.graphics();
  g.fillGradientStyle(top, top, bottom, bottom, 1).fillRect(0, 0, width, height);
  return g;
}

// A small Dannebrog: red with a white Nordic cross. (x, y) is its top-left corner.
export function drawDannebrog(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number) {
  const height = Math.round(width * 0.75);
  const bar = Math.max(1, Math.round(height / 7));
  const crossX = x + Math.round(width * 0.36);
  g.fillStyle(COLORS.red).fillRect(x, y, width, height);
  g.fillStyle(COLORS.white);
  g.fillRect(crossX, y, bar, height);
  g.fillRect(x, y + Math.round((height - bar) / 2), width, bar);
  return height;
}

// A Dannebrog on a pole whose foot is at (x, y), with a gentle wave.
export function addFlagPole(scene: Phaser.Scene, x: number, y: number, poleHeight = 90, flagWidth = 36) {
  const pole = scene.add.graphics();
  pole.fillStyle(0xf4f4f4).fillRect(x - 1, y - poleHeight, 3, poleHeight);
  pole.fillStyle(COLORS.yellow).fillCircle(x + 0.5, y - poleHeight - 2, 3);
  const flag = scene.add.graphics({ x: x + 2, y: y - poleHeight + 2 });
  drawDannebrog(flag, 0, 0, flagWidth);
  scene.tweens.add({ targets: flag, scaleX: 0.88, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  return [pole, flag];
}

// A string of little Dannebrog flags hanging between two points.
export function addBunting(scene: Phaser.Scene, x1: number, x2: number, y: number, sag = 14, flagWidth = 14) {
  const g = scene.add.graphics();
  const sagAt = (t: number) => y + sag * 4 * t * (1 - t);
  g.lineStyle(1, COLORS.ink, 0.8).beginPath();
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const px = x1 + (x2 - x1) * t;
    if (i === 0) g.moveTo(px, sagAt(t));
    else g.lineTo(px, sagAt(t));
  }
  g.strokePath();
  const count = Math.floor((x2 - x1) / (flagWidth + 8));
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const px = Math.round(x1 + (x2 - x1) * t - flagWidth / 2);
    drawDannebrog(g, px, Math.round(sagAt(t)), flagWidth);
  }
  return g;
}

// A balloon on a string that bobs about. (x, y) is the middle of the balloon.
export function addBalloon(scene: Phaser.Scene, x: number, y: number, color: number, size = 1) {
  const g = scene.add.graphics({ x, y });
  const rx = 9 * size;
  const ry = 11 * size;
  g.lineStyle(1, 0xffffff, 0.8).beginPath();
  g.moveTo(0, ry + 2);
  g.lineTo(-3 * size, ry + 14 * size);
  g.lineTo(2 * size, ry + 26 * size);
  g.strokePath();
  g.fillStyle(color).fillEllipse(0, 0, rx * 2, ry * 2);
  g.fillTriangle(-3, ry + 3, 3, ry + 3, 0, ry - 2);
  g.fillStyle(0xffffff, 0.55).fillEllipse(-rx * 0.4, -ry * 0.4, rx * 0.5, ry * 0.6);
  g.lineStyle(1, COLORS.ink, 0.35).strokeEllipse(0, 0, rx * 2, ry * 2);
  scene.tweens.add({
    targets: g,
    y: y - 6,
    angle: { from: -4, to: 4 },
    duration: Phaser.Math.Between(1400, 2200),
    yoyo: true,
    repeat: -1,
    ease: 'Sine.inOut',
    delay: Phaser.Math.Between(0, 800),
  });
  return g;
}

// Balloons that float up from the bottom of the screen and start again.
export function addRisingBalloons(scene: Phaser.Scene, xs: number[], height = 360) {
  xs.forEach((x, i) => {
    const color = COLORS.balloons[i % COLORS.balloons.length];
    const balloon = addBalloon(scene, x, height + 40, color, 1);
    const rise = () => {
      balloon.y = height + 40;
      balloon.x = x + Phaser.Math.Between(-12, 12);
      scene.tweens.add({ targets: balloon, y: -60, duration: Phaser.Math.Between(9000, 14000), onComplete: rise });
    };
    scene.time.delayedCall(i * 1700, rise);
  });
}

// Confetti that rains down for as long as the scene runs.
export function addConfetti(scene: Phaser.Scene, width = 640, frequency = 40) {
  if (!scene.textures.exists('confetti')) {
    const g = scene.add.graphics();
    g.fillStyle(0xffffff).fillRect(0, 0, 4, 3);
    g.generateTexture('confetti', 4, 3);
    g.destroy();
  }
  return scene.add.particles(0, -10, 'confetti', {
    x: { min: 0, max: width },
    speedY: { min: 50, max: 110 },
    speedX: { min: -30, max: 30 },
    rotate: { start: 0, end: 360 },
    lifespan: 6000,
    frequency,
    tint: [COLORS.red, 0xffffff, COLORS.yellow, 0x4cc9f0, 0x80ed99, 0xff9eb5],
  });
}

// Sound on or off, remembered between visits.
export function loadMute(sound: Phaser.Sound.BaseSoundManager) {
  try {
    sound.mute = localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    // Storage is blocked: sound stays on.
  }
}

export function toggleMute(scene: Phaser.Scene) {
  scene.sound.mute = !scene.sound.mute;
  try {
    localStorage.setItem(MUTE_KEY, scene.sound.mute ? '1' : '0');
  } catch {
    // Storage is blocked: the choice lasts until the page closes.
  }
  return scene.sound.mute;
}

export function usesTouch(scene: Phaser.Scene) {
  return scene.sys.game.device.input.touch;
}
