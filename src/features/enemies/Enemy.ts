import Phaser from 'phaser';
import { artScale, ensureTexture, setBodyBox, showArt } from '../../art';
import { ENEMIES } from '../../config';
import type { GameScene } from '../../scenes/GameScene';
import { isLanding, isStandable, levelOver, playIfExists, playSound, showDizzy } from './shared';

export type EnemyKind = keyof typeof ENEMIES.kinds;
export type WalkingKind = Exclude<EnemyKind, 'maage'>;

const ANIMATIONS: Record<WalkingKind, string> = {
  ansat: 'ansat-walk',
  vogn: 'vogn-roll',
  svane: 'svane-walk',
  and: 'and-walk',
};

const SQUASHED_SCALE = 0.2;
const SQUASHED_MS = 120;
const SQUASHED_HOLD_MS = 500;
const STUN_SHAKE_PX = 2;

// Everything the enemy list needs, so the maage can behave differently.
export interface Foe {
  alive: boolean;
  tick(time: number): void;
  stun(time: number): void;
  reset(time: number): void;
  sprite: Phaser.Physics.Arcade.Sprite;
}

// A walking enemy. ansat patrols slowly, and patrols fast and low, svane patrols and
// rushes at Mads in short bursts, vogn notices Mads, wobbles, then charges.
export class Enemy extends Phaser.Physics.Arcade.Sprite implements Foe {
  declare body: Phaser.Physics.Arcade.Body;
  declare scene: GameScene;

  alive = true;
  sprite = this;

  private readonly homeX: number;
  private readonly homeY: number;
  private direction = -1;
  private stunnedUntil = 0;
  private stopDizzy?: () => void;
  private charging = false;
  private chargeAt = 0;
  private burstUntil = 0;
  private restUntil = 0;
  private wobble?: Phaser.Tweens.Tween;

  constructor(scene: GameScene, private readonly kind: WalkingKind, x: number, feetY: number) {
    const { color, width, height } = ENEMIES.kinds[kind];
    super(scene, x, feetY - height / 2, ensureTexture(scene, kind, color, width, height));
    this.homeX = this.x;
    this.homeY = this.y;
    showArt(this);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const { hitboxInsetX, hitboxInsetTop } = ENEMIES;
    setBodyBox(this.body, width - hitboxInsetX * 2, height - hitboxInsetTop, hitboxInsetX, hitboxInsetTop);
    this.body.setCollideWorldBounds(true);
    scene.physics.add.collider(this, scene.ground);
    scene.physics.add.overlap(scene.mads, this, () => this.touch());
    playIfExists(this, ANIMATIONS[kind]);
  }

  tick(time: number) {
    if (this.y > this.scene.ground.tilemap.heightInPixels) {
      this.reset(time);
      return;
    }
    if (this.isStunned(time)) {
      this.setVelocityX(0);
      this.anims.pause();
      return;
    }
    this.anims.resume();
    if (this.kind === 'vogn') this.vogn(time);
    else if (this.kind === 'svane') this.svane(time);
    else this.patrol(ENEMIES.kinds[this.kind].speed);
    this.setFlipX(this.direction < 0);
  }

  stun(time: number) {
    if (!this.alive) return;
    this.stopWobble();
    this.charging = false;
    this.stunnedUntil = time + ENEMIES.stunMs;
    this.stopDizzy?.();
    this.stopDizzy = showDizzy(this.scene, this, ENEMIES.stunMs);
    // A little shudder, so the stun reads at once.
    this.scene.tweens.add({ targets: this, x: this.x + STUN_SHAKE_PX, duration: 40, yoyo: true, repeat: 3 });
  }

  reset(time: number) {
    this.stopDizzy?.();
    this.stopWobble();
    this.stunnedUntil = 0;
    this.charging = false;
    this.burstUntil = 0;
    this.restUntil = time;
    this.body.reset(this.homeX, this.homeY);
  }

  private isStunned(time: number) {
    return time < this.stunnedUntil;
  }

  private touch() {
    if (levelOver(this.scene) || !this.alive) return;
    if (isLanding(this.scene, this.body)) this.stomped();
    else if (!this.isStunned(this.scene.time.now)) this.scene.mads.takeHit();
  }

  // Squashed flat, then gone.
  private stomped() {
    this.defeat();
    this.scene.mads.setVelocityY(-ENEMIES.stompBounce);
    playSound(this.scene, 'sfx-stomp');
    this.scene.tweens.add({
      targets: this,
      scaleY: artScale(SQUASHED_SCALE),
      y: this.y + (this.displayHeight * (1 - SQUASHED_SCALE)) / 2,
      duration: SQUASHED_MS,
    });
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      delay: SQUASHED_MS + SQUASHED_HOLD_MS,
      duration: 200,
      onComplete: () => this.destroy(),
    });
  }

  private defeat() {
    this.alive = false;
    this.stopDizzy?.();
    this.stopWobble();
    this.anims.pause();
    this.disableBody();
  }

  private patrol(speed: number) {
    if (this.body.blocked.down && (this.atWall() || !this.groundAhead(2))) this.direction *= -1;
    this.setVelocityX(this.direction * speed);
  }

  // Rattles in place for a moment when it sees Mads, then rolls at him.
  private vogn(time: number) {
    const { noticeX, kinds } = ENEMIES;
    const { tellMs, chargeSpeed, loseInterestX } = ENEMIES.vogn;
    const gap = this.scene.mads.x - this.x;
    if (!this.charging && this.noticesMads(noticeX)) {
      this.charging = true;
      this.chargeAt = time + tellMs;
      if (Math.abs(gap) > 6) this.direction = Math.sign(gap);
      this.startWobble();
    } else if (this.charging && Math.abs(gap) > loseInterestX) {
      this.charging = false;
    }
    if (!this.charging) {
      this.stopWobble();
      this.patrol(kinds.vogn.speed);
    } else if (time < this.chargeAt) {
      this.setVelocityX(0);
    } else {
      this.stopWobble();
      if (Math.abs(gap) > 6) this.direction = Math.sign(gap);
      this.dash(chargeSpeed);
    }
  }

  private svane(time: number) {
    const { burstSpeed, burstMs, restMs } = ENEMIES.svane;
    const notices = this.noticesMads(ENEMIES.noticeX);
    if (notices && time >= this.restUntil) {
      this.burstUntil = time + burstMs;
      this.restUntil = this.burstUntil + restMs;
      this.direction = Math.sign(this.scene.mads.x - this.x) || this.direction;
    }
    if (time < this.burstUntil) this.dash(burstSpeed);
    else if (notices) this.setVelocityX(0);
    else this.patrol(ENEMIES.kinds.svane.speed);
  }

  private startWobble() {
    const { wobbleDegrees, wobbleMs } = ENEMIES.vogn;
    this.stopWobble();
    this.wobble = this.scene.tweens.add({
      targets: this,
      angle: { from: -wobbleDegrees, to: wobbleDegrees },
      duration: wobbleMs,
      yoyo: true,
      repeat: -1,
    });
  }

  private stopWobble() {
    if (!this.wobble) return;
    this.wobble.stop();
    this.wobble = undefined;
    this.setAngle(0);
  }

  // Runs at Mads, but never off a ledge.
  private dash(speed: number) {
    const stop = this.body.blocked.down && !this.groundAhead(2);
    this.setVelocityX(stop ? 0 : this.direction * speed);
  }

  private atWall() {
    return this.direction < 0 ? this.body.blocked.left : this.body.blocked.right;
  }

  private groundAhead(distance: number) {
    const x = this.x + this.direction * (this.body.halfWidth + distance);
    return isStandable(this.scene, x, this.body.bottom + 4);
  }

  private noticesMads(rangeX: number, rangeY = ENEMIES.noticeY) {
    const { mads } = this.scene;
    return Math.abs(mads.x - this.x) < rangeX && Math.abs(mads.y - this.y) < rangeY;
  }
}
