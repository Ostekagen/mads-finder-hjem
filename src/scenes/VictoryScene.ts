import Phaser from 'phaser';
import { playMusic, playSound } from '../audio';
import { artScale, ensureTexture, setUpCamera, showArt } from '../art';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { getSavedStars } from '../features/collectibles';
import { LEVELS } from '../levels';
import { TEXT } from '../text';
import {
  COLORS, addBalloon, addBunting, addButton, addConfetti, addFlagPole, addSky, addText,
} from '../ui';

// Where everyone's feet are. bg-hjem should have its ground at about this height.
const FEET_Y = 334;
const HOUSE = { x: 360, w: 250, h: 112 };
const MADS_STOP_X = 300;
const RUN_MS = 3200;

// The ending at home: Mads runs home to the family, the cake and the party.
export class VictoryScene extends Phaser.Scene {
  constructor() {
    super('victory');
  }

  create() {
    setUpCamera(this);
    if (this.textures.exists('bg-hjem')) showArt(this.add.image(0, 0, 'bg-hjem')).setOrigin(0);
    else this.drawHomeFallback();
    playMusic(this, 'music-fodselsdag');

    addBunting(this, -10, GAME_WIDTH / 2, 0, 16);
    addBunting(this, GAME_WIDTH / 2, GAME_WIDTH + 10, 0, 16);
    addFlagPole(this, 20, FEET_Y, 120, 40);
    [[60, 150], [96, 120], [540, 110], [580, 150], [612, 125]].forEach(([x, y], i) =>
      addBalloon(this, x, y, COLORS.balloons[i % COLORS.balloons.length], 1.2));

    // The family waits in front of the house.
    const family = [
      { key: 'far', x: 420 },
      { key: 'mor', x: 466 },
      { key: 'william', x: 512 },
      { key: 'frederik', x: 556 },
    ].map(({ key, x }) => this.add.sprite(x, FEET_Y, key).setOrigin(0.5, 1).setScale(artScale(2)).play(`${key}-idle`));

    // The birthday cake on a little table.
    const table = this.add.graphics();
    table.fillStyle(0xffffff).fillRect(340, FEET_Y - 34, 64, 6);
    table.fillStyle(COLORS.red).fillRect(340, FEET_Y - 30, 64, 4);
    table.fillStyle(0x8b5a2b).fillRect(346, FEET_Y - 28, 4, 28).fillRect(394, FEET_Y - 28, 4, 28);
    const cake = showArt(this.add.image(372, FEET_Y - 34, ensureTexture(this, 'lagkage-stor', 0xff9eb5, 48, 40))).setOrigin(0.5, 1);
    this.tweens.add({ targets: cake, scaleY: artScale(1.04), duration: 500, yoyo: true, repeat: -1 });

    // Mads runs in from the left.
    const mads = this.add.sprite(-40, FEET_Y, 'mads').setOrigin(0.5, 1).setScale(artScale(2.5)).play('mads-run');
    this.tweens.add({
      targets: mads, x: MADS_STOP_X, duration: RUN_MS, ease: 'Sine.out',
      onComplete: () => {
        mads.play('mads-bark');
        playSound(this, 'sfx-bark');
        this.celebrate(family, mads);
      },
    });

    const toMenu = () => this.scene.start('menu');
    this.input.keyboard!.once('keydown-ENTER', toMenu);
    this.input.keyboard!.once('keydown-ESC', toMenu);
  }

  private celebrate(family: Phaser.GameObjects.Sprite[], mads: Phaser.GameObjects.Sprite) {
    playSound(this, 'sfx-hurra');
    family.forEach((person, i) => {
      person.play(`${person.texture.key}-cheer`);
      this.tweens.add({ targets: person, y: FEET_Y - 10, duration: 260, yoyo: true, repeat: -1, delay: i * 90, ease: 'Quad.out' });
    });
    // Mads jumps for joy.
    this.time.delayedCall(500, () => mads.play('mads-idle'));
    this.tweens.add({
      targets: mads, y: FEET_Y - 26, duration: 300, yoyo: true, repeat: -1, repeatDelay: 300, ease: 'Quad.out', delay: 500,
      onYoyo: () => mads.play('mads-fall'),
      onRepeat: () => mads.play('mads-jump'),
    });
    addConfetti(this, GAME_WIDTH, 25);

    const title = addText(this, GAME_WIDTH / 2, 66, TEXT.ending.title, 32, COLORS.yellowCss).setStroke(COLORS.inkCss, 8);
    title.setScale(0);
    this.tweens.add({
      targets: title, scale: 1, duration: 600, ease: 'Back.out',
      onComplete: () => this.tweens.add({ targets: title, angle: { from: -2, to: 2 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' }),
    });

    const total = LEVELS.reduce((sum, level) => sum + getSavedStars(level), 0);
    const details = [
      addText(this, GAME_WIDTH / 2, 104, TEXT.ending.body, 14),
      addText(this, GAME_WIDTH / 2, 126, TEXT.ending.stars(total, LEVELS.length * 3), 12, COLORS.yellowCss),
    ];
    details.forEach((text) => text.setAlpha(0));
    this.tweens.add({ targets: details, alpha: 1, duration: 500, delay: 900 });

    this.time.delayedCall(1400, () => {
      const button = addButton(this, GAME_WIDTH / 2, 160, TEXT.backToMenu, () => this.scene.start('menu'), { width: 150 });
      button.setAlpha(0);
      this.tweens.add({ targets: button, alpha: 1, duration: 400 });
    });
  }

  // Until the real backdrop exists: a sunny garden with a low, flat-roofed grey house.
  private drawHomeFallback() {
    addSky(this, 0x5fb7f0, 0xd6f1ff, GAME_WIDTH, GAME_HEIGHT);
    const g = this.add.graphics();
    const top = FEET_Y - HOUSE.h;
    // House of dark grey brick with a flat roof, a black door and a wide garage door.
    g.fillStyle(0x4a4d55).fillRect(HOUSE.x, top, HOUSE.w, HOUSE.h);
    g.fillStyle(0x2e3036).fillRect(HOUSE.x - 8, top - 10, HOUSE.w + 16, 12);
    g.lineStyle(1, 0x3c3f46);
    for (let y = top + 8; y < FEET_Y; y += 8) g.lineBetween(HOUSE.x, y, HOUSE.x + HOUSE.w, y);
    g.fillStyle(0x15161a).fillRect(HOUSE.x + 20, top + 30, 26, HOUSE.h - 30);
    g.fillStyle(0x15161a).fillRect(HOUSE.x + 150, top + 40, 92, HOUSE.h - 40);
    g.fillStyle(0xa9d6f0).fillRect(HOUSE.x + 62, top + 22, 70, 36);
    g.lineStyle(3, 0x15161a).strokeRect(HOUSE.x + 62, top + 22, 70, 36);
    // A red-brown beech hedge on the left.
    g.fillStyle(0x8a3b24).fillRoundedRect(60, FEET_Y - 40, 220, 42, 12);
    g.fillStyle(0x9e4a2c);
    for (let x = 70; x < 270; x += 18) g.fillCircle(x, FEET_Y - 36, 9);
    // Grass.
    g.fillStyle(0x5fb548).fillRect(0, FEET_Y, GAME_WIDTH, GAME_HEIGHT - FEET_Y);
    g.fillStyle(0x4c9a3a).fillRect(0, FEET_Y, GAME_WIDTH, 3);
  }
}
