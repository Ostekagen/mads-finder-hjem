import Phaser from 'phaser';
import { ENEMIES } from '../../config';
import type { GameScene } from '../../scenes/GameScene';
import { Enemy, EnemyKind, Foe } from './Enemy';
import { onBarkHit } from './powerupAdapter';
import { Maage } from './Maage';
import { levelOver, listen, perRun } from './shared';

// The enemies of the current run, ticked and stunned together.
const foesOf = perRun((scene) => {
  const foes: Foe[] = [];
  const living = () => foes.filter((foe) => foe.alive);

  // The scene clock, not the update argument, which counts from the page load instead.
  listen(scene, Phaser.Scenes.Events.UPDATE, () => {
    const time = scene.time.now;
    if (levelOver(scene)) return;
    for (const foe of living()) {
      foe.tick(time);
      onBarkHit(scene, foe.sprite, () => foe.stun(time));
    }
  });
  listen(scene, 'mads:fart', () => {
    const { worldView } = scene.cameras.main;
    for (const foe of living()) {
      if (worldView.contains(foe.sprite.x, foe.sprite.y)) foe.stun(scene.time.now);
    }
  });
  listen(scene, 'mads:respawned', () => living().forEach((foe) => foe.reset(scene.time.now)));

  return foes;
});

export function addEnemy(scene: GameScene, kind: EnemyKind | undefined, x: number, feetY: number) {
  if (!kind || !(kind in ENEMIES.kinds)) throw new Error(`Unknown enemy kind "${kind}"`);
  foesOf(scene).push(createFoe(scene, kind, x, feetY));
}

function createFoe(scene: GameScene, kind: EnemyKind, x: number, feetY: number): Foe {
  if (kind === 'maage') return new Maage(scene, x, feetY);
  return new Enemy(scene, kind, x, feetY);
}
