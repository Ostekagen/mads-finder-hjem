// Writes public/levels/level-1.json, Rema 1000. Mads runs from the back of the shop
// between shelf rows, over fruit crates and past trolleys and a worker with a broom.
// At the tills Kaos-Katten shows up and chases him out through the doors and across
// the car park. Each stretch teaches one thing before the next one uses it.
import { Level } from './level-lib.mjs';

const G = 16; // the shop floor
const WIDTH = 400;
const ROOF = 2; // rows 0-2 are the ceiling
const DOOR = 334; // the shop's front wall, with the doors at floor level
const l = new Level({ width: WIDTH, height: 22, tileset: 'rema' });

l.ground(0, WIDTH - 1, G);
l.block(0, DOOR + 1, 0, ROOF);
// The front wall comes down to the top of the doors, four tiles above the floor.
l.block(DOOR, DOOR + 1, ROOF + 1, G - 5);

// A string of flags hung across the aisle, low enough to be seen from the floor.
const banner = (x) => l.decor('flag-guirlande', x, G - 5);

// A shelf unit: one-way shelves every three rows from the floor up, `levels` high.
function shelves(from, to, levels) {
  for (let level = 1; level <= levels; level++) l.oneWay(from, to, G - level * 3);
}

// --- The back of the shop: a party is on, and nothing to do but run.
l.spawn(3, G);
l.decor('dannebrog', 1, G);
l.balloons(8, G);
banner(7);
banner(17);
l.kiksLine(6, 22, G, 2);

// --- Fruit crates: little hops, then a stack.
l.box(26, G, 2, 1);
l.kiksLine(26, 27, G - 1);
l.box(30, G, 2, 2);
l.kiksLine(30, 31, G - 2);
l.box(34, G, 2, 3);
l.kiksLine(34, 35, G - 3);
l.kiksArc(36, 40, G, 2);
l.box(43, G, 1, 1);
l.kiks(43, G - 1);
// A spill: the first hazard, one tile wide.
l.hazard(47, 47, G);
l.kiksArc(45, 49, G, 2);

// --- The first aisle. A shelf unit to climb, a worker sweeping, and a freezer
// wall that can only be crossed from the shelf next to it.
shelves(52, 57, 2);
l.kiksLine(52, 57, G - 3);
l.kiksLine(53, 56, G - 6, 3);
// Present 1: the shelves go on up past the top of the screen, to the top shelf.
l.oneWay(53, 56, G - 9);
l.oneWay(52, 54, G - 11);
l.kiks(55, G - 9);
l.gave(52, G - 11);
l.enemy('ansat', 63, G);
l.kiksLine(59, 67, G, 2);
l.oneWay(66, 69, G - 3);
l.kiksLine(66, 69, G - 3);
l.block(70, 76, G - 5, G - 1);
l.kiksLine(70, 76, G - 5);
banner(80);
l.kiksArc(77, 81, G, 2);

l.checkpoint(84, G);
l.decor('dannebrog', 86, G);

// --- The trolley aisle: a runaway trolley, with shelves to hop up on.
l.oneWay(92, 96, G - 3);
l.kiksLine(92, 96, G - 3);
l.oneWay(99, 103, G - 3);
l.kiksLine(99, 103, G - 3);
l.enemy('vogn', 106, G);
l.kiksLine(88, 110, G, 3);
banner(98);
// Two more spills, a little wider each time.
l.hazard(114, 114, G);
l.kiksArc(112, 116, G, 2);
l.hazard(120, 121, G);
l.kiksArc(118, 123, G, 2);
// Lagkage on the bakery shelf.
l.oneWay(125, 128, G - 3);
l.powerup('lagkage', 126, G - 3);
l.kiks(125, G - 3);
l.kiks(128, G - 3);
l.balloons(130, G);

// --- The fruit and veg: a crate pyramid.
l.box(134, G, 5, 1);
l.box(135, G - 1, 3, 1);
l.box(136, G - 2, 1, 1);
for (const column of [134, 138]) l.kiks(column, G - 1);
for (const column of [135, 137]) l.kiks(column, G - 2);
l.kiks(136, G - 3);
l.kiksLine(141, 147, G, 2);

// Present 2: an open freezer chest looks like a dead end, but a tunnel runs on
// under the floor behind it.
l.carve(150, 152, G, G + 2);
l.carve(153, 163, G + 1, G + 2);
l.kiksLine(150, 152, G + 3);
l.kiksLine(154, 161, G + 3, 2);
l.gave(163, G + 3);
l.kiksLine(154, 165, G, 2);
l.enemy('ansat', 172, G);
l.kiksLine(167, 178, G, 2);

l.checkpoint(182, G);
l.decor('dannebrog', 180, G);
banner(184);

// --- The drinks aisle: a pallet stack in the way, climbed by the shelf before it.
shelves(190, 195, 1);
l.kiksLine(190, 195, G - 3);
l.block(197, 201, G - 4, G - 1);
l.kiksLine(197, 201, G - 4);
l.kiksArc(202, 206, G, 2);
l.powerup('boenner', 209, G);
l.kiksLine(211, 214, G);
// The second trolley, with a long shelf over the aisle.
l.oneWay(214, 222, G - 3);
l.kiksLine(214, 222, G - 3, 2);
l.enemy('vogn', 224, G);
l.kiksLine(226, 232, G, 2);
banner(222);

// Spills in the bakery corner, and present 3 above them: the shelves climb out of
// view and double back over the spills to the top of the bread rack.
l.hazard(236, 237, G);
l.kiksArc(234, 239, G, 2);
l.hazard(243, 243, G);
l.kiksArc(241, 245, G, 2);
l.oneWay(247, 250, G - 3);
l.kiks(248, G - 3);
l.oneWay(252, 255, G - 6);
l.kiks(253, G - 6);
l.oneWay(243, 250, G - 9);
l.kiksLine(246, 249, G - 9);
l.gave(243, G - 9);
l.enemy('ansat', 260, G);
l.kiksLine(257, 266, G, 3);

// --- The tills: conveyor belts to hop over, under bunting and balloons.
for (const till of [270, 278]) {
  l.box(till, G, 3, 2);
  l.kiksLine(till, till + 2, G - 2);
  l.decor('dannebrog', till + 4, G);
}
banner(274);
banner(282);
l.balloons(286, G);

// --- The chase: Kaos-Katten jumps out by the tills and chases Mads out through
// the doors and across the car park. Spills stop Mads, not her.
l.checkpoint(290, G);
l.chaseStart(298, G);
for (const [spill, length] of [[310, 1], [320, 2], [344, 1], [354, 2], [364, 1]]) {
  l.hazard(spill, spill + length - 1, G);
  l.kiksArc(spill - 2, spill + length + 1, G, 2);
}
l.kiksLine(300, 306, G);
l.kiksLine(324, 332, G, 2);
l.kiksLine(336, 341, G);
// The doors, with a flag each side and bunting over them.
l.decor('dannebrog', DOOR - 2, G);
l.decor('dannebrog', DOOR + 3, G);
l.guirlande(DOOR + 1, G - 5);
// The car park.
for (const car of [340, 350, 360, 378]) l.decor('bil', car, G);
l.balloons(372, G);
l.chaseEnd(372, G);
l.kiksLine(374, 386, G, 2);
l.decor('dannebrog', 389, G);
l.decor('dannebrog', 393, G);
l.goal(391, G);

l.save('level-1');
