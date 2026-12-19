import Phaser from 'phaser';
import { artScale, setUpCamera, showArt } from '../art';
import { playMusic, playSound } from '../audio';
import { ART_SCALE, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { LEVELS } from '../levels';
import { IntroPanel, TEXT } from '../text';
import { COLORS, addButton, addInkText, addText, drawPanel, usesTouch } from '../ui';

// The comic panel's picture area.
const PANEL = { x: 22, y: 74, w: 596, h: 224 };
const FLOOR_Y = PANEL.y + PANEL.h - 14;
const DOOR_X = PANEL.x + 470;
const CAPTION = { x: 22, y: 10, w: 596, h: 54 };
const BUBBLE_MAX_WIDTH = 170;

type Who = NonNullable<IntroPanel['bubbles']>[number]['who'];

// The story before the first level, told as a comic strip. Space, Enter or a tap goes to the
// next panel. Escape or the skip button goes straight to the level.
export class IntroScene extends Phaser.Scene {
  private level = LEVELS[0];
  private panelIndex = 0;
  private panelLayer!: Phaser.GameObjects.Container;
  private actors = new Map<Who, Phaser.GameObjects.Sprite>();
  private leaving = false;
  // Tweens of the current panel, stopped when the next panel shows.
  private panelTweens: Phaser.Tweens.Tween[] = [];
  private panelTimers: Phaser.Time.TimerEvent[] = [];

  constructor() {
    super('intro');
  }

  create(data: { level?: string }) {
    setUpCamera(this);
    this.level = data.level ?? LEVELS[0];
    this.panelIndex = 0;
    this.leaving = false;
    playMusic(this, 'music-fodselsdag');

    this.drawPage();
    this.panelLayer = this.add.container(0, 0);
    this.showPanel();

    const touch = usesTouch(this);
    const hint = addText(this, GAME_WIDTH / 2 - 60, GAME_HEIGHT - 26, touch ? TEXT.intro.next : TEXT.intro.nextKeys, 12, COLORS.yellowCss);
    this.tweens.add({ targets: hint, alpha: 0.4, duration: 600, yoyo: true, repeat: -1 });
    addButton(this, GAME_WIDTH - 80, GAME_HEIGHT - 26, TEXT.intro.skip, () => this.startLevel(), { size: 13 });

    const keyboard = this.input.keyboard!;
    keyboard.on('keydown-SPACE', () => this.advance());
    keyboard.on('keydown-ENTER', () => this.advance());
    keyboard.on('keydown-ESC', () => this.startLevel());
    // A tap anywhere except on a button moves on.
    this.input.on('pointerdown', (_pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length === 0) this.advance();
    });
  }

  private drawPage() {
    // A dark comic page with a dotted pattern.
    const g = this.add.graphics();
    g.fillStyle(0x2b3150).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    g.fillStyle(0x353c60);
    for (let y = 4; y < GAME_HEIGHT; y += 10) {
      for (let x = (y / 10) % 2 === 0 ? 4 : 9; x < GAME_WIDTH; x += 10) g.fillCircle(x, y, 1.5);
    }
  }

  private advance() {
    if (this.leaving) return;
    playSound(this, 'sfx-jump');
    if (this.panelIndex >= TEXT.intro.panels.length - 1) {
      this.startLevel();
      return;
    }
    this.panelIndex += 1;
    this.showPanel();
  }

  private startLevel() {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('game', { level: this.level });
    });
  }

  private showPanel() {
    this.panelTweens.forEach((tween) => tween.remove());
    this.panelTweens = [];
    this.panelTimers.forEach((timer) => timer.remove());
    this.panelTimers = [];
    this.panelLayer.removeAll(true);
    this.actors.clear();
    const panel = TEXT.intro.panels[this.panelIndex];
    const isLast = this.panelIndex === TEXT.intro.panels.length - 1;

    this.drawPicture();
    this.directPanel(this.panelIndex);

    // Caption box on top.
    const caption = this.add.graphics();
    drawPanel(caption, CAPTION.x, CAPTION.y, CAPTION.w, CAPTION.h, 0xfff1b8, 4);
    this.panelLayer.add(caption);
    this.panelLayer.add(addInkText(this, CAPTION.x + CAPTION.w / 2, CAPTION.y + CAPTION.h / 2, panel.caption, 14, CAPTION.w - 24));

    // Panel number in the corner, like a comic.
    this.panelLayer.add(addText(this, PANEL.x + PANEL.w - 18, PANEL.y + 14, `${this.panelIndex + 1}/${TEXT.intro.panels.length}`, 10));

    const bubbleDelay = isLast ? 900 : 500;
    (panel.bubbles ?? []).forEach((bubble, i) => {
      this.after(bubbleDelay + i * 900, () => this.addBubble(bubble.who, bubble.text, i));
    });

    if (isLast) this.addGoal();

    // The new panel pops in.
    this.panelLayer.setAlpha(0).setY(8);
    this.animate({ targets: this.panelLayer, alpha: 1, y: 0, duration: 220, ease: 'Quad.out' });
  }

  private animate(config: Phaser.Types.Tweens.TweenBuilderConfig) {
    const tween = this.tweens.add(config);
    this.panelTweens.push(tween);
    return tween;
  }

  private after(delay: number, callback: () => void) {
    this.panelTimers.push(this.time.delayedCall(delay, callback));
  }

  private every(config: Phaser.Types.Time.TimerEventConfig) {
    this.panelTimers.push(this.time.addEvent(config));
  }

  // The shop backdrop cropped to the panel, with a black frame.
  private drawPicture() {
    const { x, y, w, h } = PANEL;
    const frame = this.add.graphics();
    frame.fillStyle(COLORS.ink, 0.5).fillRect(x + 4, y + 5, w, h);
    this.panelLayer.add(frame);

    if (this.textures.exists('bg-rema')) {
      // Show the lower middle of the backdrop, where the shop floor is.
      const cropX = (GAME_WIDTH - w) / 2;
      const cropY = GAME_HEIGHT - h;
      // The crop is in texture pixels, so ART_SCALE times the world size.
      const image = showArt(this.add.image(x - cropX, y - cropY, 'bg-rema'))
        .setOrigin(0)
        .setCrop(cropX * ART_SCALE, cropY * ART_SCALE, w * ART_SCALE, h * ART_SCALE);
      this.panelLayer.add(image);
    } else {
      this.panelLayer.add(this.drawShopFallback());
    }

    // The shop door on the right, with a little Dannebrog sticker.
    const door = this.add.graphics();
    door.fillStyle(0x9fd6ef, 0.85).fillRect(DOOR_X, FLOOR_Y - 92, 64, 92);
    door.lineStyle(4, 0x3a3f55).strokeRect(DOOR_X, FLOOR_Y - 92, 64, 92);
    door.lineStyle(2, 0x3a3f55).lineBetween(DOOR_X + 32, FLOOR_Y - 92, DOOR_X + 32, FLOOR_Y);
    door.fillStyle(0xffffff, 0.5).fillRect(DOOR_X + 6, FLOOR_Y - 84, 6, 30);
    this.panelLayer.add(door);

    const border = this.add.graphics();
    border.lineStyle(4, COLORS.ink).strokeRect(x, y, w, h);
    this.panelLayer.add(border);
  }

  private drawShopFallback() {
    const { x, y, w, h } = PANEL;
    const g = this.add.graphics();
    g.fillStyle(0xe8eef5).fillRect(x, y, w, h);
    g.fillStyle(0x1f4e9c).fillRect(x, y, w, 22);
    g.fillStyle(COLORS.red).fillRect(x, y + 22, w, 6);
    // Shelves full of colourful goods.
    const goods = [0xe5383b, 0xffd23f, 0x80ed99, 0x4cc9f0, 0xff9eb5, 0xf4a261];
    for (let sx = x + 16; sx < DOOR_X - 60; sx += 130) {
      g.fillStyle(0xb8bcc4).fillRect(sx, y + 44, 110, h - 58);
      for (let row = 0; row < 4; row++) {
        const ry = y + 52 + row * 34;
        g.fillStyle(0x8a8ea3).fillRect(sx, ry + 22, 110, 4);
        for (let i = 0; i < 9; i++) g.fillStyle(goods[(i + row + sx) % goods.length]).fillRect(sx + 4 + i * 12, ry + 6, 9, 16);
      }
    }
    g.fillStyle(0xc9ccd6).fillRect(x, FLOOR_Y, w, y + h - FLOOR_Y);
    return g;
  }

  private addActor(who: Who, texture: string, x: number, animation: string, scale = 1.5) {
    const sprite = this.add.sprite(x, FLOOR_Y, texture).setOrigin(0.5, 1).setScale(artScale(scale)).play(animation);
    this.panelLayer.add(sprite);
    this.actors.set(who, sprite);
    return sprite;
  }

  // Where everyone stands and what they do in each panel.
  private directPanel(index: number) {
    const left = PANEL.x;
    switch (index) {
      case 0: {
        // The family shops, Mads waits by the door.
        this.addActor('far', 'far', left + 90, 'far-idle');
        this.addActor('mor', 'mor', left + 135, 'mor-idle');
        this.addActor('william', 'william', left + 200, 'william-idle');
        const frederik = this.addActor('frederik', 'frederik', left + 245, 'frederik-cheer');
        this.animate({ targets: frederik, y: FLOOR_Y - 4, duration: 300, yoyo: true, repeat: -1 });
        this.addActor('mads', 'mads', DOOR_X - 24, 'mads-idle', 2);
        break;
      }
      case 1: {
        // Mads sits nicely and wags.
        const mads = this.addActor('mads', 'mads', DOOR_X - 60, 'mads-idle', 3);
        this.animate({ targets: mads, angle: { from: -4, to: 4 }, duration: 260, yoyo: true, repeat: -1 });
        this.addHeart(mads.x + 30, FLOOR_Y - 90);
        break;
      }
      case 2: {
        // Kaos-Katten sneaks past and sticks her tongue out.
        const mads = this.addActor('mads', 'mads', DOOR_X - 40, 'mads-bark', 2.5).setFlipX(true);
        const cat = this.addActor('kat', 'kaos-kat', left - 40, 'kaos-kat-run', 2);
        this.animate({
          targets: cat, x: left + 230, duration: 1300, ease: 'Sine.out',
          onComplete: () => {
            cat.play('kaos-kat-hiss');
            playSound(this, 'sfx-mjav');
            this.addTongue(cat);
          },
        });
        this.animate({ targets: mads, y: FLOOR_Y - 10, duration: 140, yoyo: true, delay: 1900 });
        this.addMark(mads.x, FLOOR_Y - 92, '!');
        break;
      }
      case 3: {
        // The chase: out of the door and away.
        const cat = this.addActor('kat', 'kaos-kat', left + 260, 'kaos-kat-run', 2);
        const mads = this.addActor('mads', 'mads', left + 90, 'mads-run', 2.5);
        // Both vanish out through the door.
        const exit = DOOR_X + 32;
        this.animate({ targets: cat, x: exit, duration: 1100, ease: 'Quad.in', onComplete: () => cat.setVisible(false) });
        this.animate({ targets: mads, x: exit, duration: 1500, delay: 250, ease: 'Quad.in', onComplete: () => mads.setVisible(false) });
        this.after(400, () => playSound(this, 'sfx-bark'));
        this.addSpeedLines();
        break;
      }
      default: {
        // Mads, alone and lost.
        const mads = this.addActor('mads', 'mads', PANEL.x + PANEL.w / 2, 'mads-idle', 3);
        this.every({ delay: 900, loop: true, callback: () => mads.setFlipX(!mads.flipX) });
        this.addMark(mads.x - 64, FLOOR_Y - 60, '?');
        this.addMark(mads.x + 64, FLOOR_Y - 70, '?');
      }
    }
  }

  private addBubble(who: Who, text: string, index: number) {
    const actor = this.actors.get(who);
    if (!actor || !actor.active) return;
    const label = addInkText(this, 0, 0, text, 12, BUBBLE_MAX_WIDTH);
    const w = label.width + 18;
    const h = label.height + 12;
    // Keep the bubble inside the picture, above the speaker's head. The first bubble leans
    // right and the second left, so two people side by side don't cover each other.
    const top = actor.y - actor.displayHeight - h - 14;
    const leanX = index % 2 === 0 ? actor.x - 18 : actor.x - w + 18;
    const bx = Phaser.Math.Clamp(leanX, PANEL.x + 6, PANEL.x + PANEL.w - w - 6);
    const by = Math.max(PANEL.y + 6, top);
    const g = this.add.graphics();
    g.fillStyle(0xffffff).fillRoundedRect(bx, by, w, h, 10);
    g.lineStyle(2, COLORS.ink).strokeRoundedRect(bx, by, w, h, 10);
    const tailX = Phaser.Math.Clamp(actor.x, bx + 12, bx + w - 12);
    g.fillStyle(0xffffff).fillTriangle(tailX - 6, by + h - 1, tailX + 6, by + h - 1, tailX, by + h + 9);
    g.lineStyle(2, COLORS.ink).lineBetween(tailX - 6, by + h, tailX, by + h + 9).lineBetween(tailX + 6, by + h, tailX, by + h + 9);
    label.setPosition(bx + w / 2, by + h / 2);
    const bubble = this.add.container(0, 0, [g, label]);
    this.panelLayer.add(bubble);
    bubble.setAlpha(0);
    this.animate({ targets: bubble, alpha: 1, duration: 150 });
    if (who === 'mads') playSound(this, 'sfx-bark');
  }

  private addTongue(cat: Phaser.GameObjects.Sprite) {
    const g = this.add.graphics({ x: cat.x + cat.displayWidth * 0.42, y: cat.y - cat.displayHeight * 0.55 });
    g.fillStyle(0xff6f91).fillRoundedRect(0, 0, 10, 6, 3);
    g.lineStyle(1, COLORS.ink).strokeRoundedRect(0, 0, 10, 6, 3);
    this.panelLayer.add(g);
    this.animate({ targets: g, scaleX: { from: 0.2, to: 1 }, duration: 150, yoyo: true, hold: 500, repeat: -1, repeatDelay: 200 });
  }

  private addHeart(x: number, y: number) {
    const g = this.add.graphics({ x, y });
    g.fillStyle(0xe5383b).fillCircle(-4, 0, 5).fillCircle(4, 0, 5).fillTriangle(-9, 1, 9, 1, 0, 11);
    this.panelLayer.add(g);
    this.animate({ targets: g, y: y - 14, alpha: { from: 1, to: 0 }, duration: 1400, repeat: -1 });
  }

  private addMark(x: number, y: number, mark: string) {
    const text = addText(this, x, y, mark, 28, COLORS.yellowCss);
    this.panelLayer.add(text);
    this.animate({ targets: text, scale: { from: 0.6, to: 1.2 }, duration: 400, yoyo: true, repeat: -1 });
  }

  private addSpeedLines() {
    const g = this.add.graphics();
    g.lineStyle(2, 0xffffff, 0.8);
    for (let i = 0; i < 6; i++) {
      const y = FLOOR_Y - 10 - i * 14;
      g.lineBetween(PANEL.x + 20 + (i % 3) * 20, y, PANEL.x + 90 + (i % 2) * 30, y);
    }
    this.panelLayer.add(g);
    this.animate({ targets: g, x: 60, alpha: 0, duration: 1600 });
  }

  // The last panel: the mission and how to play.
  private addGoal() {
    const g = this.add.graphics();
    const w = 520;
    const h = 70;
    const x = (GAME_WIDTH - w) / 2;
    const y = PANEL.y + 12;
    drawPanel(g, x, y, w, h, COLORS.red, 8);
    g.lineStyle(2, COLORS.white).strokeRoundedRect(x + 4, y + 4, w - 8, h - 8, 6);
    const goal = addText(this, GAME_WIDTH / 2, y + 24, TEXT.intro.goal, 16);
    const controls = addText(this, GAME_WIDTH / 2, y + 50, usesTouch(this) ? TEXT.controlsTouch : TEXT.controlsKeys, 11);
    const box = this.add.container(0, 0, [g, goal, controls]);
    this.panelLayer.add(box);
    box.setAlpha(0).setY(-12);
    this.animate({ targets: box, alpha: 1, y: 0, duration: 350, ease: 'Back.out', delay: 200 });
  }
}
