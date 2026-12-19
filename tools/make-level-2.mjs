// Writes public/levels/level-2.json, Søen. Paths through the grass by the lake,
// water to jump over, angry swans, ducks and seagulls, and a wooden bridge where
// William stands throwing biscuits. Kaos-Katten has one more go along the shore.
// Falling in the water sends Mads back to the last checkpoint.
import { Level } from './level-lib.mjs';

const G = 16; // the path
const HEIGHT = 22;
const WIDTH = 392;
const l = new Level({ width: WIDTH, height: HEIGHT, tileset: 'soe' });

// Land from column `from` to `to`, its surface at `row`. Columns left out are water.
const land = (from, to, row = G) => l.ground(from, to, row);
// Biscuits hopping over the water between two banks.
const splash = (from, to, row = G, lift = 2) => l.kiksArc(from - 1, to + 1, row, lift);

// --- The path down to the lake.
land(0, 25);
l.spawn(3, G);
l.decor('dannebrog', 1, G);
l.balloons(9, G);
l.kiksLine(6, 24, G, 2);

// --- The first water: a narrow channel, then a wider one, with a duck between.
splash(26, 27);
land(28, 37);
l.enemy('and', 34, G);
l.kiksLine(29, 36, G, 3);
splash(38, 40);
land(41, 52, G - 1);
l.kiksLine(42, 51, G - 1, 2);
l.decor('dannebrog', 47, G - 1);

// Stepping stones through the reeds.
splash(53, 55, G - 1);
land(56, 57);
l.kiksLine(56, 57, G);
splash(58, 59);
land(60, 61, G - 1);
l.kiksLine(60, 61, G - 1);
splash(62, 63, G - 1);

// --- A swan guards the lawn.
land(64, 118);
l.enemy('svane', 73, G);
l.kiksLine(65, 79, G, 2);
l.checkpoint(82, G);
l.decor('dannebrog', 80, G);

// The old willow: its trunk is in the way, climbed by the branch in front of it.
// Present 1 sits in the top of the tree, out of view, with a biscuit as a hint.
l.block(90, 91, G - 6, G - 1);
l.oneWay(86, 88, G - 3);
l.kiksLine(86, 88, G - 3);
l.kiksLine(90, 91, G - 6);
l.oneWay(92, 95, G - 9);
l.kiks(94, G - 9);
l.oneWay(87, 90, G - 12);
l.gave(87, G - 12);
l.kiksArc(92, 96, G, 2);

l.maage(101, G, 4);
l.kiksLine(98, 106, G, 2);
l.powerup('boenner', 109, G);
l.balloons(114, G);
l.kiksLine(111, 117, G, 2);

// --- The wooden bridge, with William halfway across throwing biscuits. One plank
// is missing: below it, on the bridge pier, waits present 2. Jump back up through
// the planks.
const BRIDGE = [119, 145];
const HOLE = 136;
l.oneWay(BRIDGE[0], HOLE - 1, G);
l.oneWay(HOLE + 1, BRIDGE[1], G);
l.block(HOLE - 1, HOLE + 1, G + 3, HEIGHT - 1);
l.kiks(HOLE + 1, G + 3);
l.gave(HOLE - 1, G + 3);
l.helper('william', 'throw', 129, G);
l.kiksLine(BRIDGE[0] + 1, 126, G, 2);
l.kiksLine(HOLE + 2, BRIDGE[1] - 1, G, 2);
l.decor('flag-guirlande', 123, G - 1.4);
l.decor('flag-guirlande', 141, G - 1.4);
l.decor('dannebrog', BRIDGE[0], G);
l.decor('dannebrog', BRIDGE[1], G);
l.balloons(132, G);

// --- The far shore: the second swan, and the reed beds with thistles.
land(146, 190);
l.checkpoint(149, G);
l.enemy('svane', 160, G);
l.kiksLine(152, 168, G, 2);
l.hazard(172, 172, G);
l.kiksArc(170, 174, G, 2);
l.hazard(178, 179, G);
l.kiksArc(176, 181, G, 2);
// A mud bank, up two steps, with lagkage on the top.
land(184, 190, G - 2);
land(187, 190, G - 4);
l.kiksLine(184, 186, G - 2);
l.powerup('lagkage', 189, G - 4);
l.maage(195, G, 4);
land(191, 226);
l.kiksLine(192, 206, G, 2);
l.hazard(210, 211, G);
l.kiksArc(208, 213, G, 2);
l.enemy('and', 220, G);
l.kiksLine(215, 225, G, 2);

// --- Over the inlet on two reed islands.
splash(227, 229);
land(230, 233);
l.kiksLine(230, 233, G);
splash(234, 236);
land(237, 240, G - 1);
l.kiksLine(237, 240, G - 1);
splash(241, 243, G - 1);

// --- A grassy hill. Present 3 is in a fox hole dug into its far side, behind
// Mads as he runs down.
land(244, 283);
l.block(252, 268, G - 3, G - 1);
l.block(255, 265, G - 5, G - 4);
l.kiksLine(252, 254, G - 3);
l.kiksLine(255, 265, G - 5, 2);
l.kiksLine(266, 268, G - 3);
l.carve(260, 268, G - 2, G - 1);
l.kiksLine(263, 266, G);
l.gave(260, G);
l.decor('dannebrog', 258, G - 5);
l.kiksLine(270, 280, G, 2);

// --- The chase along the shore: Kaos-Katten pops out of the reeds. Thistles stop
// Mads, not her.
l.checkpoint(282, G);
land(284, 340);
l.chaseStart(290, G);
for (const [thistle, length] of [[300, 1], [308, 2], [316, 1], [324, 2]]) {
  l.hazard(thistle, thistle + length - 1, G);
  l.kiksArc(thistle - 2, thistle + length + 1, G, 2);
}
l.kiksLine(292, 297, G);
l.chaseEnd(328, G);
l.balloons(334, G);

// --- The last stretch, towards the playground.
splash(341, 343);
land(344, WIDTH - 1);
l.enemy('and', 352, G);
l.kiksLine(345, 358, G, 2);
l.kiksLine(362, 380, G, 2);
for (const flag of [374, 378, 386]) l.decor('dannebrog', flag, G);
l.balloons(383, G);
l.goal(382, G);

l.save('level-2');
