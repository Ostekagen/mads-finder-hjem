// Enemies, Kaos-Katten's chases and the boss fight: registers "enemy", "chase-start", "chase-end", "boss".
import Phaser from 'phaser';
import { objectProperty, registerLevelObject } from '../../levelObjects';
import { CatBoss } from './CatBoss';
import { addChaseEnd, addChaseStart } from './CatChase';
import type { EnemyKind } from './Enemy';
import { addEnemy } from './foes';

type TiledObject = Phaser.Types.Tilemaps.TiledObject;

// Objects give their bottom-centre as x and y.
function rectangleOf(object: TiledObject) {
  const { x = 0, y = 0, width = 0, height = 0 } = object;
  return new Phaser.Geom.Rectangle(x - width / 2, y - height, width, height);
}

registerLevelObject('enemy', (scene, object) => {
  addEnemy(scene, objectProperty<EnemyKind>(object, 'kind'), object.x ?? 0, object.y ?? 0);
});
registerLevelObject('chase-start', (scene, object) => {
  addChaseStart(scene, rectangleOf(object), objectProperty<number>(object, 'speed'));
});
registerLevelObject('chase-end', (scene, object) => addChaseEnd(scene, rectangleOf(object)));
registerLevelObject('boss', (scene, object) => {
  new CatBoss(scene, object.x ?? 0, object.y ?? 0);
});
