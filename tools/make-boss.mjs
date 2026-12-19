// Writes public/levels/boss.json, Kaos-Katten: the arena at the back of the
// playground, with the climbing frame she jumps around, and William and Frederik
// cheering Mads on from each side. The boss calls scene.finishLevel(), but the game
// needs a goal, so one is put below the map, out of view and out of reach.
import { Level } from './level-lib.mjs';

const G = 18;
const HEIGHT = 22;
const WIDTH = 44;
const WALL = 2; // hedges at each end
const l = new Level({ width: WIDTH, height: HEIGHT, tileset: 'legeplads' });

l.ground(0, WIDTH - 1, G);
l.block(0, WALL - 1, 0, G);
l.block(WIDTH - WALL, WIDTH - 1, 0, G);

// The climbing frame: low decks at each side and a high one in the middle. They
// do not take away room on the floor.
l.oneWay(9, 14, G - 3);
l.oneWay(17, 25, G - 5);
l.oneWay(28, 33, G - 3);
l.kiksLine(9, 14, G - 3);
l.kiksLine(17, 25, G - 5, 2);
l.kiksLine(28, 33, G - 3);

l.spawn(6, G);
// Leaves 7 tiles of floor to the right, up to the hedge, and far more to the left.
l.boss(34, G);
l.powerup('boenner', 15, G); // the spare, in case the first one is lost to a hit

// The boys and the party at the sides, and bunting hanging under the decks.
l.helper('william', 'cheer', 3, G);
l.helper('frederik', 'cheer', WIDTH - 4, G);
l.decor('dannebrog', 4, G);
l.decor('dannebrog', WIDTH - 5, G);
l.decor('flag-guirlande', 11, G - 1.25);
l.decor('flag-guirlande', 21.5, G - 3.25);
l.decor('flag-guirlande', 30.5, G - 1.25);
l.balloons(8, G);
l.balloons(WIDTH - 7, G);

l.goal(22, HEIGHT + 3);

l.save('boss');
