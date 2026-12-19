import Phaser from 'phaser';
import { ensureTexture, setBodyBox, showArt } from '../../art';
import { ENEMIES } from '../../config';
import type { GameScene } from '../../scenes/GameScene';
import { onBarkHit } from './powerupAdapter';
import { isSolidTile, levelOver, listen, perRun, playIfExists, playSound, showDizzy, surfaceBelow } from './shared';
import { clearYarn, throwYarn } from './yarn';

type Rectangle = Phaser.Geom.Rectangle;

// Kaos-Katten's frames: 0-3 run, 4 hiss, 5 dizzy.
export const CAT_FRAME = { hiss: 4, dizzy: 5 };
export const CAT_COLOR = 0xe8742a;

// The frame if the sheet has it. A placeholder has only its base frame.
export function catFrame(sprite: Phaser.GameObjects.Sprite, index: number) {
  return sprite.texture.has(String(index)) ? index : '__BASE';
}

const BODY = { width: 28, height: 22, offsetX: 6, offsetY: 10 };
const FEET_BELOW_CENTRE = 16;
const HISS_POSE_MS = 350;
const FLINCH_HOP_SPEED = 160;
const SKID_PX = 110;
const SKID_MS = 450;
const SIT_DIZZY_MS = 1000;
const RUN_AWAY_PX = 460;
const RUN_AWAY_MS = 1300;

interface Chase {
  start: Rectangle;
  speed: number;
  finished: boolean;
}

// Kaos-Katten chasing Mads between a chase-start and the nearest chase-end. She runs,
// jumps after him, hisses and throws yarn. Catching him sends him to the checkpoint.
class CatChase {
  private readonly cat: Phaser.Physics.Arcade.Sprite;
  private readonly body: Phaser.Physics.Arcade.Body;
  private readonly chases: Chase[] = [];
  private readonly ends: Rectangle[] = [];
  private active: Chase | null = null;
  private resuming: Chase | null = null;
  private resumeAt = 0;
  private direction = 1;
  private entering = false;
  private stunnedUntil = 0;
  private flinchUntil = 0;
  private posedUntil = 0;
  private stopDizzy?: () => void;
  private phasingUntil = 0;
  private nextJumpAt = 0;
  private nextThrowAt = 0;
  private stuckCheckAt = 0;
  private stuckCheckX = 0;

  constructor(private readonly scene: GameScene) {
    const { width, height } = ENEMIES.chase;
    this.cat = showArt(scene.physics.add.sprite(0, 0, ensureTexture(scene, 'kaos-kat', CAT_COLOR, width, height)));
    this.cat.setDepth(2);
    this.body = this.cat.body as Phaser.Physics.Arcade.Body;
    setBodyBox(this.body, BODY.width, BODY.height, BODY.offsetX, BODY.offsetY);
    this.cat.disableBody(true, true);

    scene.physics.add.collider(this.cat, scene.ground, undefined, () => scene.time.now >= this.phasingUntil);
    scene.physics.add.overlap(scene.mads, this.cat, () => this.caught());

    // The scene clock, not the update argument: stuns and timers elsewhere use scene.time.now.
    listen(scene, Phaser.Scenes.Events.UPDATE, () => this.update(scene.time.now));
    listen(scene, 'mads:fart', () => this.stun());
    listen(scene, 'mads:respawned', () => this.onRespawned());
  }

  addStart(start: Rectangle, speed = ENEMIES.chase.speed) {
    this.chases.push({ start, speed, finished: false });
  }

  addEnd(end: Rectangle) {
    this.ends.push(end);
  }

  private update(time: number) {
    if (levelOver(this.scene)) return;
    if (this.active) {
      if (this.madsIn(this.ends)) this.giveUp(this.active);
      else this.run(time, this.active);
      return;
    }
    const entered = this.chases.find((chase) => !chase.finished && this.madsIn([chase.start]));
    const resumed = this.resuming && time >= this.resumeAt ? this.resuming : null;
    if (entered ?? resumed) this.begin(time, (entered ?? resumed) as Chase);
  }

  private madsIn(rectangles: Rectangle[]) {
    const { x, y } = this.scene.mads;
    return rectangles.some((rectangle) => rectangle.contains(x, y));
  }

  private begin(time: number, chase: Chase) {
    const { firstThrowMs, stuckCheckMs } = ENEMIES.chase;
    this.hide();
    this.direction = this.directionOf(chase);
    this.active = chase;
    this.entering = true;
    this.nextThrowAt = time + firstThrowMs;
    this.stuckCheckAt = time + stuckCheckMs;
    this.cat.enableBody(true, this.leashX(), this.scene.mads.y, true, true);
    this.stuckCheckX = this.cat.x;
    this.leash(time);
    this.hiss(time);
  }

  // A chase runs towards its nearest end.
  private directionOf(chase: Chase) {
    const end = this.nearestEnd(chase);
    return end && end.centerX < chase.start.centerX ? -1 : 1;
  }

  private nearestEnd(chase: Chase) {
    const distance = (end: Rectangle) => Math.abs(end.centerX - chase.start.centerX);
    return [...this.ends].sort((a, b) => distance(a) - distance(b))[0] as Rectangle | undefined;
  }

  private run(time: number, chase: Chase) {
    const { mads } = this.scene;
    const { cat } = this;
    const { entranceGapX, entranceSpeed, pitLeapSpeed, jumpCooldownMs, jumpSpeed } = ENEMIES.chase;
    this.updatePhasing(time);
    onBarkHit(this.scene, cat, () => this.flinch(time));

    if (time < this.stunnedUntil) {
      cat.setVelocityX(0);
      return;
    }
    if (cat.y > this.scene.ground.tilemap.heightInPixels) {
      cat.setVelocityY(-pitLeapSpeed);
      this.nextJumpAt = time + jumpCooldownMs;
    }
    if (this.isBehindLeash()) this.leash(time);
    if (time < this.flinchUntil) {
      cat.setVelocityX(0);
      return;
    }

    const gap = mads.x - cat.x;
    if (Math.abs(gap) < entranceGapX) this.entering = false;
    const speed = this.entering ? entranceSpeed : chase.speed;
    const heading = Math.sign(gap) || this.direction;
    cat.setVelocityX(heading * speed);
    cat.setFlipX(heading < 0);
    if (time >= this.posedUntil) playIfExists(cat, 'kaos-kat-run');

    if (this.body.blocked.down && time >= this.nextJumpAt && this.shouldJump(heading, gap)) {
      cat.setVelocityY(-jumpSpeed);
      this.nextJumpAt = time + jumpCooldownMs;
    }
    this.checkStuck(time, gap);
    this.throwAtMads(time, gap);
  }

  private shouldJump(heading: number, gap: number) {
    const { scene, body } = this;
    const aheadX = this.cat.x + heading * (body.halfWidth + 16);
    const wall = heading < 0 ? body.blocked.left : body.blocked.right;
    const obstacle = isSolidTile(scene, aheadX, body.bottom - 8);
    const ledge = surfaceBelow(scene, aheadX, body.bottom + 1) === null;
    const madsAbove = scene.mads.y < body.top && Math.abs(gap) < 120;
    return wall || obstacle || ledge || madsAbove;
  }

  // If jumping does not get her past something, she slips up through it.
  private checkStuck(time: number, gap: number) {
    const { stuckCheckMs, stuckMinMovePx, phaseMs } = ENEMIES.chase;
    if (time < this.stuckCheckAt) return;
    const stuck = Math.abs(this.cat.x - this.stuckCheckX) < stuckMinMovePx && Math.abs(gap) > 48;
    if (stuck) this.phasingUntil = time + phaseMs;
    this.stuckCheckAt = time + stuckCheckMs;
    this.stuckCheckX = this.cat.x;
  }

  private updatePhasing(time: number) {
    const inside = this.isInsideGround();
    if (inside) this.phasingUntil = time + 100;
    const phasing = time < this.phasingUntil;
    this.body.setAllowGravity(!phasing);
    if (phasing) this.cat.setVelocityY(inside ? -ENEMIES.chase.phaseRiseSpeed : 0);
  }

  private isInsideGround() {
    const { left, right, top, bottom } = this.body;
    const inset = 3;
    const { tileWidth } = this.scene.ground.tilemap;
    for (let x = left + inset; x < right; x += tileWidth) {
      for (let y = top + inset; y < bottom; y += tileWidth) {
        if (isSolidTile(this.scene, x, y)) return true;
      }
    }
    return isSolidTile(this.scene, right - inset, bottom - inset);
  }

  private throwAtMads(time: number, gap: number) {
    const { mads } = this.scene;
    const { cat } = this;
    const { throwRangeX, throwEveryMs, throwFlightMs, throwLead } = ENEMIES.chase;
    if (time < this.nextThrowAt || Math.abs(gap) > throwRangeX) return;
    this.nextThrowAt = time + throwEveryMs;
    const lead = (mads.body.velocity.x * throwFlightMs * throwLead) / 1000;
    throwYarn(this.scene, cat.x, cat.y - 10, mads.x + lead, mads.y, throwFlightMs);
    this.hiss(time);
  }

  private hiss(time: number) {
    this.posedUntil = time + HISS_POSE_MS;
    this.cat.stop().setFrame(this.frameOr(CAT_FRAME.hiss));
    playSound(this.scene, 'sfx-hvaes');
  }

  private frameOr(index: number) {
    return catFrame(this.cat, index);
  }

  // A bark startles her: a little hop back, and a pause before she runs on.
  private flinch(time: number) {
    if (time < this.flinchUntil || time < this.stunnedUntil) return;
    this.flinchUntil = time + ENEMIES.chase.flinchMs;
    this.posedUntil = this.flinchUntil;
    this.cat.stop().setFrame(this.frameOr(CAT_FRAME.hiss));
    if (this.body.blocked.down) this.cat.setVelocityY(-FLINCH_HOP_SPEED);
    playSound(this.scene, 'sfx-hvaes');
  }

  // The nearest she may be kept, just out of sight behind Mads.
  private leashX() {
    const { worldView } = this.scene.cameras.main;
    const { leashGapX, leashScreenMargin } = ENEMIES.chase;
    const { x } = this.scene.mads;
    return this.direction > 0
      ? Math.min(worldView.left - leashScreenMargin, x - leashGapX)
      : Math.max(worldView.right + leashScreenMargin, x + leashGapX);
  }

  private isBehindLeash() {
    return (this.cat.x - this.leashX()) * this.direction < 0;
  }

  private leash(time: number) {
    const x = this.leashX();
    const surface = surfaceBelow(this.scene, x, this.scene.mads.y - 96);
    this.cat.setX(x);
    if (surface === null) {
      this.phasingUntil = time + 100;
      this.cat.setY(this.scene.mads.y);
    } else if (this.body.blocked.down) {
      this.cat.setY(surface - FEET_BELOW_CENTRE);
    }
  }

  private stun() {
    if (!this.active) return;
    const time = this.scene.time.now;
    this.stunnedUntil = time + ENEMIES.stunMs;
    this.posedUntil = this.stunnedUntil;
    this.cat.stop().setFrame(this.frameOr(CAT_FRAME.dizzy));
    this.stopDizzy?.();
    this.stopDizzy = showDizzy(this.scene, this.cat, ENEMIES.stunMs);
  }

  private caught() {
    const { scene } = this;
    if (this.active && scene.time.now >= this.stunnedUntil && !levelOver(scene)) scene.catchMads();
  }

  private onRespawned() {
    const chase = this.active ?? this.resuming;
    if (!chase) return;
    this.hide();
    this.cat.setPosition(chase.start.left, chase.start.bottom - FEET_BELOW_CENTRE);
    clearYarn(this.scene);
    // Past the start already, so a checkpoint inside the chase does not skip it.
    if (this.isMadsInsideChase(chase)) {
      this.resuming = chase;
      this.resumeAt = this.scene.time.now + ENEMIES.chase.resumeChaseMs;
    }
  }

  private isMadsInsideChase(chase: Chase) {
    const { x } = this.scene.mads;
    const direction = this.directionOf(chase);
    const end = this.nearestEnd(chase);
    return (x - chase.start.centerX) * direction > 0 && (!end || (end.centerX - x) * direction > 0);
  }

  private hide() {
    this.scene.tweens.killTweensOf(this.cat);
    this.stopDizzy?.();
    this.active = null;
    this.resuming = null;
    this.stunnedUntil = 0;
    this.flinchUntil = 0;
    this.posedUntil = 0;
    this.phasingUntil = 0;
    this.cat.setAngle(0).setAlpha(1);
    this.cat.disableBody(true, true);
  }

  // Slips on her own yarn, sits dizzy for a moment, then stalks off meowing.
  private giveUp(chase: Chase) {
    const { scene, cat, direction } = this;
    const { worldView } = scene.cameras.main;
    chase.finished = true;
    this.active = null;
    this.stopDizzy?.();
    this.stunnedUntil = 0;

    const edge = direction > 0 ? worldView.left : worldView.right;
    const x = (cat.x - edge) * direction < 0 ? edge : cat.x;
    const surface = surfaceBelow(scene, x, scene.mads.y - 96) ?? cat.y + FEET_BELOW_CENTRE;
    cat.setPosition(x, surface - FEET_BELOW_CENTRE).setFlipX(direction < 0);
    cat.disableBody();
    cat.stop().setFrame(this.frameOr(CAT_FRAME.dizzy));

    scene.tweens.chain({
      targets: cat,
      tweens: [
        {
          x: x + direction * SKID_PX,
          angle: direction * 360,
          duration: SKID_MS,
          ease: 'Quad.easeOut',
          onComplete: () => showDizzy(scene, cat, SIT_DIZZY_MS),
        },
        {
          angle: direction * 360,
          delay: SIT_DIZZY_MS,
          duration: 1,
          onComplete: () => {
            cat.setAngle(0).setFlipX(direction > 0);
            playIfExists(cat, 'kaos-kat-run');
            playSound(scene, 'sfx-mjav');
          },
        },
        {
          x: x + direction * (SKID_PX - RUN_AWAY_PX),
          alpha: 0,
          duration: RUN_AWAY_MS,
          onComplete: () => this.hide(),
        },
      ],
    });
  }
}

const chaseOf = perRun((scene) => new CatChase(scene));

export function addChaseStart(scene: GameScene, start: Rectangle, speed?: number) {
  chaseOf(scene).addStart(start, speed);
}

export function addChaseEnd(scene: GameScene, end: Rectangle) {
  chaseOf(scene).addEnd(end);
}
