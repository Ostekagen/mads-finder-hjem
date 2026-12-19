// The four 8-tile tilesets. Order is fixed: top, fill, one-way, hazard, then four decorations.
// Top, fill and one-way tiles repeat seamlessly side by side, and fill repeats downwards too.
import { FLAG_RED, PALETTE, Scaled, dannebrog, hstrip as stripOf, seededRandom, text } from './lib.mjs';

// Tiles are 64x64 in the file and 32x32 in the game. Shapes are given in game pixels (Scaled);
// grain, speckles and grass blades are added in full-resolution pixels on frame.c.
const FULL = 64;
const hstrip = (tiles) => stripOf(tiles.map((t) => t.c ?? t));

const SIZE = 32;
const { K, W } = PALETTE;

function tile(fill) {
  return new Scaled(SIZE, SIZE, fill);
}

// Sprinkles a few pixels of each colour, wrapping at the edges so tiles still repeat.
function speckle(frame, seed, colors, count, top = 0) {
  const random = seededRandom(seed);
  for (let i = 0; i < count * 3; i++) {
    const x = Math.floor(random() * FULL);
    const y = top * 2 + Math.floor(random() * (FULL - top * 2));
    frame.c.set(x, y, colors[i % colors.length]);
    if (i % 3 === 0) frame.c.set((x + 1) % FULL, y, colors[i % colors.length]);
  }
  return frame;
}

// A purple-headed thistle patch standing on a strip of ground: the hazard in every outdoor theme.
function thistles(base, baseDark) {
  const frame = tile();
  const stem = 0x4f8a3a;
  const leaf = 0x6fae4a;
  for (const [x, height] of [[6, 16], [16, 20], [26, 15]]) {
    const top = 27 - height;
    frame.rect(x, top + 4, 2, height - 4, stem);
    // Spiky leaves.
    for (let y = top + 8; y < 26; y += 5) {
      frame.poly([[x, y], [x - 5, y - 3], [x - 2, y + 2]], leaf);
      frame.poly([[x + 2, y + 1], [x + 7, y - 2], [x + 3, y + 3]], leaf);
    }
    // Spiky head: a green cup with a purple tuft.
    frame.ellipse(x + 1, top + 5, 3, 2.5, 0x7aa84a);
    frame.rect(x - 2, top, 6, 3, 0xb04ad0);
    frame.rect(x - 1, top - 1, 4, 1, 0xd88af0);
    for (const dx of [-3, 4]) frame.set(x + dx, top + 4, 0x7aa84a);
  }
  frame.outline();
  frame.rect(0, 27, SIZE, 3, base);
  frame.rect(0, 30, SIZE, 2, baseDark);
  return frame;
}

function decoration(draw) {
  const frame = tile();
  draw(frame);
  return frame.outline();
}

// ---------------------------------------------------------------- rema
const SHOP_FLOOR = 0xe9edf2;
const SHOP_FLOOR_DARK = 0xc9d0da;
const REMA_BLUE = 0x1f4ea8;
const REMA_RED = 0xe0283f;

function remaFill() {
  const frame = tile(0x8f97a8);
  for (let y = 0; y < SIZE; y += 8) {
    const offset = (y / 8) % 2 ? 8 : 0;
    frame.rect(0, y, SIZE, 1, 0x7a8294);
    for (let x = offset; x < SIZE + 16; x += 16) frame.rect(x % SIZE, y, 1, 8, 0x7a8294);
    frame.rect(0, y + 1, SIZE, 1, 0xa3abbb);
  }
  return frame;
}

function remaTop() {
  const frame = remaFill();
  // Chequered floor tiles seen edge-on, then the shop's blue skirting.
  for (let x = 0; x < SIZE; x += 8) frame.rect(x, 0, 8, 8, (x / 8) % 2 ? SHOP_FLOOR : SHOP_FLOOR_DARK);
  frame.rect(0, 0, SIZE, 1, W);
  frame.rect(0, 8, SIZE, 1, 0x8f97a8);
  frame.rect(0, 9, SIZE, 4, REMA_BLUE);
  frame.rect(0, 9, SIZE, 1, 0x4f7ad0);
  frame.rect(0, 13, SIZE, 1, 0x14306a);
  // Shine on the floor tiles and a thin line on the skirting.
  for (let x = 0; x < FULL; x += 16) frame.c.rect(x + 2, 3, 5, 1, W);
  frame.c.rect(0, 22, FULL, 1, 0x4f7ad0);
  return frame;
}

function remaShelf() {
  const frame = tile();
  frame.rect(0, 0, SIZE, 4, 0xdfe4ec);
  frame.rect(0, 0, SIZE, 1, W);
  frame.rect(0, 4, SIZE, 4, REMA_BLUE);
  // Price labels on the shelf edge.
  for (const x of [3, 19]) {
    frame.rect(x, 4, 9, 4, PALETTE.Y);
    frame.rect(x + 1, 5, 4, 1, REMA_RED);
    frame.rect(x + 1, 6, 6, 1, K);
  }
  frame.rect(0, 8, SIZE, 1, 0x14306a);
  // Brackets.
  for (const x of [6, 24]) frame.poly([[x, 9], [x + 3, 9], [x + 3, 16]], 0x8b93a5);
  return frame;
}

function remaSpill() {
  const frame = tile();
  // A smashed jam jar: a red puddle and jagged glass pointing up.
  frame.ellipse(16, 27, 14, 3, 0xc81e3a);
  frame.ellipse(12, 26.5, 5, 1.2, 0xf05a70);
  for (const [x, height, width] of [[5, 12, 4], [11, 17, 5], [18, 10, 4], [23, 15, 5]]) {
    frame.poly([[x, 27], [x + width / 2, 27 - height], [x + width, 27]], 0x9fd8ec);
    frame.poly([[x + width / 2, 27 - height], [x + width, 27], [x + width / 2 + 0.5, 27]], 0x5aa0bc);
  }
  frame.rect(13, 14, 1, 6, W);
  frame.outline();
  frame.rect(0, 28, SIZE, 4, SHOP_FLOOR_DARK);
  frame.rect(0, 28, SIZE, 1, W);
  return frame;
}

const remaCans = decoration((frame) => {
  for (const [x, y, color] of [[3, 22, REMA_RED], [12, 22, PALETTE.G], [21, 22, REMA_RED], [7, 13, PALETTE.Y], [16, 13, PALETTE.U], [11, 4, REMA_RED]]) {
    frame.rect(x, y, 8, 9, 0xc4ccd8);
    frame.rect(x, y + 2, 8, 5, color);
    frame.rect(x + 1, y + 3, 2, 3, W);
  }
});

const remaBananas = decoration((frame) => {
  frame.rect(2, 20, 28, 11, 0xa4703f);
  frame.rect(2, 20, 28, 2, 0xc08a52);
  for (let x = 4; x < 30; x += 6) frame.rect(x, 23, 3, 6, 0x8d5a34);
  for (const x of [4, 11, 18]) {
    frame.ellipse(x + 4, 17, 5, 3, PALETTE.Y);
    frame.ellipse(x + 4, 15, 4, 2, PALETTE.Q);
    frame.rect(x, 16, 2, 2, PALETTE.g);
  }
});

const remaSign = decoration((frame) => {
  frame.rect(15, 18, 2, 13, 0x8b93a5);
  frame.rect(9, 29, 14, 2, 0x8b93a5);
  frame.rect(2, 3, 28, 16, PALETTE.Y);
  frame.rect(2, 3, 28, 2, REMA_RED);
  text(frame, 'tilbud', 4, 8, 1, REMA_RED);
  frame.rect(4, 15, 24, 1, REMA_RED);
});

const remaBasket = decoration((frame) => {
  frame.poly([[3, 18], [29, 18], [26, 31], [6, 31]], REMA_RED);
  for (let x = 7; x < 27; x += 4) frame.rect(x, 21, 2, 8, 0xa00c24);
  frame.rect(3, 18, 26, 2, 0xff6a7a);
  frame.line(7, 18, 12, 9, 0.6, 0x2d2d36);
  frame.line(25, 18, 20, 9, 0.6, 0x2d2d36);
  frame.rect(12, 8, 8, 2, 0x2d2d36);
  // A baguette poking out.
  frame.line(10, 17, 18, 11, 1.2, 0xf4d06a);
});

export const rema = hstrip([remaTop(), remaFill(), remaShelf(), remaSpill(), remaCans, remaBananas, remaSign, remaBasket]);

// ---------------------------------------------------------------- soe
const MUD = 0x7a5534;
const MUD_DARK = 0x5f3f26;
const GRASS = 0x6cc04a;
const GRASS_DARK = 0x4a9a3a;
const GRASS_LIGHT = 0x9ee06a;

function mudFill(seed) {
  const frame = tile(MUD);
  speckle(frame, seed, [MUD_DARK, 0x8f6a46, MUD_DARK], 70);
  const random = seededRandom(seed + 1);
  for (let i = 0; i < 3; i++) {
    const x = 3 + Math.floor(random() * 26);
    const y = 4 + Math.floor(random() * 24);
    frame.ellipse(x, y, 2, 1.5, 0x9a8f86);
    frame.set(x - 1, y - 1, 0xc4bcb4);
  }
  return frame;
}

function grassTop(fill) {
  const frame = fill;
  frame.rect(0, 0, SIZE, 7, GRASS);
  frame.rect(0, 0, SIZE, 2, GRASS_LIGHT);
  frame.rect(0, 7, SIZE, 2, GRASS_DARK);
  // Grass tufts hanging over the mud.
  for (const x of [2, 9, 15, 22, 28]) frame.rect(x, 9, 2, 2, GRASS_DARK);
  for (const x of [5, 18, 25]) frame.rect(x, 2, 1, 2, GRASS_DARK);
  // Grass blades along the top edge and little daisies.
  const c = frame.c;
  for (let x = 0; x < FULL; x += 3) {
    c.set(x, 0, GRASS_LIGHT);
    c.set(x + 1, 1 + (x % 2), GRASS_DARK);
    c.set(x, 4 + ((x * 7) % 6), GRASS_LIGHT);
    c.set(x + 1, 8 + ((x * 5) % 5), GRASS_DARK);
  }
  for (const [x, y] of [[24, 3], [54, 5]]) {
    c.rect(x - 1, y, 3, 1, W);
    c.rect(x, y - 1, 1, 3, W);
    c.set(x, y, PALETTE.Y);
  }
  return frame;
}

function bridge() {
  const frame = tile();
  frame.rect(0, 0, SIZE, 7, 0xb07a44);
  frame.rect(0, 0, SIZE, 1, 0xd6a46a);
  frame.rect(0, 6, SIZE, 1, 0x7a4f2a);
  for (const x of [0, 8, 16, 24]) {
    frame.rect(x, 0, 1, 7, 0x7a4f2a);
    frame.set(x + 3, 3, 0x4a3020);
  }
  // A post under the planks.
  frame.rect(13, 7, 5, 25, 0x8d5a34);
  frame.rect(13, 7, 1, 25, 0xb07a44);
  frame.rect(0, 7, SIZE, 1, 0x4a3020);
  return frame;
}

const bulrushes = decoration((frame) => {
  for (const [x, height] of [[8, 24], [15, 28], [22, 21]]) {
    frame.rect(x, 31 - height, 1, height, 0x5f8a3a);
    frame.rect(x - 1, 31 - height + 2, 3, 7, 0x6e3f22);
    frame.rect(x - 1, 31 - height + 2, 1, 7, 0x8d5a34);
  }
  for (const [x0, x1, top] of [[5, 2, 12], [12, 10, 6], [19, 25, 10], [26, 30, 16]]) frame.line(x0, 31, x1, top, 0.5, 0x7ab848);
});

const reeds = decoration((frame) => {
  for (const [x0, x1, top] of [[4, 1, 6], [8, 7, 3], [11, 14, 8], [15, 13, 1], [19, 22, 5], [23, 27, 10], [27, 30, 14]]) {
    frame.line(x0, 31, x1, top, 0.5, top % 2 ? 0x7ab848 : 0x9fcf5a);
  }
  for (const [x, y] of [[7, 3], [13, 1], [22, 5]]) frame.rect(x - 1, y - 1, 3, 3, 0xd9c08a);
});

const wildflowers = decoration((frame) => {
  for (const [x, top, color] of [[5, 20, PALETTE.Y], [11, 16, W], [17, 21, 0xb04ad0], [23, 17, PALETTE.Y], [28, 22, W]]) {
    frame.rect(x, top, 1, 31 - top, GRASS_DARK);
    frame.rect(x - 1, top - 1, 3, 3, color);
    frame.set(x, top, color === W ? PALETTE.Y : PALETTE.O);
  }
  frame.rect(2, 28, 28, 3, GRASS);
});

const flagInGrass = decoration((frame) => {
  frame.rect(9, 8, 1, 23, W);
  dannebrog(frame, 10, 8, 14, 10);
  frame.rect(4, 28, 12, 3, GRASS);
  frame.rect(6, 26, 2, 2, GRASS);
  frame.rect(12, 27, 2, 1, GRASS);
});

export const soe = hstrip([grassTop(mudFill(11)), mudFill(12), bridge(), thistles(GRASS, MUD), bulrushes, reeds, wildflowers, flagInGrass]);

// ---------------------------------------------------------------- legeplads
const SAND = 0xe3c58e;
const SAND_LIGHT = 0xf2dcae;
const SAND_DARK = 0xc9a66c;
const LOG = 0x9a8a78;
const LOG_DARK = 0x6e6254;
const LOG_LIGHT = 0xc4b6a4;

function sandFill(seed, base = SAND_DARK) {
  const frame = tile(base);
  speckle(frame, seed, [0xb48f58, 0xd6b47a, 0xa98552], 90);
  return frame;
}

function sandTop() {
  const frame = sandFill(21);
  frame.rect(0, 0, SIZE, 9, SAND);
  speckle(frame, 22, [SAND_LIGHT, SAND_DARK, 0xfff0d0], 40, 0);
  const below = sandFill(23);
  for (let y = 18; y < FULL; y++) for (let x = 0; x < FULL; x++) frame.c.set(x, y, below.c.get(x, y));
  frame.rect(0, 0, SIZE, 1, SAND_LIGHT);
  frame.rect(0, 9, SIZE, 1, 0xb48f58);
  return frame;
}

function logPlatform() {
  const frame = tile();
  frame.rect(0, 0, SIZE, 9, LOG);
  frame.rect(0, 0, SIZE, 2, LOG_LIGHT);
  frame.rect(0, 7, SIZE, 2, LOG_DARK);
  // Weathered grain.
  for (const [x, y, length] of [[2, 3, 9], [15, 5, 11], [24, 3, 6], [6, 6, 5]]) frame.rect(x, y, length, 1, LOG_DARK);
  frame.ellipse(20, 4, 1.5, 1, LOG_DARK);
  for (const [x, y, length] of [[6, 9, 12], [36, 13, 14], [52, 7, 8], [20, 15, 6]]) frame.c.rect(x, y, length, 1, LOG_LIGHT);
  return frame;
}

const tyre = decoration((frame) => {
  frame.ellipse(16, 25, 13, 8, 0x2d2d36);
  frame.ellipse(16, 24, 7, 3.5, SAND_DARK);
  for (let x = 5; x < 28; x += 4) frame.rect(x, 30, 2, 1, 0x4a4a55);
  frame.rect(0, 31, SIZE, 1, -1);
});

const logPost = decoration((frame) => {
  frame.rect(11, 14, 10, 18, LOG);
  frame.rect(11, 14, 3, 18, LOG_LIGHT);
  frame.rect(18, 14, 3, 18, LOG_DARK);
  frame.ellipse(16, 14, 5, 1.6, LOG_LIGHT);
  frame.ellipse(16, 14, 2, 0.8, LOG_DARK);
});

const bucket = decoration((frame) => {
  frame.poly([[5, 20], [17, 20], [15, 31], [7, 31]], FLAG_RED);
  frame.rect(5, 20, 12, 2, 0xff6a7a);
  frame.line(5, 21, 11, 14, 0.4, 0x2d2d36);
  frame.line(11, 14, 17, 21, 0.4, 0x2d2d36);
  // A blue spade stuck in the sand.
  frame.rect(23, 10, 2, 13, PALETTE.U);
  frame.poly([[20, 23], [27, 23], [26, 31], [21, 31]], PALETTE.U);
  frame.rect(21, 9, 6, 2, PALETTE.u);
});

const bush = decoration((frame) => {
  frame.ellipse(10, 24, 9, 7, 0x4a9a3a);
  frame.ellipse(21, 22, 9, 9, 0x5cb04a);
  frame.ellipse(16, 18, 7, 6, 0x6cc04a);
  for (const [x, y] of [[8, 21], [17, 15], [23, 20], [13, 25]]) frame.rect(x, y, 2, 1, GRASS_LIGHT);
  frame.rect(0, 31, SIZE, 1, -1);
});

export const legeplads = hstrip([sandTop(), sandFill(24), logPlatform(), thistles(SAND, SAND_DARK), tyre, logPost, bucket, bush]);

// ---------------------------------------------------------------- hjem
const PAVING = 0xb8b8b4;
const PAVING_DARK = 0x8f8f8a;

function earthFill(seed) {
  const frame = tile(0x6e4f36);
  speckle(frame, seed, [0x5a3f2a, 0x82603f], 70);
  return frame;
}

function pavingTop() {
  const frame = earthFill(31);
  frame.rect(0, 0, SIZE, 8, PAVING);
  frame.rect(0, 0, SIZE, 1, 0xd6d6d2);
  frame.rect(0, 0, 1, 8, PAVING_DARK);
  frame.rect(16, 0, 1, 8, PAVING_DARK);
  frame.rect(0, 8, SIZE, 2, 0x6e6e6a);
  return frame;
}

function brickLedge() {
  const frame = tile();
  frame.rect(0, 0, SIZE, 10, 0x55555c);
  frame.rect(0, 0, SIZE, 2, 0x2d2d36);
  for (let y = 2; y < 10; y += 4) {
    frame.rect(0, y + 3, SIZE, 1, 0x45454c);
    for (let x = (y / 4) % 2 ? 4 : 12; x < SIZE; x += 16) frame.rect(x, y, 1, 3, 0x45454c);
  }
  return frame;
}

const hedge = decoration((frame) => {
  frame.rect(1, 8, 30, 24, 0x9a4f2a);
  speckle(frame, 41, [0xb8693a, 0x7a3a1f, 0xc47a4a], 160, 8);
  frame.rect(1, 8, 30, 2, 0xb8693a);
});

const youngTree = decoration((frame) => {
  frame.rect(4, 28, 24, 4, 0x4a3020);
  speckle(frame, 42, [0x6e4f36, 0x3a2416], 20, 28);
  frame.rect(15, 6, 2, 22, 0xc4b6a4);
  for (const [x1, y1] of [[9, 2], [22, 1], [7, 10], [25, 9]]) frame.line(16, 14, x1, y1, 0.4, 0x8a7a6a);
  frame.rect(0, 0, SIZE, 1, -1);
});

const flowerPot = decoration((frame) => {
  frame.poly([[9, 22], [23, 22], [21, 31], [11, 31]], 0x2d2d36);
  frame.ellipse(16, 18, 7, 5, PALETTE.G);
  for (const [x, y] of [[12, 16], [18, 15], [15, 19], [20, 19]]) frame.rect(x, y, 2, 2, FLAG_RED);
  frame.rect(22, 4, 1, 16, PALETTE.N);
  dannebrog(frame, 23, 4, 8, 6);
});

const presents = decoration((frame) => {
  frame.rect(3, 19, 14, 12, FLAG_RED);
  frame.rect(9, 19, 2, 12, W);
  frame.rect(17, 23, 12, 8, PALETTE.U);
  frame.rect(22, 23, 2, 8, PALETTE.Y);
  frame.rect(7, 9, 10, 10, PALETTE.Y);
  frame.rect(11, 9, 2, 10, FLAG_RED);
  frame.rect(9, 6, 3, 3, FLAG_RED);
  frame.rect(12, 6, 3, 3, FLAG_RED);
});

export const hjem = hstrip([pavingTop(), earthFill(32), brickLedge(), thistles(PAVING, PAVING_DARK), hedge, youngTree, flowerPot, presents]);
