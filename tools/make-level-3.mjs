// Writes public/levels/level-3.json, Legepladsen. Sand, thistles, trampolines and a
// climbing frame with nets, under bunting. William and Frederik sit in tyre swings
// that carry Mads over thistles and holes, and wait by the gate at the end, where
// Kaos-Katten is hiding.
import { Level } from './level-lib.mjs';

const G = 16; // the sand
const HEIGHT = 22;
const WIDTH = 394;
const SWING_MS = 3600;
const l = new Level({ width: WIDTH, height: HEIGHT, tileset: 'legeplads' });

l.ground(0, WIDTH - 1, G);
// A hole in the playground, too deep to climb out of.
const hole = (from, to) => l.carve(from, to, G, HEIGHT - 1);

// --- In through the gate, under the bunting.
l.spawn(3, G);
l.bunting(9, G);
l.balloons(15, G);
l.kiksLine(5, 21, G, 2);

// --- Thistles in the sand, one, then two.
l.hazard(25, 25, G);
l.kiksArc(23, 27, G, 2);
l.hazard(31, 32, G);
l.kiksArc(29, 34, G, 2);
l.enemy('and', 42, G);
l.kiksLine(36, 46, G, 2);

// --- A trampoline in front of the playhouse wall: the only way over it.
l.bounce(50, G);
for (let row = G - 2; row >= G - 7; row--) l.kiks(50, row);
l.block(53, 56, G - 6, G - 1);
l.kiksLine(53, 56, G - 6);
l.decor('dannebrog', 55, G - 6);

// --- Frederik's tyre swing carries Mads over a thistle bed.
l.hazard(60, 70, G);
l.swing('frederik', 59, G - 2, 3, 8, SWING_MS);
l.kiksLine(61, 69, G - 2, 2);
l.kiksLine(72, 74, G);

l.checkpoint(76, G);
l.bunting(82, G);
l.kiksLine(78, 92, G, 2);

// --- The climbing frame: up the nets to the top of the tower, then down the slide.
l.oneWay(95, 98, G - 3);
l.oneWay(95, 98, G - 6);
l.kiksLine(95, 98, G - 3);
l.powerup('lagkage', 96, G - 6);
l.kiks(98, G - 6);
l.block(99, 103, G - 7, G - 1);
l.kiksLine(99, 103, G - 7);
l.decor('dannebrog', 101, G - 7);
l.oneWay(104, 105, G - 5);
l.oneWay(106, 107, G - 3);
l.kiksLine(104, 107, G - 5);
// Present 1: up on the monkey bars above the tower, out of view from the sand.
l.oneWay(102, 108, G - 10);
l.kiksLine(103, 106, G - 10);
l.gave(108, G - 10);
l.kiksLine(108, 116, G, 2);
l.maage(121, G, 4);
l.kiksLine(118, 126, G, 2);

// --- The sand hill with a play tube through it. Present 3 is in a dip in the
// middle of the tube, hidden under the top of the hill.
l.block(130, 142, G - 3, G - 1);
l.block(133, 139, G - 4, G - 4);
l.carve(130, 142, G - 2, G - 1);
l.carve(135, 137, G, G + 1);
l.gave(136, G + 2);
l.kiks(135, G + 2);
l.kiks(137, G + 2);
l.kiksLine(130, 132, G - 3);
l.kiksLine(133, 139, G - 4, 2);
l.kiksLine(140, 142, G - 3);
l.balloons(136, G - 4);
l.kiksLine(144, 152, G, 2);

l.checkpoint(156, G);

// --- The second trampoline, right on the path. Present 2 is on the high ledge to
// the left of it, for anyone who steers back.
l.bounce(165, G);
l.oneWay(160, 163, G - 6);
l.kiks(162, G - 6);
l.gave(160, G - 6);
for (let row = G - 3; row >= G - 6; row--) l.kiks(165, row);
l.enemy('and', 177, G);
l.kiksLine(168, 186, G, 2);
l.bunting(176, G);

// --- William's tyre swing over a hole.
hole(190, 200);
l.swing('william', 189, G - 1, 3, 9, SWING_MS + 400);
l.kiksLine(191, 199, G - 1, 2);
l.kiksLine(202, 208, G, 2);

// --- Log steps over a thistle bed, and beans for the ducks and seagulls.
l.hazard(212, 224, G);
l.oneWay(213, 215, G - 2);
l.oneWay(218, 220, G - 3);
l.oneWay(223, 225, G - 2);
l.kiksLine(213, 215, G - 2);
l.kiksLine(218, 220, G - 3);
l.kiksLine(223, 225, G - 2);
l.powerup('boenner', 230, G);
l.maage(240, G, 4);
l.kiksLine(232, 252, G, 2);
l.hazard(256, 256, G);
l.kiksArc(254, 258, G, 2);

l.checkpoint(262, G);
l.bunting(268, G);
l.kiksLine(264, 276, G, 2);

// --- Both boys swinging side by side over a wide hole, in turn: when Frederik's
// swing reaches the middle, William's is there to meet it.
hole(279, 298);
l.swing('frederik', 280, G - 1, 3, 5, SWING_MS);
l.swing('william', 295, G - 1, 3, -5, SWING_MS);
l.kiksLine(281, 287, G - 1, 2);
l.kiksLine(290, 296, G - 1, 2);
l.kiksLine(300, 306, G, 2);

// --- The last stretch: a duck, a few logs, then the gate where the boys wait.
l.enemy('and', 312, G);
l.kiksLine(308, 318, G, 2);
l.oneWay(322, 325, G - 3);
l.oneWay(328, 331, G - 5);
l.oneWay(334, 337, G - 3);
l.kiksLine(322, 325, G - 3);
l.kiksLine(328, 331, G - 5);
l.kiksLine(334, 337, G - 3);
l.hazard(340, 341, G);
l.kiksArc(338, 343, G, 2);
l.kiksLine(345, 372, G, 2);
l.bunting(356, G);
l.balloons(366, G);
l.helper('william', 'cheer', 376, G);
l.helper('frederik', 'cheer', 379, G);
l.bunting(384, G);
l.balloons(389, G);
l.goal(386, G);

l.save('level-3');
