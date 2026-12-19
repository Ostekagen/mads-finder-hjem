// Pick-ups, props and party decorations.
import { FLAG_RED, PALETTE, Scaled, dannebrog, text } from './lib.mjs';

// Every item is drawn at twice its size in the game: shapes are given in game pixels through
// Scaled, and the fine detail is added on frame.c in full-resolution pixels.

const { K, W } = PALETTE;

// ---------------------------------------------------------------- kiks 16x16
// Mads' favourite snack: a plain beige bone-shaped biscuit with two little holes.
const BISCUIT = 0xe6c690;
const BISCUIT_LIGHT = 0xf4dcae;
const BISCUIT_SHADE = 0xc49a62;

export const kiks = (() => {
  const frame = new Scaled(16, 16);
  const c = frame.c;
  // A bone: a bar between four round knobs, lit from the top left.
  c.rect(7, 11, 18, 10, BISCUIT);
  for (const [x, y] of [[5.5, 9.5], [5.5, 21.5], [26.5, 9.5], [26.5, 21.5]]) c.ellipse(x, y, 4.5, 4.5, BISCUIT);
  c.ellipse(4.5, 8.5, 2, 1.6, BISCUIT_LIGHT);
  c.ellipse(25.5, 8.5, 2, 1.6, BISCUIT_LIGHT);
  c.rect(8, 11, 16, 2, BISCUIT_LIGHT);
  c.rect(8, 19, 16, 2, BISCUIT_SHADE);
  c.ellipse(5.5, 23.5, 3, 1.6, BISCUIT_SHADE);
  c.ellipse(26.5, 23.5, 3, 1.6, BISCUIT_SHADE);
  // Two little holes and a few baked speckles.
  for (const x of [11, 19]) {
    c.rect(x, 15, 2, 2, 0x7a5a3a);
    c.set(x, 15, 0x5a3a20);
  }
  for (const [x, y] of [[15, 13], [22, 17], [9, 18], [16, 18]]) c.set(x, y, BISCUIT_SHADE);
  return frame.done();
})();

// ---------------------------------------------------------------- garnnoegle 16x16
export const garnnoegle = (() => {
  const frame = new Scaled(16, 16);
  frame.ellipse(7.5, 7.5, 6, 6, 0xe0457b);
  for (const [x0, y0, x1, y1] of [[3, 4, 10, 12], [5, 2, 13, 8], [2, 8, 8, 13], [6, 3, 12, 11]]) frame.line(x0, y0, x1, y1, 0.4, 0xff8fb4);
  frame.line(3, 10, 11, 3, 0.4, 0xb02a5c);
  // A loose strand.
  frame.line(12, 12, 14, 14, 0.4, 0xe0457b);
  frame.set(14, 13, 0xe0457b);
  return frame.done();
})();

// ---------------------------------------------------------------- gave 20x20
// A hidden birthday present: red paper with a white ribbon, like the flag.
export const gave = (() => {
  const frame = new Scaled(20, 20);
  frame.rect(2, 8, 16, 10, FLAG_RED);
  frame.rect(1, 6, 18, 3, 0xe0283f);
  frame.rect(14, 9, 4, 9, 0xa00c24);
  frame.rect(8, 6, 3, 12, W);
  frame.rect(1, 9, 18, 1, 0xa00c24);
  // Bow.
  frame.ellipse(6.5, 4, 3, 2, W);
  frame.ellipse(12.5, 4, 3, 2, W);
  frame.rect(8, 3, 3, 3, PALETTE.s);
  frame.set(6, 4, PALETTE.s);
  frame.set(13, 4, PALETTE.s);
  frame.set(4, 11, 0xff6a7a);
  return frame.done();
})();

// ---------------------------------------------------------------- bark 20x20
// A white "WUF" wave, facing right.
const WUF = [
  'W...W.W..W.WWW',
  'W...W.W..W.W..',
  'W.W.W.W..W.WW.',
  'WW.WW.W..W.W..',
  'W...W..WW..W..',
];

export const bark = (() => {
  const frame = new Scaled(20, 20);
  frame.stamp(WUF, 1, 8);
  // Sound waves spreading to the right.
  for (const [radius, reach] of [[5, 0.7], [8, 0.9]]) {
    for (let a = -reach; a <= reach; a += 0.03) {
      frame.set(Math.round(radius * Math.cos(a)) + 10, Math.round(radius * 1.2 * Math.sin(a)) + 10, W);
    }
  }
  return frame.done();
})();

// ---------------------------------------------------------------- snuse-pil 24x24
// The sniff arrow: a fat yellow arrow pointing right, with a paw print on it.
export const snusePil = (() => {
  const frame = new Scaled(24, 24);
  frame.rect(2, 8, 11, 8, PALETTE.Y);
  frame.poly([[12, 2], [23, 12], [12, 22]], PALETTE.Y);
  frame.rect(2, 14, 11, 2, PALETTE.y);
  frame.poly([[12, 20], [21, 12], [23, 12], [12, 22]], PALETTE.y);
  frame.rect(3, 9, 9, 1, PALETTE.Q);
  // Paw print: a pad and four round toes.
  const c = frame.c;
  c.ellipse(15.5, 26, 4.5, 3.5, PALETTE.n);
  for (const [x, y] of [[9.5, 20.5], [13, 17.5], [18, 17.5], [21.5, 20.5]]) c.ellipse(x, y, 1.8, 2.2, PALETTE.n);
  c.rect(6, 18, 18, 1, PALETTE.Q);
  return frame.done();
})();

// ---------------------------------------------------------------- power-ups 24x24
function badge(draw) {
  const frame = new Scaled(24, 24);
  frame.ellipse(11.5, 11.5, 11, 11, 0xfff4c8);
  frame.ellipse(11.5, 11.5, 10, 10, 0xffffff);
  draw(frame);
  return frame.done();
}

// A slice of birthday layer cake with a little flag on top.
export const powerupLagkage = badge((frame) => {
  frame.poly([[4, 10], [19, 8], [19, 18], [4, 18]], 0xfff2e0);
  frame.rect(4, 12, 15, 2, 0xe8434f); // jam
  frame.rect(4, 15, 15, 1, 0xf4c27a); // custard
  frame.rect(4, 17, 15, 2, 0xd9a35a); // sponge base
  frame.poly([[4, 10], [19, 8], [19, 9], [4, 11]], 0xffffff);
  frame.ellipse(12, 8, 2, 1.6, FLAG_RED); // strawberry
  frame.set(12, 7, PALETTE.G);
  frame.rect(16, 2, 1, 7, PALETTE.N);
  dannebrog(frame, 17, 2, 5, 4);
});

// A tin of baked beans.
export const powerupBoenner = badge((frame) => {
  frame.rect(6, 5, 12, 15, 0xc4ccd8);
  frame.rect(6, 5, 12, 2, 0xe4e9f1);
  frame.rect(6, 18, 12, 2, 0x9aa3b4);
  frame.rect(6, 8, 12, 9, PALETTE.G);
  frame.rect(14, 8, 4, 9, PALETTE.g);
  for (const [x, y] of [[8, 11], [10, 13], [12, 11], [9, 14], [13, 14], [11, 10]]) frame.ellipse(x, y, 1.2, 1, 0xd9741a);
  const c = frame.c;
  for (const [x, y] of [[16, 21], [20, 25], [24, 21], [18, 27], [26, 27]]) c.set(x, y, 0xffc48a);
  c.rect(13, 12, 2, 22, 0xe4e9f1); // shine on the tin
  c.rect(14, 15, 20, 1, 0xa6e05a);
});

// ---------------------------------------------------------------- checkpoint 24x48
// A white flagpole with a gold knob. Frame 0: flag down at the foot. Frame 1: Dannebrog up.
function checkpoint(raised) {
  const frame = new Scaled(24, 48);
  frame.rect(4, 4, 2, 42, W);
  frame.rect(5, 4, 1, 42, PALETTE.s);
  frame.ellipse(4.5, 3, 2, 2, PALETTE.Z);
  frame.rect(1, 44, 8, 3, 0x8b93a5);
  frame.rect(1, 44, 8, 1, 0xb4bccb);
  if (raised) {
    dannebrog(frame, 6, 5, 16, 11);
    // A little wave along the free end.
    frame.rect(21, 5, 1, 1, -1);
    frame.rect(21, 15, 1, 1, -1);
    frame.rect(20, 15, 1, 1, FLAG_RED);
  } else {
    // Folded flag tied at the foot of the pole.
    frame.rect(6, 34, 5, 9, FLAG_RED);
    frame.rect(6, 37, 5, 1, W);
    frame.rect(8, 34, 1, 9, W);
  }
  return frame.done();
}

export const checkpointFrames = [checkpoint(false), checkpoint(true)];

// ---------------------------------------------------------------- bounce 64x16
// A round garden trampoline seen from the side. Frame 1 squashed.
function trampoline(squash) {
  const frame = new Scaled(64, 16);
  const matY = 4 + squash;
  for (const x of [8, 31, 54]) frame.rect(x, 7, 2, 8, 0x5a6175);
  frame.rect(2, 6, 60, 3, PALETTE.U);
  frame.rect(2, 6, 60, 1, PALETTE.C);
  frame.rect(2, 8, 60, 1, PALETTE.u);
  // Red and white pad around the rim, the birthday colours.
  for (let x = 2; x < 62; x += 8) frame.rect(x, 5, 4, 3, FLAG_RED);
  for (let x = 6; x < 62; x += 8) frame.rect(x, 5, 4, 3, W);
  // The mat sags when squashed.
  frame.rect(6, matY, 52, 1, 0x2d2d36);
  if (squash) frame.rect(14, matY + 1, 36, 1, 0x2d2d36);
  return frame.done();
}

export const bounceFrames = [trampoline(0), trampoline(3)];

// ---------------------------------------------------------------- goal 32x64
// A signpost saying HJEM, with an arrow and a Dannebrog pennant.
export const goal = (() => {
  const frame = new Scaled(32, 64);
  frame.rect(14, 8, 4, 54, PALETTE.N);
  frame.rect(14, 8, 1, 54, PALETTE.T);
  frame.rect(10, 60, 12, 3, PALETTE.n);
  // Pennant.
  frame.rect(17, 1, 1, 8, PALETTE.s);
  dannebrog(frame, 18, 1, 11, 7);
  // Arrow sign.
  frame.poly([[1, 16], [25, 16], [31, 23], [25, 30], [1, 30]], 0xfff4c8);
  frame.rect(1, 28, 24, 2, 0xe0cfa0);
  text(frame, 'hjem', 4, 19, 1, PALETTE.u);
  // A little house picture on a second board.
  frame.rect(6, 36, 20, 14, 0xfff4c8);
  frame.rect(10, 42, 12, 6, 0x5a5a62);
  frame.rect(9, 41, 14, 1, 0x2d2d36);
  frame.rect(12, 44, 2, 4, 0x2d2d36);
  frame.rect(16, 44, 5, 4, 0x2d2d36);
  for (const [x, y] of [[8, 39], [24, 39]]) frame.ellipse(x, y, 1.5, 1.5, FLAG_RED);
  return frame.done();
})();

// ---------------------------------------------------------------- moving-platform 96x16
// A floating wooden raft-like plank with red and white bunting along its edge.
export const movingPlatform = (() => {
  const frame = new Scaled(96, 16);
  frame.rect(1, 1, 94, 8, PALETTE.T);
  frame.rect(1, 1, 94, 2, 0xdcae74);
  frame.rect(1, 8, 94, 1, PALETTE.t);
  for (let x = 1; x < 95; x += 16) {
    frame.rect(x, 1, 1, 8, PALETTE.t);
    frame.set(x + 3, 4, PALETTE.n);
    frame.set(x + 12, 4, PALETTE.n);
  }
  for (let x = 2; x < 94; x += 8) {
    const color = (x / 8) % 2 < 1 ? FLAG_RED : W;
    frame.poly([[x, 9], [x + 6, 9], [x + 3, 14]], color);
  }
  // Wood grain.
  const c = frame.c;
  for (const [x, y, length] of [[8, 8, 14], [40, 10, 18], [74, 7, 12], [104, 11, 16], [140, 8, 20], [168, 10, 12]]) c.rect(x, y, length, 1, 0xa4703f);
  for (let x = 2; x < 190; x += 32) c.rect(x + 2, 4, 1, 12, 0xe6bc86);
  return frame.done();
})();

// ---------------------------------------------------------------- party decorations
// flag-guirlande 128x24: a string of little Dannebrog flags sagging between two ends.
export const flagGuirlande = (() => {
  const frame = new Scaled(128, 24);
  const sag = (x) => 2 + Math.round(8 * Math.sin((x / 127) * Math.PI));
  for (let x = 0; x < 128; x++) frame.set(x, sag(x), 0x5a4a40);
  for (let x = 6; x < 124; x += 13) {
    const y = sag(x + 4) + 1;
    dannebrog(frame, x, y, 9, 7);
    frame.rect(x, y - 1, 9, 1, 0x5a4a40);
  }
  return frame.c;
})();

// dannebrog 24x48: a flag on a pole.
export const dannebrogPole = (() => {
  const frame = new Scaled(24, 48);
  frame.rect(2, 4, 2, 43, W);
  frame.rect(3, 4, 1, 43, PALETTE.s);
  frame.ellipse(2.5, 3, 2, 2, PALETTE.Z);
  dannebrog(frame, 4, 5, 18, 13);
  // Wave: notch the flag's edges.
  for (const [x, y] of [[10, 5], [11, 5], [16, 17], [17, 17], [21, 5]]) frame.set(x, y, -1);
  for (const [x, y] of [[10, 18], [11, 18], [21, 18]]) frame.set(x, y, FLAG_RED);
  return frame.done();
})();

// ballon 16x24
export const ballon = (() => {
  const frame = new Scaled(16, 24);
  frame.ellipse(7.5, 7.5, 6, 7, 0xe8303f);
  frame.ellipse(5, 4.5, 1.5, 2, 0xff8a94);
  frame.set(4, 3, W);
  frame.rect(7, 14, 2, 2, 0xb81c2c);
  for (let y = 16; y < 23; y++) frame.set(8 + (y % 4 < 2 ? 0 : 1), y, 0x5a5a62);
  return frame.done();
})();

// lagkage-stor 48x40: a big birthday layer cake with Danish flags, candles and strawberries.
export const lagkageStor = (() => {
  const frame = new Scaled(48, 40);
  // Plate.
  frame.ellipse(23.5, 36, 22, 2.5, 0xe4e9f1);
  frame.rect(2, 36, 44, 1, 0xb4bccb);
  // Cake layers.
  frame.rect(5, 18, 38, 17, 0xfff2e0);
  frame.rect(5, 23, 38, 2, 0xe8434f);
  frame.rect(5, 29, 38, 2, 0xf4c27a);
  frame.rect(5, 33, 38, 2, 0xd9a35a);
  frame.rect(36, 18, 7, 17, 0xf0dcc4);
  // Cream top with dollops.
  frame.rect(4, 16, 40, 3, W);
  for (let x = 6; x < 43; x += 5) frame.ellipse(x, 16, 2, 1.5, W);
  for (let x = 8; x < 42; x += 8) frame.ellipse(x, 14, 1.8, 1.8, FLAG_RED);
  // Cream piping along the layers, and shine on the strawberries.
  const c = frame.c;
  for (let x = 12; x < 72; x += 6) c.ellipse(x + 0.5, 46.5, 1.5, 1.5, 0xffffff);
  for (let x = 8; x < 42; x += 8) c.set(x * 2, 27, 0xffb0b8);
  // Candles.
  for (const x of [15, 23, 31]) {
    frame.rect(x, 7, 2, 7, x === 23 ? PALETTE.U : PALETTE.Y);
    frame.rect(x, 9, 2, 1, W);
    frame.rect(x, 4, 2, 2, PALETTE.O);
    frame.set(x, 3, PALETTE.Y);
  }
  // Flags on sticks at each end.
  for (const x of [7, 38]) {
    frame.rect(x, 2, 1, 13, PALETTE.N);
    dannebrog(frame, x + 1, 2, 7, 5);
  }
  return frame.done();
})();

// bil 96x40: the family's white car from the side. No number plate.
export const bil = (() => {
  const frame = new Scaled(96, 40);
  const white = 0xf8f8fa;
  const shade = 0xd6dbe6;
  // Body: a low, smooth hatch.
  frame.poly([[3, 24], [8, 18], [30, 15], [40, 6], [62, 5], [76, 14], [90, 17], [94, 23], [94, 31], [3, 31]], white);
  frame.rect(3, 28, 91, 3, shade);
  // Black glass roof and windows.
  frame.poly([[34, 15], [42, 8], [61, 7], [72, 15]], 0x2d2d36);
  frame.rect(53, 8, 2, 7, white); // pillar
  frame.rect(44, 9, 6, 1, 0x5a6175);
  // Door lines and handles.
  frame.rect(53, 16, 1, 12, shade);
  frame.rect(34, 16, 1, 11, shade);
  frame.rect(44, 19, 4, 1, 0x9aa3b4);
  frame.rect(62, 19, 4, 1, 0x9aa3b4);
  // Lights.
  frame.rect(89, 19, 4, 2, 0xfff0a0);
  frame.rect(3, 21, 3, 3, 0xe8303f);
  // Wheels with five-spoke rims.
  const c = frame.c;
  for (const x of [20, 76]) {
    frame.ellipse(x, 31, 7, 7, white);
    frame.ellipse(x, 32, 6, 6, 0x2d2d36);
    frame.ellipse(x, 32, 3.8, 3.8, 0xb4bccb);
    const cx = x * 2 + 0.5;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      c.line(cx, 64.5, cx + Math.cos(a) * 6, 64.5 + Math.sin(a) * 6, 0.7, 0x5a6175);
    }
    c.ellipse(cx, 64.5, 1.6, 1.6, 0x2d2d36);
  }
  // Window shine, a wing mirror and a crease along the side.
  c.line(88, 26, 96, 18, 0.6, 0x5a6175);
  c.line(124, 28, 132, 18, 0.6, 0x5a6175);
  c.rect(140, 28, 6, 4, 0x2d2d36);
  c.rect(10, 44, 176, 1, 0xe4e9f1);
  return frame.done();
})();
