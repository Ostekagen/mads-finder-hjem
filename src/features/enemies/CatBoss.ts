import Phaser from 'phaser';
import { ensureTexture, setBodyBox, showArt } from '../../art';
import { ENEMIES } from '../../config';
import type { GameScene } from '../../scenes/GameScene';
import { hasPowerUpWaiting, spawnPowerUp } from '../powerups';
import { setSniffTarget } from '../sniff';
import { CAT_COLOR, CAT_FRAME, catFrame } from './CatChase';
import { onBarkHit } from './powerupAdapter';
import { isLanding, isSolidTile, isStandable, levelOver, listen, playIfExists, playSound, showDizzy } from './shared';
import { clearYarn, throwYarn } from './yarn';

const BODY = { width: 30, height: 24, offsetX: 5, offsetY: 8 };
const DIZZY_LEAN_DEGREES = 12;
const HISS_POSE_MS = 350;
const FLINCH_SHAKE_PX = 3;
const PIP_SIZE = 6;
const PIP_GAP = 3;
const PIP_COLOR = 0xff8c1a;
const PIP_ABOVE_PX = 12;
const HIT_FLASH_MS = 160;
const HIT_TINT = 0xff9999;
const MIN_PERCH_TILES = 2;
const FLOOR_PERCH_OFFSET_PX = 128;
const BOUNCE_OFF_SPEED = 300;
const FUR_TUFTS = 6;

type Mode = 'waiting' | 'attacking' | 'falling' | 'dazed' | 'fleeing';

interface Perch {
  x: number;
  feetY: number;
}

// The final fight at the playground. Kaos-Katten hops between the tops of the climbing
// frame and throws yarn at Mads. After each volley she gets dizzy and tumbles to the
// floor: that is when Mads can jump on her. 6 stomps and she flees, meowing.
export class CatBoss extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  declare scene: GameScene;

  private mode: Mode = 'waiting';
  private hits = 0;
  private throwsLeft = 0;
  private throwsSinceHop = 0;
  private nextThrowAt = 0;
  private dazedUntil = 0;
  private safeUntil = 0;
  private posedUntil = 0;
  private flinchUntil = 0;
  private nextDropAt = 0;
  private dropSide = -1;
  private hop?: Phaser.Tweens.Tween;
  private stopDizzy?: () => void;
  private perch: Perch;
  private readonly home: Perch;
  private readonly perches: Perch[];
  private readonly pips: Phaser.GameObjects.Rectangle[];

  constructor(scene: GameScene, x: number, feetY: number) {
    const { width, height } = ENEMIES.chase;
    super(scene, x, feetY, ensureTexture(scene, 'kaos-kat', CAT_COLOR, width, height));
    scene.add.existing(this);
    scene.physics.add.existing(this);
    showArt(this, ENEMIES.boss.scale).setDepth(2);
    setBodyBox(this.body, BODY.width, BODY.height, BODY.offsetX, BODY.offsetY);
    this.body.setAllowGravity(false).setImmovable(true);
    scene.physics.add.overlap(scene.mads, this, () => this.touch());

    this.home = { x, feetY };
    this.perch = this.home;
    this.perches = this.findPerches();
    this.placeOn(this.home);
    this.pose(0);
    this.pips = this.createPips();

    setSniffTarget(scene, () => (this.mode === 'fleeing' ? null : { x: this.x, y: this.y }));
    // The scene clock, not the update argument: stuns and timers elsewhere use scene.time.now.
    listen(scene, Phaser.Scenes.Events.UPDATE, () => this.tick(scene.time.now));
    listen(scene, 'mads:fart', () => this.onFart());
    listen(scene, 'mads:respawned', () => this.onRespawned());
  }

  // Tops of platforms near the boss point, with room above them to stand.
  private findPerches(): Perch[] {
    const { ground } = this.scene;
    const { tileWidth, tileHeight } = ground.tilemap;
    const { perchRangeX, perchMaxRiseTiles } = ENEMIES.boss;
    const homeRow = Math.round(this.home.feetY / tileHeight);
    const firstColumn = Math.max(0, Math.floor((this.home.x - perchRangeX) / tileWidth));
    const lastColumn = Math.min(ground.tilemap.width - 1, Math.floor((this.home.x + perchRangeX) / tileWidth));
    const standable = (column: number, row: number) => {
      const x = (column + 0.5) * tileWidth;
      const y = (row + 0.5) * tileHeight;
      return isStandable(this.scene, x, y)
        && !isSolidTile(this.scene, x, y - tileHeight)
        && !isSolidTile(this.scene, x, y - tileHeight * 2);
    };

    const perches: Perch[] = [];
    for (let row = homeRow - perchMaxRiseTiles; row < homeRow; row++) {
      let runStart = -1;
      for (let column = firstColumn; column <= lastColumn + 1; column++) {
        const open = column <= lastColumn && standable(column, row);
        if (open && runStart < 0) runStart = column;
        if (!open && runStart >= 0) {
          if (column - runStart >= MIN_PERCH_TILES) {
            perches.push({ x: ((runStart + column) / 2) * tileWidth, feetY: row * tileHeight });
          }
          runStart = -1;
        }
      }
    }
    // Without a climbing frame she hops about on the floor instead.
    if (perches.length === 0) {
      for (const side of [-1, 1]) {
        const x = this.home.x + side * FLOOR_PERCH_OFFSET_PX;
        if (isStandable(this.scene, x, this.home.feetY + tileHeight / 2)) perches.push({ x, feetY: this.home.feetY });
      }
    }
    return perches.length ? perches : [this.home];
  }

  private createPips() {
    const { hitsToDefeat } = ENEMIES.boss;
    return Array.from({ length: hitsToDefeat }, () =>
      this.scene.add.rectangle(0, 0, PIP_SIZE, PIP_SIZE, PIP_COLOR).setStrokeStyle(1, 0x000000, 0.6).setDepth(3));
  }

  private placePips() {
    const left = this.x - ((this.pips.length - 1) * (PIP_SIZE + PIP_GAP)) / 2;
    const y = this.y - this.displayHeight / 2 - PIP_ABOVE_PX;
    this.pips.forEach((pip, i) => pip.setPosition(left + i * (PIP_SIZE + PIP_GAP), y));
  }

  private tick(time: number) {
    if (this.mode === 'fleeing' || levelOver(this.scene)) return;
    onBarkHit(this.scene, this, () => this.flinch(time));
    this.placePips();
    if (!this.hop && this.mode !== 'falling') this.setFlipX(this.scene.mads.x < this.x);
    if (time >= this.posedUntil && this.mode !== 'dazed' && this.mode !== 'falling' && !this.hop) this.pose(0);

    if (this.mode === 'waiting') {
      if (Math.abs(this.scene.mads.x - this.x) < ENEMIES.boss.wakeDistanceX) this.wake(time);
      return;
    }
    this.maybeDrop(time);
    if (this.mode === 'dazed') {
      if (time >= this.dazedUntil) this.recover(time);
    } else if (this.mode === 'attacking' && !this.hop && time >= this.nextThrowAt && time >= this.flinchUntil) {
      if (this.throwsLeft > 0) this.throwFan(time);
      else this.getDizzy();
    }
  }

  private phase() {
    const { phases, hitsToDefeat } = ENEMIES.boss;
    return phases[Math.min(phases.length - 1, Math.floor((this.hits * phases.length) / hitsToDefeat))];
  }

  private wake(time: number) {
    this.hiss(time);
    this.nextDropAt = time + ENEMIES.boss.firstDropMs;
    this.startVolley(time, this.phase().gapMs);
    this.hopToPerch();
  }

  private startVolley(time: number, delayMs: number) {
    this.mode = 'attacking';
    this.throwsLeft = this.phase().throws;
    this.throwsSinceHop = 0;
    this.nextThrowAt = time + delayMs;
  }

  private throwFan(time: number) {
    const { mads } = this.scene;
    const { fanSpreadX, throwFlightMs, hopEveryThrows } = ENEMIES.boss;
    const { fan, gapMs } = this.phase();
    for (let i = 0; i < fan; i++) {
      const offset = (i - (fan - 1) / 2) * fanSpreadX;
      throwYarn(this.scene, this.x, this.y - 12, mads.x + offset, mads.y, throwFlightMs);
    }
    this.hiss(time);
    this.throwsLeft -= 1;
    this.throwsSinceHop += 1;
    this.nextThrowAt = time + gapMs;
    if (this.throwsLeft > 0 && this.throwsSinceHop >= hopEveryThrows) {
      this.throwsSinceHop = 0;
      this.scene.time.delayedCall(HISS_POSE_MS, () => {
        if (this.mode === 'attacking') this.hopToPerch();
      });
    }
  }

  // Leaps in an arc to another perch, never the one she is on.
  private hopToPerch(target?: Perch) {
    const choices = this.perches.filter((perch) => perch !== this.perch);
    const to = target ?? Phaser.Utils.Array.GetRandom(choices.length ? choices : this.perches);
    const fromX = this.x;
    const fromFeet = this.feetY();
    const peak = Math.min(fromFeet, to.feetY) - ENEMIES.boss.hopArcPx;
    this.stopHop();
    this.perch = to;
    this.setFlipX(to.x < fromX);
    playIfExists(this, 'kaos-kat-run');
    this.hop = this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: ENEMIES.boss.hopMs,
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 0;
        // A curve through the start, the peak and the end.
        const a = Phaser.Math.Linear(fromFeet, peak, t);
        const b = Phaser.Math.Linear(peak, to.feetY, t);
        this.setFeet(Phaser.Math.Linear(fromX, to.x, t), Phaser.Math.Linear(a, b, t));
      },
      onComplete: () => {
        this.hop = undefined;
        this.placeOn(to);
        this.pose(0);
      },
    });
  }

  private stopHop() {
    this.hop?.stop();
    this.hop = undefined;
  }

  // At the end of a volley: wobbles, then tumbles down to the floor, seeing stars.
  private getDizzy(ms = this.phase().dazedMs) {
    const time = this.scene.time.now;
    this.stopHop();
    this.mode = 'falling';
    this.pose(CAT_FRAME.dizzy);
    this.stopDizzy?.();
    const floorY = this.floorBelow();
    const fallMs = floorY - this.feetY() > 4 ? ENEMIES.boss.fallMs : 0;
    this.dazedUntil = time + fallMs + ms;
    this.stopDizzy = showDizzy(this.scene, this, fallMs + ms);
    this.scene.tweens.add({
      targets: this,
      y: floorY - this.displayHeight / 2,
      angle: this.flipX ? -DIZZY_LEAN_DEGREES : DIZZY_LEAN_DEGREES,
      duration: Math.max(fallMs, 1),
      ease: 'Bounce.easeOut',
      onComplete: () => {
        this.perch = { x: this.x, feetY: floorY };
        this.mode = 'dazed';
        if (fallMs) playSound(this.scene, 'sfx-stomp');
      },
    });
  }

  // The floor of the arena right under her.
  private floorBelow() {
    const { tileHeight } = this.scene.ground.tilemap;
    for (let y = Math.max(this.feetY(), this.home.feetY); y < this.home.feetY + tileHeight * 4; y += tileHeight) {
      if (isSolidTile(this.scene, this.x, y + tileHeight / 2)) return y;
    }
    return this.home.feetY;
  }

  // Shakes off the dizziness and springs back up the climbing frame.
  private recover(time: number) {
    this.stopDizzy?.();
    this.scene.tweens.killTweensOf(this);
    this.setAngle(0);
    this.hiss(time);
    this.startVolley(time, ENEMIES.boss.hopMs + this.phase().gapMs);
    this.hopToPerch();
  }

  private onFart() {
    if (this.mode === 'attacking') this.getDizzy(ENEMIES.stunMs);
    else if (this.mode === 'dazed') {
      this.dazedUntil = Math.max(this.dazedUntil, this.scene.time.now + ENEMIES.stunMs);
      this.stopDizzy?.();
      this.stopDizzy = showDizzy(this.scene, this, this.dazedUntil - this.scene.time.now);
    }
  }

  // A bark only startles her: a shudder and a short pause before the next throw.
  private flinch(time: number) {
    if (this.mode === 'waiting' || this.mode === 'dazed' || time < this.flinchUntil) return;
    this.flinchUntil = time + ENEMIES.boss.flinchMs;
    this.nextThrowAt = Math.max(this.nextThrowAt, this.flinchUntil);
    this.hiss(time);
    if (!this.hop && this.mode === 'attacking') {
      this.scene.tweens.add({ targets: this, x: this.x + FLINCH_SHAKE_PX, duration: 40, yoyo: true, repeat: 3 });
    }
  }

  private touch() {
    const { mads, time } = this.scene;
    if (this.mode === 'fleeing' || levelOver(this.scene)) return;
    const now = time.now;
    if (isLanding(this.scene, this.body)) {
      mads.setVelocityY(-ENEMIES.stompBounce);
      mads.setVelocityX(mads.x < this.x ? -ENEMIES.boss.stompPushSpeed : ENEMIES.boss.stompPushSpeed);
      if (this.mode === 'dazed' && now >= this.safeUntil) {
        this.safeUntil = now + ENEMIES.boss.safeAfterStompMs;
        this.takeDamage(now);
      } else {
        // Bouncing off a cat that isn't dizzy does nothing, and doesn't hurt.
        mads.setVelocityY(-BOUNCE_OFF_SPEED);
        this.safeUntil = Math.max(this.safeUntil, now + 300);
      }
    } else if ((this.mode === 'attacking' || this.mode === 'waiting') && now >= this.safeUntil) {
      mads.takeHit();
    }
  }

  private takeDamage(time: number) {
    this.hits += 1;
    this.pips[this.hits - 1]?.setFillStyle(0x444444, 0.5);
    playSound(this.scene, 'sfx-stomp');
    this.puffFur();
    this.setTint(HIT_TINT);
    this.scene.time.delayedCall(HIT_FLASH_MS, () => this.clearTint());
    if (this.hits >= ENEMIES.boss.hitsToDefeat) {
      this.flee();
      return;
    }
    // Leaps up with a yowl, and gives Mads a moment before the next volley.
    this.recover(time);
    this.nextThrowAt = time + ENEMIES.boss.safeAfterStompMs + ENEMIES.boss.hopMs;
  }

  // Now and then a spare can of beans rolls out onto the floor.
  private maybeDrop(time: number) {
    const { dropEveryMs, dropOffsetX } = ENEMIES.boss;
    if (time < this.nextDropAt) return;
    this.nextDropAt = time + dropEveryMs;
    if (this.scene.mads.powerUp === 'boenner' || hasPowerUpWaiting(this.scene, 'boenner')) return;
    this.dropSide *= -1;
    const { tileHeight } = this.scene.ground.tilemap;
    const sides = [this.dropSide, -this.dropSide];
    const side = sides.find((s) => isStandable(this.scene, this.home.x + s * dropOffsetX, this.home.feetY + tileHeight / 2));
    const x = side === undefined ? this.home.x : this.home.x + side * dropOffsetX;
    const bean = spawnPowerUp(this.scene, 'boenner', x, this.home.feetY, false);
    const scale = bean.scale;
    this.scene.tweens.add({ targets: bean, scale: { from: 0, to: scale }, duration: 250, ease: 'Back.easeOut' });
  }

  private onRespawned() {
    if (this.mode === 'fleeing') return;
    clearYarn(this.scene);
    this.stopHop();
    this.stopDizzy?.();
    this.scene.tweens.killTweensOf(this);
    this.mode = 'waiting';
    this.dazedUntil = 0;
    this.nextThrowAt = 0;
    this.flinchUntil = 0;
    this.safeUntil = 0;
    this.setAngle(0).clearTint();
    this.perch = this.home;
    this.placeOn(this.home);
    this.pose(0);
  }

  // Beaten: she leaps up with a hiss, then runs off the screen meowing.
  private flee() {
    const { scene } = this;
    const { fleeSpeed, finishDelayMs } = ENEMIES.boss;
    this.mode = 'fleeing';
    this.stopHop();
    this.stopDizzy?.();
    scene.tweens.killTweensOf(this);
    this.disableBody();
    this.setAngle(0);
    this.pips.forEach((pip) => pip.destroy());
    clearYarn(scene);
    setSniffTarget(scene);

    const away = this.scene.mads.x < this.x ? 1 : -1;
    const { worldView } = scene.cameras.main;
    const offScreenX = away > 0 ? worldView.right + this.displayWidth : worldView.left - this.displayWidth;
    const fleeMs = (Math.abs(offScreenX - this.x) / fleeSpeed) * 1000;
    this.setFlipX(away < 0);
    this.pose(CAT_FRAME.hiss);
    playSound(scene, 'sfx-hvaes');
    scene.tweens.chain({
      targets: this,
      tweens: [
        { y: this.y - 40, duration: 220, yoyo: true, ease: 'Quad.easeOut' },
        {
          x: offScreenX,
          duration: fleeMs,
          ease: 'Quad.easeIn',
          onStart: () => {
            playIfExists(this, 'kaos-kat-run');
            playSound(scene, 'sfx-mjav');
          },
        },
      ],
    });
    scene.time.delayedCall(fleeMs + 440, () => this.setVisible(false));
    scene.time.delayedCall(finishDelayMs + fleeMs, () => scene.finishLevel());
  }

  private hiss(time: number) {
    this.posedUntil = time + HISS_POSE_MS;
    this.pose(CAT_FRAME.hiss);
    playSound(this.scene, 'sfx-hvaes');
  }

  private pose(frame: number) {
    this.stop().setFrame(catFrame(this, frame));
  }

  private puffFur() {
    for (let i = 0; i < FUR_TUFTS; i++) {
      const tuft = this.scene.add.circle(this.x, this.y - 8, 3, CAT_COLOR).setDepth(5);
      this.scene.tweens.add({
        targets: tuft,
        x: this.x + Phaser.Math.Between(-30, 30),
        y: this.y - Phaser.Math.Between(10, 40),
        alpha: 0,
        duration: 600,
        onComplete: () => tuft.destroy(),
      });
    }
  }

  private feetY() {
    return this.y + this.displayHeight / 2;
  }

  private setFeet(x: number, feetY: number) {
    this.setPosition(x, feetY - this.displayHeight / 2);
  }

  private placeOn(perch: Perch) {
    this.setFeet(perch.x, perch.feetY);
  }
}
