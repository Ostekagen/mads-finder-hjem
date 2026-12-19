import Phaser from 'phaser';
import type { GameScene } from '../../scenes/GameScene';
import { getBarks } from '../powerups';

// Calls hit when one of Mads' barks reaches the target, and uses up the bark.
export function onBarkHit(scene: GameScene, target: Phaser.Physics.Arcade.Sprite, hit: () => void) {
  scene.physics.overlap(target, getBarks(scene), (_target, wave) => {
    (wave as Phaser.GameObjects.GameObject).destroy();
    hit();
  });
}
