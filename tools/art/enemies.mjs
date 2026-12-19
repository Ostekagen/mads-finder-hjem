// Kaos-Katten and the enemies Mads meets on the way home. All face right; the game flips them.
import { Canvas, PALETTE } from './lib.mjs';

const { K, W } = PALETTE;

// ---------------------------------------------------------------- kaos-kat 40x32
// A mean red-orange tabby with narrowed eyes. Comic, not scary.
const CAT = { fur: 0xe8742a, light: 0xf7a254, dark: 0xb24c17, belly: 0xffd7a8, eye: 0xc6e04a };

function catHead(frame, x, y, { mouth = 'frown', eyes = 'narrow' } = {}) {
  // Ears.
  frame.poly([[x - 5, y - 2], [x - 4, y - 9], [x, y - 4]], CAT.fur);
  frame.poly([[x + 1, y - 4], [x + 5, y - 9], [x + 6, y - 1]], CAT.fur);
  frame.poly([[x - 4, y - 3], [x - 4, y - 7], [x - 2, y - 4]], PALETTE.p);
  frame.poly([[x + 2, y - 4], [x + 4, y - 7], [x + 5, y - 2]], PALETTE.p);
  frame.ellipse(x, y + 1, 6.5, 5.5, CAT.fur);
  // Tabby stripes on the forehead.
  frame.rect(x - 1, y - 4, 1, 3, CAT.dark);
  frame.rect(x + 1, y - 4, 1, 2, CAT.dark);
  frame.rect(x - 3, y - 3, 1, 2, CAT.dark);
  // Pale muzzle.
  frame.ellipse(x + 3, y + 3, 3.5, 2.5, CAT.belly);
  frame.rect(x + 5, y + 1, 2, 1, PALETTE.p); // nose
  if (eyes === 'narrow') {
    // Half-shut, sly eyes under a cross brow.
    frame.rect(x - 2, y, 3, 1, CAT.eye);
    frame.set(x, y, K);
    frame.rect(x + 3, y, 3, 1, CAT.eye);
    frame.set(x + 4, y, K);
    frame.rect(x - 3, y - 1, 3, 1, K);
    frame.set(x - 1, y - 1, K);
    frame.rect(x + 2, y - 1, 1, 1, K);
    frame.rect(x + 3, y - 2, 3, 1, K);
  } else if (eyes === 'dizzy') {
    for (const ex of [x - 2, x + 3]) {
      frame.rect(ex - 1, y - 1, 3, 1, K);
      frame.rect(ex + 1, y - 1, 1, 3, K);
      frame.rect(ex - 1, y + 1, 3, 1, K);
      frame.set(ex - 1, y, K);
    }
  }
  if (mouth === 'frown') {
    frame.rect(x + 3, y + 4, 3, 1, CAT.dark);
    frame.set(x + 2, y + 5, CAT.dark);
  } else if (mouth === 'hiss') {
    frame.rect(x + 1, y + 3, 6, 4, PALETTE.r);
    frame.rect(x + 1, y + 3, 6, 1, W);
    frame.set(x + 2, y + 4, W);
    frame.set(x + 6, y + 4, W);
    frame.rect(x + 2, y + 5, 4, 1, PALETTE.P);
  } else if (mouth === 'wobble') {
    frame.rect(x + 2, y + 4, 1, 1, CAT.dark);
    frame.rect(x + 3, y + 5, 1, 1, CAT.dark);
    frame.rect(x + 4, y + 4, 1, 1, CAT.dark);
    frame.rect(x + 5, y + 5, 1, 1, CAT.dark);
    frame.rect(x + 5, y + 6, 1, 2, PALETTE.P);
  }
  // Whiskers.
  frame.rect(x + 7, y + 2, 3, 1, PALETTE.w);
  frame.rect(x + 7, y + 4, 3, 1, PALETTE.w);
}

function catLeg(frame, x, y, dx, length, color) {
  for (let t = 0; t < length; t++) frame.rect(x + Math.round((dx * t) / (length - 1)), y + t, 3, 1, color);
  frame.rect(x + dx - (dx < 0 ? 1 : 0), y + length - 1, 4, 1, CAT.belly);
}

// Gallop poses: [back far, back near, front far, front near] foot offsets.
const CAT_RUN = [
  { legs: [-4, -3, 4, 5], bob: 0, tail: 0 },
  { legs: [-1, 0, 1, 2], bob: -1, tail: 1 },
  { legs: [3, 4, -3, -2], bob: -2, tail: 2 },
  { legs: [1, 2, -1, 0], bob: -1, tail: 1 },
];

function catBody(frame, { bob = 0, arch = 0, tail = 0, legs = [0, 0, 0, 0], puffed = false }) {
  const by = 19 + bob - arch;
  // Tail, curling up behind.
  const tailRadius = puffed ? 2.2 : 1.4;
  const tip = [[3, 6 + tail], [4, 4 + tail * 2]][0];
  frame.line(9, by - 2, 4, by - 6, tailRadius, CAT.fur);
  frame.line(4, by - 6, tip[0], tip[1] + bob, tailRadius, CAT.fur);
  frame.ellipse(tip[0], tip[1] + bob, tailRadius, tailRadius, CAT.dark);
  // Far legs behind the body.
  catLeg(frame, 10, by + 3, legs[0], 27 - (by + 3) + 1, CAT.dark);
  catLeg(frame, 24, by + 3, legs[2], 27 - (by + 3) + 1, CAT.dark);
  // Body.
  frame.ellipse(18, by, 11, 5.5 + arch * 0.5, CAT.fur);
  if (arch) frame.ellipse(17, by - arch, 9, 4, CAT.fur);
  frame.ellipse(19, by + 3, 8, 2.2, CAT.belly);
  // Tabby stripes across the back.
  for (const sx of [11, 15, 19, 23]) frame.rect(sx, by - 5 - (arch && sx < 22 ? arch : 0), 2, 4, CAT.dark);
  if (puffed) for (const sx of [10, 13, 16, 19, 22]) frame.set(sx, by - 7 - arch, CAT.fur);
  // Near legs in front.
  catLeg(frame, 12, by + 3, legs[1], 27 - (by + 3) + 1, CAT.fur);
  catLeg(frame, 26, by + 3, legs[3], 27 - (by + 3) + 1, CAT.fur);
}

function cat({ legs, bob, tail }) {
  const frame = new Canvas(40, 32);
  catBody(frame, { bob, legs, tail });
  catHead(frame, 31, 13 + bob);
  return frame.outline();
}

function catHiss() {
  const frame = new Canvas(40, 32);
  catBody(frame, { arch: 4, puffed: true, legs: [-2, -1, 2, 1] });
  catHead(frame, 31, 12, { mouth: 'hiss' });
  return frame.outline();
}

function catDizzy() {
  const frame = new Canvas(40, 32);
  catBody(frame, { bob: 1, legs: [-3, 2, 3, -2], tail: 3 });
  catHead(frame, 31, 14, { mouth: 'wobble', eyes: 'dizzy' });
  // Little stars circling her head.
  for (const [sx, sy] of [[24, 3], [33, 1], [38, 5]]) {
    frame.rect(sx - 1, sy, 3, 1, PALETTE.Y);
    frame.rect(sx, sy - 1, 1, 3, PALETTE.Y);
  }
  return frame.outline();
}

export const kaosKatFrames = [...CAT_RUN.map(cat), catHiss(), catDizzy()];

// ---------------------------------------------------------------- ansat 28x40
// A Rema 1000 worker in a blue shirt and a red apron string, sweeping with a broom.
function ansat(step) {
  const frame = new Canvas(28, 40);
  const bob = step ? -1 : 0;
  // Broom behind: stick and yellow bristles in front of the feet.
  frame.line(9, 14 + bob, 22, 34, 0.6, PALETTE.N);
  frame.rect(19, 34, 8, 3, PALETTE.Y);
  frame.rect(19, 36, 8, 1, PALETTE.y);
  for (let x = 19; x < 27; x += 2) frame.set(x, 37, PALETTE.y);
  // Legs walking.
  const legs = step ? [[9, -2], [14, 2]] : [[10, 1], [13, -1]];
  for (const [x, dx] of legs) {
    for (let t = 0; t < 10; t++) frame.rect(x + Math.round((dx * t) / 9), 27 + t, 3, 1, 0x2d2d36);
    frame.rect(x + dx, 37, 5, 1, K);
  }
  // Body: blue shirt with a red apron.
  frame.rect(7, 15 + bob, 12, 13, PALETTE.U);
  frame.rect(15, 15 + bob, 4, 13, PALETTE.u);
  frame.rect(8, 19 + bob, 10, 9, 0xd6303a);
  frame.rect(8, 19 + bob, 10, 1, 0xf06a6a);
  frame.rect(9, 22 + bob, 3, 2, PALETTE.W); // name tag
  // Head with a cap.
  frame.rect(8, 4 + bob, 10, 11, 0xf6c8a4);
  frame.rect(15, 6 + bob, 3, 8, 0xdca17e);
  frame.rect(7, 2 + bob, 11, 4, PALETTE.u);
  frame.rect(14, 5 + bob, 7, 2, PALETTE.u); // peak
  frame.rect(9, 3 + bob, 4, 1, PALETTE.U);
  frame.rect(7, 6 + bob, 2, 3, PALETTE.n); // hair at the back
  // Grumpy face looking right.
  frame.rect(13, 8 + bob, 4, 1, K); // brow
  frame.rect(15, 9 + bob, 1, 2, K); // eye
  frame.rect(14, 12 + bob, 4, 1, PALETTE.r);
  // Arms holding the broom.
  frame.line(10, 17 + bob, 14, 22 + bob, 1, PALETTE.u);
  frame.rect(14, 21 + bob, 3, 3, 0xf6c8a4);
  return frame.outline();
}

export const ansatFrames = [ansat(0), ansat(1)];

// ---------------------------------------------------------------- vogn 40x32
// A runaway shopping trolley loaded with shopping, wheels spinning.
function vogn(step) {
  const frame = new Canvas(40, 32);
  const bob = step ? -1 : 0;
  const metal = 0xb8c0cc;
  const metalDark = 0x7f8898;
  // Shopping sticking up out of the basket.
  frame.rect(14, 4 + bob, 5, 8, 0xf4d06a); // a baguette
  frame.rect(15, 3 + bob, 3, 1, 0xf4d06a);
  frame.rect(21, 6 + bob, 6, 6, PALETTE.G); // lettuce
  frame.ellipse(29, 9 + bob, 3, 3, PALETTE.Y); // bananas
  frame.rect(28, 6 + bob, 2, 2, PALETTE.g);
  // Basket: a wire grid, wider at the top.
  frame.poly([[6, 10 + bob], [37, 10 + bob], [33, 23 + bob], [10, 23 + bob]], 0x5a6175);
  for (let y = 11; y < 23; y += 3) frame.rect(7 + (y - 10) / 3, y + bob, 30 - (y - 10) / 1.5, 1, metal);
  for (let x = 9; x < 36; x += 4) frame.line(x, 10 + bob, x - 1 + (x > 22 ? -1 : 2), 22 + bob, 0.5, metal);
  frame.rect(5, 9 + bob, 33, 2, metal);
  frame.rect(9, 23 + bob, 25, 1, metalDark);
  // Rema-red handle at the back.
  frame.line(6, 10 + bob, 2, 4 + bob, 0.6, metal);
  frame.rect(0, 3 + bob, 5, 2, 0xd6303a);
  // Chassis and wheels.
  frame.rect(10, 25, 24, 2, metalDark);
  frame.line(11, 23 + bob, 11, 25, 0.5, metalDark);
  frame.line(32, 23 + bob, 32, 25, 0.5, metalDark);
  for (const wx of [11, 31]) {
    frame.ellipse(wx, 28, 2.5, 2.5, 0x2d2d36);
    frame.set(wx + (step ? 1 : -1), 28 + (step ? -1 : 1), 0x8b93a5);
    frame.set(wx, 28, 0x8b93a5);
  }
  // Wild googly eyes on the front of the basket: it is up to no good.
  for (const [ex, ey] of [[27, 14], [33, 14]]) {
    frame.ellipse(ex, ey + bob, 2.5, 2.5, W);
    frame.rect(ex + 1, ey + bob + (step ? -1 : 0), 1, 2, K);
  }
  frame.rect(25, 11 + bob, 4, 1, K);
  frame.rect(32, 11 + bob, 4, 1, K);
  return frame.outline();
}

export const vognFrames = [vogn(0), vogn(1)];

// ---------------------------------------------------------------- svane 32x32
// An angry white swan, wings half raised, neck stretched forward.
function svane(step) {
  const frame = new Canvas(32, 32);
  const bob = step ? -1 : 0;
  const white = 0xfbfbfb;
  const shade = 0xd6dbe6;
  // Legs and big black feet.
  const legs = step ? [[13, -3], [17, 2]] : [[14, 1], [16, -1]];
  for (const [x, dx] of legs) {
    frame.line(x, 24, x + dx, 28, 0.5, 0x3a3a40);
    frame.rect(x + dx - 1, 29, 4, 1, 0x2d2d36);
  }
  // Body and raised wing.
  frame.ellipse(13, 19 + bob, 10, 6, white);
  frame.poly([[3, 18 + bob], [7, 8 + bob], [12, 7 + bob], [18, 14 + bob], [16, 20 + bob]], white);
  for (const [x0, y0] of [[6, 11], [9, 10], [12, 11]]) frame.line(x0, y0 + bob, x0 + 3, y0 + 7 + bob, 0.5, shade);
  frame.rect(5, 23 + bob, 16, 1, shade);
  frame.rect(1, 15 + bob, 3, 3, white); // tail
  // S-shaped neck.
  frame.line(20, 17 + bob, 22, 11 + bob, 1.6, white);
  frame.line(22, 11 + bob, 22, 6 + bob, 1.6, white);
  frame.ellipse(24, 5 + bob, 3.5, 3, white);
  // Orange beak with a black knob, and a cross brow.
  frame.rect(26, 4 + bob, 3, 1, K);
  frame.rect(27, 5 + bob, 4, 2, 0xff8a1f);
  frame.rect(30, 6 + bob, 1, 1, 0xd9741a);
  frame.rect(24, 4 + bob, 1, 2, K);
  frame.rect(23, 3 + bob, 3, 1, K);
  return frame.outline();
}

export const svaneFrames = [svane(0), svane(1)];

// ---------------------------------------------------------------- maage 28x20
function maage(up) {
  const frame = new Canvas(28, 20);
  const white = 0xfbfbfb;
  const grey = 0xb4bccb;
  // Wings.
  if (up) {
    frame.poly([[8, 10], [3, 1], [8, 2], [14, 9]], grey);
    frame.poly([[3, 1], [6, 1], [5, 3]], 0x2d2d36);
  } else {
    frame.poly([[8, 9], [2, 17], [6, 17], [15, 11]], grey);
    frame.poly([[2, 17], [5, 17], [4, 15]], 0x2d2d36);
  }
  // Body, tail and head.
  frame.ellipse(13, 11, 8, 3.5, white);
  frame.poly([[5, 10], [1, 9], [1, 13], [6, 12]], white);
  frame.rect(1, 9, 2, 2, 0x2d2d36);
  frame.ellipse(21, 8, 3.5, 3, white);
  frame.rect(24, 8, 3, 2, PALETTE.Y);
  frame.set(25, 9, PALETTE.R);
  frame.rect(22, 7, 1, 1, K);
  frame.rect(21, 6, 2, 1, K); // brow
  // Near wing on top.
  if (up) {
    frame.poly([[11, 10], [13, 1], [17, 2], [17, 10]], grey);
    frame.poly([[13, 1], [16, 1], [15, 3]], 0x2d2d36);
  } else {
    frame.poly([[11, 11], [13, 18], [16, 18], [17, 11]], grey);
    frame.poly([[13, 18], [16, 18], [15, 16]], 0x2d2d36);
  }
  return frame.outline();
}

export const maageFrames = [maage(true), maage(false)];

// ---------------------------------------------------------------- and 28x20
// A mallard drake waddling along: green head, white collar, brown chest.
function and(step) {
  const frame = new Canvas(28, 20);
  const bob = step ? -1 : 0;
  const legs = step ? [[11, -2], [15, 2]] : [[12, 1], [14, -1]];
  for (const [x, dx] of legs) {
    frame.line(x, 15, x + dx, 17, 0.5, 0xff8a1f);
    frame.rect(x + dx - 1, 18, 4, 1, 0xff8a1f);
  }
  frame.ellipse(13, 12 + bob, 9, 4, 0xa9acb8); // grey body
  frame.ellipse(18, 12 + bob, 4, 3.5, 0x7a4a2c); // brown chest
  frame.poly([[4, 10 + bob], [1, 8 + bob], [3, 12 + bob]], 0x2d2d36); // tail
  frame.ellipse(11, 10 + bob, 5, 2, 0x8b8e9a); // wing
  frame.rect(9, 10 + bob, 3, 1, 0x3a5ad6); // blue wing patch
  frame.rect(19, 8 + bob, 4, 1, W); // collar
  frame.ellipse(21, 5 + bob, 3.5, 3, 0x2f8a3c); // green head
  frame.rect(24, 5 + bob, 4, 2, PALETTE.Y);
  frame.rect(21, 4 + bob, 1, 1, K);
  frame.rect(20, 3 + bob, 3, 1, 0x1f5f2a);
  return frame.outline();
}

export const andFrames = [and(0), and(1)];
