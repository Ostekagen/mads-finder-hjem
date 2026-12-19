import Phaser from 'phaser';
import { ensureTexture, setBodyCircle, showArt } from '../../art';
import { MADS, ENEMIES } from '../../config';
import type { GameScene } from '../../scenes/GameScene';
import { levelOver, perRun } from './shared';

// Balls of yarn (garnnoegle) thrown by Kaos-Katten.
type Yarn = Phaser.Physics.Arcade.Image;

const LANDED_BOUNCE = 0.35;
const LANDED_ROLL_DRAG = 300;

const yarnOf = perRun((scene) => {
  const balls = scene.physics.add.group();
  scene.physics.add.overlap(scene.mads, balls, (_mads, ball) => {
    const yarn = ball as Yarn;
    if (yarn.getData('landed')) return;
    yarn.destroy();
    if (!levelOver(scene)) scene.mads.takeHit();
  });
  scene.physics.add.collider(balls, scene.ground, (ball) => land(scene, ball as Yarn));
  return balls;
});

// Throws in an arc that reaches the target after the flight time.
export function throwYarn(scene: GameScene, x: number, y: number, targetX: number, targetY: number, flightMs: number) {
  const { color, size, hitboxSize, spinPerSecond, lifeMs } = ENEMIES.garnnoegle;
  const key = ensureTexture(scene, 'garnnoegle', color, size, size);
  const ball: Yarn = showArt(yarnOf(scene).create(x, y, key) as Yarn);
  const seconds = flightMs / 1000;
  setBodyCircle(ball.body as Phaser.Physics.Arcade.Body, hitboxSize / 2, (size - hitboxSize) / 2, (size - hitboxSize) / 2);
  ball.setVelocity((targetX - x) / seconds, (targetY - y) / seconds - (MADS.gravity * seconds) / 2);
  ball.setAngularVelocity(targetX < x ? -spinPerSecond : spinPerSecond);
  scene.time.delayedCall(lifeMs, () => ball.destroy());
}

export function clearYarn(scene: GameScene) {
  yarnOf(scene).clear(true, true);
}

// A ball that hits the ground is harmless: it bounces, rolls to a stop and fades.
function land(scene: GameScene, ball: Yarn) {
  if (ball.getData('landed')) return;
  ball.setData('landed', true);
  ball.setBounce(LANDED_BOUNCE).setDragX(LANDED_ROLL_DRAG).setAlpha(0.8);
  scene.tweens.add({
    targets: ball, alpha: 0, delay: 500, duration: ENEMIES.garnnoegle.fadeMs, onComplete: () => ball.destroy(),
  });
}
