// Kaos-Katten and the enemies Mads meets on the way home. All face right; the game flips them.
import { Canvas, PALETTE, Scaled } from './lib.mjs';

const { K, W } = PALETTE;

// ---------------------------------------------------------------- kaos-kat 80x64
// A mean, comic red-orange tabby. She looks straight at the player with a smug, crooked grin.
const CAT = {
  fur: PALETTE[1], light: PALETTE[2], dark: PALETTE[3], cream: PALETTE[4], far: 0xc85a1c,
  eye: PALETTE[5], eyeDark: PALETTE[6], nose: 0xf07a8a, whisker: 0xfff4e4,
};

const CAT_EYE = ['.555.', '5Wk55', '55k55', '55k56', '.666.'];
const CAT_EYE_SPIRAL = ['WWWWW', 'WkkkW', 'WkWkW', 'WWWkW', 'kkkkW'];

// The head, centred on (hx, hy). mouth: grin, hiss or wobble. eyes: angry or dizzy.
function catHead(c, hx, hy, { mouth = 'grin', eyes = 'angry' } = {}) {
  // Ears: tall triangles with pink insides, the near one a little bigger.
  c.poly([[hx - 13, hy - 2], [hx - 11, hy - 17], [hx - 2, hy - 8]], CAT.fur);
  c.poly([[hx + 2, hy - 8], [hx + 12, hy - 18], [hx + 14, hy - 2]], CAT.fur);
  c.poly([[hx - 10.5, hy - 5], [hx - 10, hy - 14], [hx - 5, hy - 8]], PALETTE.p);
  c.poly([[hx + 5, hy - 8], [hx + 11, hy - 15], [hx + 11.5, hy - 5]], PALETTE.p);
  // Round head with fluffy cheeks.
  c.ellipse(hx, hy, 12.5, 10.5, CAT.fur);
  c.poly([[hx - 12, hy + 1], [hx - 16, hy + 5], [hx - 11, hy + 6]], CAT.fur);
  c.poly([[hx + 12, hy + 1], [hx + 16, hy + 5], [hx + 11, hy + 6]], CAT.fur);
  c.ellipse(hx - 4, hy - 6, 6, 2.5, CAT.light);
  // Tabby "M" stripes on the forehead and stripes on the cheeks.
  for (const dx of [-5, 0, 5]) c.line(hx + dx, hy - 10, hx + dx * 0.6, hy - 6, 0.7, CAT.dark);
  for (const side of [-1, 1]) {
    c.line(hx + side * 10, hy + 1, hx + side * 13, hy + 2, 0.6, CAT.dark);
    c.line(hx + side * 10, hy + 4, hx + side * 13, hy + 5, 0.6, CAT.dark);
  }
  // Cream muzzle.
  c.ellipse(hx - 2.5, hy + 5, 4.5, 3.5, CAT.cream);
  c.ellipse(hx + 2.5, hy + 5, 4.5, 3.5, CAT.cream);
  c.ellipse(hx, hy + 8, 3.5, 2, CAT.cream);
  const ey = hy - 2;
  if (eyes === 'angry') {
    c.stamp(CAT_EYE, hx - 8, ey);
    c.stamp(CAT_EYE, hx + 3, ey);
    // Cross brows slanting down towards the nose; they cut off the top of each eye.
    c.line(hx - 9.5, ey - 1.5, hx - 2.5, ey + 1, 0.8, PALETTE.K);
    c.line(hx + 2.5, ey + 1, hx + 9.5, ey - 1.5, 0.8, PALETTE.K);
  } else {
    c.stamp(CAT_EYE_SPIRAL, hx - 8, ey);
    c.stamp(CAT_EYE_SPIRAL, hx + 3, ey, { flip: true });
  }
  // Small pink nose.
  c.rect(hx - 1, hy + 3, 3, 2, CAT.nose);
  c.set(hx, hy + 5, CAT.dark);
  if (mouth === 'grin') {
    // A smug, crooked grin: higher on her left, with one little fang.
    c.line(hx - 4, hy + 7, hx - 1, hy + 8, 0.5, PALETTE.K);
    c.line(hx - 1, hy + 8, hx + 4, hy + 7, 0.5, PALETTE.K);
    c.line(hx + 4, hy + 7, hx + 6, hy + 4, 0.5, PALETTE.K);
    c.rect(hx - 3, hy + 6, 1, 1, PALETTE.K);
    c.rect(hx + 2, hy + 8, 2, 2, PALETTE.W);
  } else if (mouth === 'hiss') {
    c.ellipse(hx, hy + 8, 4.5, 3.5, PALETTE.r);
    c.ellipse(hx, hy + 10, 2.5, 1.5, PALETTE.P);
    for (const fx of [hx - 3, hx + 3]) c.poly([[fx - 1, hy + 5], [fx + 2, hy + 5], [fx + 0.5, hy + 9]], PALETTE.W);
  } else {
    // Wobbly, dazed mouth with the tongue out.
    for (let i = 0; i < 8; i++) c.set(hx - 4 + i, hy + 8 + (i % 2), PALETTE.K);
    c.rect(hx + 1, hy + 9, 3, 3, PALETTE.P);
  }
}

// Whiskers go on after the outline, so they stay thin.
function catWhiskers(c, hx, hy) {
  for (const side of [-1, 1]) {
    for (const [dy, reach] of [[-1, -2], [1, 0], [3, 2]]) {
      c.line(hx + side * 7, hy + 5 + dy, hx + side * 16, hy + 5 + dy + reach, 0.4, CAT.whisker);
    }
  }
}

function catLeg(c, x, top, dx, color, ground = 55) {
  const length = ground - top - 1;
  for (let t = 0; t < length; t++) c.rect(x + Math.round((dx * t) / (length - 1)), top + t, 6, 1, color);
  if (color !== CAT.far) for (const t of [4, 8]) c.rect(x + Math.round((dx * t) / (length - 1)), top + t, 6, 2, CAT.dark);
  c.rect(x + dx - (dx < 0 ? 2 : 0), ground - 2, 8, 3, CAT.cream);
}

// Gallop poses: [back far, back near, front far, front near] foot offsets.
const CAT_RUN = [
  { legs: [-8, -6, 8, 10], bob: 0, tail: 0 },
  { legs: [-2, 0, 2, 4], bob: -1, tail: 2 },
  { legs: [6, 8, -6, -4], bob: -2, tail: 4 },
  { legs: [2, 4, -2, 0], bob: -1, tail: 2 },
];

function catBody(c, { bob = 0, arch = 0, tail = 0, legs = [0, 0, 0, 0], puffed = false }) {
  const by = 38 + bob * 2 - arch * 2;
  // A thick striped tail curling up behind.
  const tailTip = [8, by - 20 + tail];
  const radius = puffed ? 4.5 : 2.8;
  c.line(18, by - 4, 9, by - 11, radius, CAT.fur);
  c.line(9, by - 11, tailTip[0], tailTip[1], radius, CAT.fur);
  for (const t of [0.3, 0.6]) c.line(9 + (18 - 9) * (1 - t) - 3, by - 11 + 7 * (1 - t), 9 + (18 - 9) * (1 - t) + 3, by - 11 + 7 * (1 - t), 0.8, CAT.dark);
  c.line(tailTip[0] - 3, tailTip[1] + 5, tailTip[0] + 3, tailTip[1] + 5, 0.8, CAT.dark);
  c.ellipse(tailTip[0], tailTip[1], radius, radius, CAT.dark);
  // Far legs behind the body.
  catLeg(c, 20, by + 6, legs[0], CAT.far);
  catLeg(c, 48, by + 6, legs[2], CAT.far);
  // Body.
  c.ellipse(36, by, 22, 11 + arch, CAT.fur);
  if (arch) c.ellipse(34, by - arch * 2, 18, 8, CAT.fur);
  c.ellipse(33, by - 8 - arch * 2, 14, 2.5, CAT.light);
  c.ellipse(38, by + 6, 16, 4.5, CAT.cream);
  // Tabby stripes over the back.
  for (const sx of [22, 29, 36, 43, 50]) {
    const top = by - 10 - (arch ? arch * 2 + 2 : 0) + (sx === 22 || sx === 50 ? 3 : 0);
    c.line(sx, top, sx - 2, top + 9, 1.3, CAT.dark);
    c.line(sx - 2, top + 9, sx - 2, top + 11, 0.6, CAT.dark);
  }
  if (puffed) {
    // Fur standing on end along her back.
    for (let sx = 18; sx <= 52; sx += 4) {
      const top = by - 11 - arch * 3 + Math.abs(sx - 34) / 5;
      c.poly([[sx - 2, top + 3], [sx, top - 3], [sx + 2, top + 3]], CAT.fur);
    }
  }
  // Near legs in front.
  catLeg(c, 24, by + 6, legs[1], CAT.fur);
  catLeg(c, 52, by + 6, legs[3], CAT.fur);
}

function cat({ legs, bob, tail }) {
  const c = new Canvas(80, 64);
  catBody(c, { bob, legs, tail });
  catHead(c, 63, 25 + bob * 2);
  catWhiskers(c.outline(), 63, 25 + bob * 2);
  return c;
}

function catHiss() {
  const c = new Canvas(80, 64);
  catBody(c, { arch: 3, puffed: true, legs: [-4, -2, 4, 2] });
  catHead(c, 63, 23, { mouth: 'hiss' });
  catWhiskers(c.outline(), 63, 23);
  return c;
}

function catDizzy() {
  const c = new Canvas(80, 64);
  catBody(c, { bob: 1, legs: [-6, 4, 6, -4], tail: 6 });
  catHead(c, 62, 28, { mouth: 'wobble', eyes: 'dizzy' });
  // Little stars circling her head.
  for (const [sx, sy] of [[46, 8], [62, 3], [76, 9]]) {
    c.poly([[sx, sy - 4], [sx + 1.5, sy - 1], [sx + 4, sy], [sx + 1.5, sy + 1], [sx, sy + 4], [sx - 1.5, sy + 1], [sx - 4, sy], [sx - 1.5, sy - 1]], PALETTE.Y);
    c.set(sx, sy, PALETTE.Q);
  }
  catWhiskers(c.outline(), 62, 28);
  return c;
}

export const kaosKatFrames = [...CAT_RUN.map(cat), catHiss(), catDizzy()];

// ---------------------------------------------------------------- ansat 56x80
// A grumpy Rema 1000 worker in a blue shirt, red apron and cap, walking right with a broom.
const ANSAT_SKIN = 0xf6c8a4;
const ANSAT_SKIN_SHADE = 0xdca17e;

function ansat(step) {
  const f = new Scaled(28, 40);
  const c = f.c;
  const bob = step ? -2 : 0;
  // Broom behind: a stick and yellow bristles sweeping in front of the feet.
  c.line(18, 28 + bob, 44, 68, 1, PALETTE.N);
  c.line(18, 28 + bob, 44, 68, 0.4, PALETTE.T);
  c.rect(37, 68, 17, 6, PALETTE.Y);
  c.rect(37, 68, 17, 2, 0xc8102e);
  for (let x = 38; x < 54; x += 2) c.rect(x, 74, 1, 2, PALETTE.y);
  // Legs walking, in dark trousers and black shoes.
  const legs = step ? [[18, -4], [28, 4]] : [[20, 2], [26, -2]];
  for (const [x, dx] of legs) {
    for (let t = 0; t < 20; t++) c.rect(x + Math.round((dx * t) / 19), 54 + t, 6, 1, 0x2d2d36);
    c.rect(x + dx, 73, 9, 3, PALETTE.K);
    c.rect(x + dx + 1, 73, 4, 1, 0x4a4a55);
  }
  // Blue shirt and a red apron with a name tag.
  c.rect(14, 30 + bob, 24, 26, PALETTE.U);
  c.rect(31, 30 + bob, 7, 26, PALETTE.u);
  c.rect(14, 30 + bob, 2, 26, 0x6a9ae6);
  c.rect(16, 38 + bob, 20, 18, 0xd6303a);
  c.rect(16, 38 + bob, 20, 2, 0xf06a6a);
  c.rect(32, 38 + bob, 4, 18, 0xa82030);
  c.line(16, 38 + bob, 22, 31 + bob, 0.5, 0xd6303a); // apron strap
  c.rect(18, 43 + bob, 7, 4, PALETTE.W);
  c.rect(19, 45 + bob, 5, 1, PALETTE.S);
  // Head in profile, facing right.
  c.rect(17, 9 + bob, 19, 21, ANSAT_SKIN);
  c.ellipse(26.5, 21 + bob, 9.5, 9, ANSAT_SKIN);
  c.rect(36, 19 + bob, 2, 5, ANSAT_SKIN); // nose
  c.set(38, 22 + bob, ANSAT_SKIN);
  c.rect(17, 12 + bob, 4, 12, 0x5f3a24); // hair at the back
  c.rect(21, 17 + bob, 3, 5, ANSAT_SKIN_SHADE); // ear
  c.set(22, 19 + bob, 0xb87a5a);
  c.rect(17, 26 + bob, 14, 3, ANSAT_SKIN_SHADE); // jaw shade
  // Cap with a long peak.
  c.ellipse(25.5, 9 + bob, 10, 5, PALETTE.u);
  c.rect(15, 8 + bob, 22, 5, PALETTE.u);
  c.rect(28, 11 + bob, 14, 3, 0x1f3a7a);
  c.rect(18, 6 + bob, 8, 2, PALETTE.U);
  c.rect(24, 8 + bob, 4, 3, 0xd6303a); // cap badge
  // Grumpy face: low brow, one eye with a glint, a bushy moustache and a frown.
  c.line(28, 15 + bob, 34, 17 + bob, 0.6, 0x5f3a24);
  c.rect(31, 18 + bob, 2, 3, PALETTE.K);
  c.set(32, 18 + bob, PALETTE.W);
  c.rect(30, 24 + bob, 8, 2, 0x5f3a24);
  c.rect(29, 25 + bob, 2, 1, 0x5f3a24);
  c.rect(32, 27 + bob, 4, 1, PALETTE.r);
  c.set(31, 28 + bob, PALETTE.r);
  // Arm holding the broom.
  c.line(22, 34 + bob, 28, 44 + bob, 2.2, PALETTE.u);
  c.ellipse(29, 44 + bob, 3, 3, ANSAT_SKIN);
  return c.outline();
}

export const ansatFrames = [ansat(0), ansat(1)];

// ---------------------------------------------------------------- vogn 40x32
// A runaway shopping trolley loaded with shopping, wheels spinning.
function vogn(step) {
  const frame = new Scaled(40, 32);
  const c = frame.c;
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
    frame.ellipse(ex, ey + bob, 2.8, 2.8, W);
    c.ellipse(ex * 2 + 2.5, (ey + bob) * 2 + (step ? -0.5 : 1.5), 1.8, 1.8, K);
    c.set(ex * 2 + 2, (ey + bob) * 2 + (step ? -1 : 1), W);
  }
  // Cross brows.
  c.line(49, 21 + bob * 2, 57, 24 + bob * 2, 0.8, K);
  c.line(64, 24 + bob * 2, 72, 21 + bob * 2, 0.8, K);
  // Wheel spokes and hub caps, and a red plastic strip on the handle.
  for (const wx of [11, 31]) {
    c.ellipse(wx * 2 + 0.5, 56.5, 2, 2, 0xc8c4d4);
    c.rect(wx * 2 - 4, 56, 9, 1, 0x5a6175);
  }
  c.rect(1, 7 + bob * 2, 8, 1, 0xf06a6a);
  // A thin shine along the top rail.
  c.rect(12, 18 + bob * 2, 60, 1, W);
  return frame.done();
}

export const vognFrames = [vogn(0), vogn(1)];

// ---------------------------------------------------------------- svane 32x32
// An angry white swan, wings half raised, neck stretched forward.
function svane(step) {
  const frame = new Scaled(32, 32);
  const c = frame.c;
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
  c.rect(47, 8 + bob * 2, 3, 3, K);
  c.set(48, 8 + bob * 2, W);
  c.line(45, 5 + bob * 2, 51, 7 + bob * 2, 0.6, K); // cross brow
  c.rect(58, 9 + bob * 2, 2, 1, 0x2d2d36); // nostril
  // Feather tips along the wing.
  for (let i = 0; i < 4; i++) c.line(10 + i * 6, 34 + bob * 2, 13 + i * 6, 38 + bob * 2, 0.5, shade);
  return frame.done();
}

export const svaneFrames = [svane(0), svane(1)];

// ---------------------------------------------------------------- maage 28x20
function maage(up) {
  const frame = new Scaled(28, 20);
  const c = frame.c;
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
  c.rect(44, 14, 2, 2, K);
  c.set(45, 14, W);
  c.line(41, 12, 46, 13, 0.5, K); // brow
  c.rect(48, 18, 6, 1, 0xd9a52a);
  // Near wing on top.
  if (up) {
    frame.poly([[11, 10], [13, 1], [17, 2], [17, 10]], grey);
    frame.poly([[13, 1], [16, 1], [15, 3]], 0x2d2d36);
  } else {
    frame.poly([[11, 11], [13, 18], [16, 18], [17, 11]], grey);
    frame.poly([[13, 18], [16, 18], [15, 16]], 0x2d2d36);
  }
  for (const x of [24, 28]) c.set(x, up ? 12 : 26, W);
  return frame.done();
}

export const maageFrames = [maage(true), maage(false)];

// ---------------------------------------------------------------- and 28x20
// A mallard drake waddling along: green head, white collar, brown chest.
function and(step) {
  const frame = new Scaled(28, 20);
  const c = frame.c;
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
  c.rect(42, 8 + bob * 2, 2, 2, K);
  c.set(43, 8 + bob * 2, W);
  c.line(40, 6 + bob * 2, 45, 7 + bob * 2, 0.5, 0x1f5f2a);
  c.rect(44, 6 + bob * 2, 3, 1, 0x4fb85c); // green sheen
  c.rect(50, 12 + bob * 2, 6, 1, 0xd9a52a); // bill line
  c.set(54, 10 + bob * 2, 0x2d2d36);
  // Feather edges on the wing and the curled drake tail feather.
  for (let i = 0; i < 4; i++) c.rect(14 + i * 4, 24 + bob * 2, 2, 1, 0x6e717d);
  c.set(3, 15 + bob * 2, 0x2d2d36);
  c.set(4, 14 + bob * 2, 0x2d2d36);
  return frame.done();
}

export const andFrames = [and(0), and(1)];
