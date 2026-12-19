import Phaser from 'phaser';
import { setBodyBox, showArt } from '../art';
import { playSound } from '../audio';
import { MADS, POWERUPS, PowerUpKind } from '../config';

const RUN_ANIMATION_MIN_SPEED = 10;
const CRUMBS = 6;

export interface MadsInput {
  left: boolean;
  right: boolean;
  jump: boolean;
}

export class Mads extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly maxHearts = MADS.maxHearts;
  hearts = this.maxHearts;
  powerUp: PowerUpKind | null = null;

  private invulnerableUntil = 0;
  private lastGroundedAt = -Infinity;
  private jumpPressedAt = -Infinity;
  private wasJumpHeld = false;
  private isJumping = false;
  private flapUsed = false;
  private posedUntil = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'mads');
    showArt(this);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    setBodyBox(this.body, 20, 26, 4, 2);
    this.body.setCollideWorldBounds(true);
    this.body.setMaxVelocity(MADS.runSpeed, MADS.maxFallSpeed);
  }

  move(input: MadsInput, time: number) {
    if (this.body.velocity.y >= 0) this.body.setMaxVelocityY(MADS.maxFallSpeed);
    const onGround = this.body.blocked.down;
    this.updateRun(input, onGround);
    this.updateJump(input, onGround, time);
    this.updateGlide(input, onGround);
    this.updateAnimation(onGround);
  }

  // Shows the bark frame for a moment. The power-up code calls this when Mads barks.
  showBark() {
    this.posedUntil = this.scene.time.now + MADS.barkPoseMs;
    this.play('mads-bark', true);
  }

  // Mads holds one power-up, so this replaces any other. Null removes it.
  setPowerUp(kind: PowerUpKind | null) {
    this.powerUp = kind;
    if (kind) this.setTint(POWERUPS.colors[kind]);
    else this.clearTint();
  }

  // For things that throw Mads up, such as trampolines. A throw is not a jump, so
  // letting go of jump doesn't cut it short, and it may rise faster than Mads falls.
  launch(speed: number) {
    this.body.setMaxVelocityY(Math.max(MADS.maxFallSpeed, speed));
    this.body.setVelocityY(-speed);
    this.isJumping = false;
  }

  // Lets Mads jump again before it stops rising, such as from a rising platform.
  endJump() {
    this.isJumping = false;
  }

  // Everything that hurts Mads goes through here.
  takeHit() {
    const now = this.scene.time.now;
    if (now < this.invulnerableUntil) return;
    this.invulnerableUntil = now + MADS.invulnerableMs;
    if (this.powerUp && POWERUPS.absorbsHit.includes(this.powerUp)) {
      this.setPowerUp(null);
    } else {
      this.hearts -= 1;
    }
    this.blink();
    playSound(this.scene, 'sfx-hit');
    this.emit('hit');
    if (this.hearts <= 0) this.emit('defeated');
  }

  respawn(x: number, y: number) {
    this.setPosition(x, y);
    this.body.reset(x, y);
    this.body.setMaxVelocityY(MADS.maxFallSpeed);
    this.hearts = this.maxHearts;
    this.invulnerableUntil = 0;
    this.isJumping = false;
    this.lastGroundedAt = -Infinity;
    this.jumpPressedAt = -Infinity;
    this.flapUsed = false;
    this.posedUntil = 0;
    this.setPowerUp(null);
    this.scene.tweens.killTweensOf(this);
    this.setAlpha(1);
  }

  private blink() {
    const repeat = Math.round(MADS.invulnerableMs / 200) - 1;
    this.scene.tweens.add({ targets: this, alpha: 0.3, duration: 100, yoyo: true, repeat });
  }

  private updateRun(input: MadsInput, onGround: boolean) {
    const direction = Number(input.right) - Number(input.left);
    if (direction !== 0) {
      const acceleration = onGround ? MADS.groundAcceleration : MADS.airAcceleration;
      this.body.setAccelerationX(direction * acceleration);
      this.body.setDragX(0);
      this.setFlipX(direction < 0);
    } else {
      this.body.setAccelerationX(0);
      this.body.setDragX(onGround ? MADS.groundDrag : 0);
    }
  }

  private updateJump(input: MadsInput, onGround: boolean, time: number) {
    if (onGround) {
      this.lastGroundedAt = time;
      this.flapUsed = false;
      if (this.body.velocity.y >= 0) this.isJumping = false;
    }
    if (input.jump && !this.wasJumpHeld) this.jumpPressedAt = time;

    const canJump = !this.isJumping && time - this.lastGroundedAt <= MADS.coyoteTimeMs;
    if (canJump && time - this.jumpPressedAt <= MADS.jumpBufferMs) {
      this.body.setVelocityY(-MADS.jumpSpeed);
      this.isJumping = true;
      this.jumpPressedAt = -Infinity;
      playSound(this.scene, 'sfx-jump');
    } else if (this.jumpPressedAt === time && !onGround && this.powerUp === 'lagkage' && !this.flapUsed) {
      this.body.setVelocityY(-POWERUPS.flapSpeed);
      this.isJumping = true;
      this.flapUsed = true;
      this.jumpPressedAt = -Infinity;
      playSound(this.scene, 'sfx-jump');
      this.puffCrumbs();
    }

    const jumpReleased = this.wasJumpHeld && !input.jump;
    if (jumpReleased && this.isJumping && this.body.velocity.y < 0) {
      this.body.setVelocityY(this.body.velocity.y * MADS.jumpCutFactor);
    }
    this.wasJumpHeld = input.jump;
  }

  private updateGlide(input: MadsInput, onGround: boolean) {
    const gliding = this.powerUp === 'lagkage' && input.jump && !onGround;
    if (gliding && this.body.velocity.y > POWERUPS.glideFallSpeed) {
      this.body.setVelocityY(POWERUPS.glideFallSpeed);
    }
  }

  // A puff of cake crumbs under Mads' feet on the double jump.
  private puffCrumbs() {
    for (let i = 0; i < CRUMBS; i++) {
      const crumb = this.scene.add.circle(this.x, this.body.bottom, 2, i % 2 ? 0xffffff : POWERUPS.colors.lagkage);
      this.scene.tweens.add({
        targets: crumb,
        x: this.x + Phaser.Math.Between(-14, 14),
        y: this.body.bottom + Phaser.Math.Between(4, 14),
        alpha: 0,
        duration: 350,
        onComplete: () => crumb.destroy(),
      });
    }
  }

  private updateAnimation(onGround: boolean) {
    if (this.scene.time.now < this.posedUntil) return;
    if (!onGround) this.play(this.body.velocity.y < 0 ? 'mads-jump' : 'mads-fall', true);
    else if (Math.abs(this.body.velocity.x) > RUN_ANIMATION_MIN_SPEED) this.play('mads-run', true);
    else this.play('mads-idle', true);
  }
}
