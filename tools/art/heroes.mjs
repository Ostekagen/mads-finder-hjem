// Mads and his family, built from parts so every frame stays on model.
// Everything is drawn at full resolution: Mads is 56x56, shown at half size in the game.
import { Canvas, PALETTE } from './lib.mjs';

// ---------------------------------------------------------------- mads 56x56
// A red-fawn French bulldog seen from the side, facing right: a big square head with a flat,
// pushed-in face, a black mask over the muzzle and round the eye, forehead wrinkles, huge
// upright bat ears, short legs, a white chest, a black harness and a little party hat.
const COAT = { B: PALETTE.B, b: PALETTE.b, E: PALETTE.E };
const HARNESS = 0x24232b;
const HARNESS_LIGHT = 0x4a4854;

// The ears, drawn above the skull so they can bounce on their own. Near ear on the left with
// its pink inside showing, far ear further forward and in shade.
const EARS = [
  '..qqqq......qqqq.........',
  '.qBBBBq....qbbbbq........',
  '.qBPPBBq..qbbbbbbq.......',
  'qBPPPPBq..qbbbbbbq.......',
  'qBPPPPPBq.qbbbbbbbq......',
  'qBPPpPPBq.qbbBbbbbq......',
  'qBPPpPPBq.qbbBbbbbq......',
  'qBPPpPPBq.qbbBbbbBq......',
  'qBPPpPPBq.qbBBbbbBq......',
  'qBBPpPPBq.qbBBbbBBq......',
  '.qBPPPBBBqBBBBbbBBB......',
  '.qBBPPBBBBBBBBBBBBB......',
];

// The skull and face: a flat face whose muzzle sticks out only a few pixels past the brow.
const SKULL = [
  '..BBBBBBBBBBBBBBBBB......',
  '.BBBBBBBEEEEEEEEBBBB.....',
  '.BBBBBBEEEEEbbbbEEBBB....',
  'BBBBBBBBEEEbEEEEbbBBBB...',
  'BBBBBBBBBBEEbbbbEEBBBH...',
  'BBBBBBBBBBBBBBBBBHHHHHH..',
  'BBBBBBBBBBBBBBBBHHheeHHkk',
  'BBBBBBBBBBBBBBBHHeWkeHkkk',
  'BBBBBBBBBBBBBBBHHekkeHHkk',
  'BBBBBBBBBBBBBBBBHHeeHHHHH',
  'bBBBBBBBBBBBBBBBBHHHHHhHH',
  'bBBBBBBBBBBBBBBBBBHHHhHHH',
  'bBBBBBBBBBBBBBBBBBHHHHHHH',
  'bbBBBBBBBBBBBBBBBBBHkkkkH',
  '.bBBBBBBBBBBBBBBBBBBHHHH.',
  '.bbBBBBBBBBBBBBBBBBBWHH..',
  '..bbbBBBBBBBBBBBBBBWW....',
  '....bbbbbbbbbbbbbbbb.....',
];

// Barking: the jaw drops open, showing teeth and a pink tongue.
const SKULL_BARK = SKULL.map((row, index) => [
  null, null, null, null, null, null, null, null, null, null, null, null,
  'bBBBBBBBBBBBBBBBBBHHHkkkk',
  'bbBBBBBBBBBBBBBBBBHHkWRWR',
  '.bBBBBBBBBBBBBBBBBBHkRRR.',
  '.bbBBBBBBBBBBBBBBBBHkPPR.',
  '..bbbBBBBBBBBBBBBBBWHkkk.',
  '....bbbbbbbbbbbbbbbbbb...',
][index] ?? row);

// Falling: the eye goes round with surprise.
const SKULL_FALL = SKULL.map((row, index) => [
  null, null, null, null, null, null,
  'BBBBBBBBBBBBBBBBHHhWWHHkk',
  'BBBBBBBBBBBBBBBHHWekWHkkk',
  'BBBBBBBBBBBBBBBHHWkkWHHkk',
  'BBBBBBBBBBBBBBBBHHWWHHHHH',
][index] ?? row);

const HAT = [
  '...Y...',
  '..YQY..',
  '...Y...',
  '...R...',
  '..RRW..',
  '..WWR..',
  '.RRWWR.',
  '.WWRRW.',
  'RRWWRRW',
];

// Leg poses: [top x, foot offset, near]. Far legs first, so the near legs cover them.
const POSES = {
  stand: [[10, 0, false], [29, 0, false], [14, 0, true], [33, 0, true]],
  run1: [[9, -4, false], [29, 5, false], [13, -3, true], [33, 4, true]],
  run2: [[11, 1, false], [28, -1, false], [15, 2, true], [32, -2, true]],
  run3: [[9, -5, false], [30, 6, false], [13, -4, true], [34, 5, true]],
  run4: [[11, 3, false], [28, -3, false], [15, 2, true], [32, -2, true]],
  jump: [[9, -6, false], [30, 5, false], [13, -6, true], [34, 6, true]],
  fall: [[10, -2, false], [29, 2, false], [14, -1, true], [33, 2, true]],
};

function leg(frame, x, top, dx, length, near) {
  const color = near ? PALETTE.B : PALETTE.b;
  for (let t = 0; t < length; t++) {
    const px = x + Math.round((dx * t) / Math.max(1, length - 1));
    frame.rect(px, top + t, 5, 1, color);
    if (near) frame.set(px, top + t, PALETTE.E);
  }
  const footX = x + dx;
  const footY = top + length - 2;
  frame.rect(footX, footY, 6, 2, near ? PALETTE.E : PALETTE.b);
  frame.set(footX + 5, footY + 1, near ? PALETTE.b : PALETTE.q);
  frame.set(footX + 3, footY + 1, near ? PALETTE.b : PALETTE.q);
}

function body(frame, bob) {
  const y = 35 + bob;
  // Little stub of a tail.
  frame.ellipse(7.5, y - 6, 2, 2, PALETTE.b);
  // Barrel body with a broad chest, lit from above.
  frame.ellipse(21.5, y, 14, 8.5, PALETTE.B);
  frame.ellipse(32, y - 1, 7, 8.5, PALETTE.B);
  frame.ellipse(19.5, y - 5, 10, 2.5, PALETTE.E);
  frame.ellipse(21, y + 6, 11, 2.5, PALETTE.b);
  // Haunch over the back leg.
  frame.ellipse(14.5, y + 1, 5.5, 5.5, PALETTE.B);
  frame.ellipse(13.5, y - 1, 3, 2.5, PALETTE.E);
  // Neck, under the head.
  frame.ellipse(34, y - 8, 7, 6, PALETTE.B);
  // Broad white chest.
  frame.ellipse(37, y + 1, 4.5, 6.5, PALETTE.W);
  frame.ellipse(35.5, y + 5, 3, 3, PALETTE.W);
  frame.rect(39, y - 2, 1, 5, PALETTE.s);
  // Black harness: a band round the chest and a strap across the front, with a ring on top.
  frame.poly([[25, y - 9], [28, y - 9], [29, y + 8], [26, y + 8]], HARNESS);
  frame.rect(26, y - 8, 1, 15, HARNESS_LIGHT);
  frame.poly([[28, y - 4], [39, y - 1], [39, y + 2], [28, y - 1]], HARNESS);
  frame.rect(30, y - 3, 7, 1, HARNESS_LIGHT);
  frame.ellipse(27, y - 10.5, 1.8, 1.8, PALETTE.Z);
  frame.set(27, y - 11, PALETTE.Q);
}

function mads({ pose, bob = 0, skull = SKULL, legTop = 41, feet = 52, earDy = 0, headDy = 0 }) {
  const frame = new Canvas(56, 56);
  const legs = POSES[pose];
  const drawLeg = ([x, dx, near]) => leg(frame, x, legTop + bob, dx, feet - (legTop + bob), near);
  legs.filter(([, , near]) => !near).forEach(drawLeg);
  body(frame, bob);
  legs.filter(([, , near]) => near).forEach(drawLeg);
  const headX = 30;
  const headY = 1 + bob + headDy;
  frame.stamp(EARS, headX, headY + earDy);
  if (earDy < 0) frame.stamp(EARS.slice(-1), headX, headY + EARS.length - 1);
  frame.stamp(skull, headX, headY + EARS.length);
  frame.stamp(HAT, headX + 7, headY + EARS.length - HAT.length + 1);
  return frame.outline();
}

export const madsFrames = [
  mads({ pose: 'stand' }), // 0 idle
  mads({ pose: 'run1', bob: 0, earDy: 0 }), // 1-4 run, ears bouncing a beat behind the body
  mads({ pose: 'run2', bob: -2, earDy: 1 }),
  mads({ pose: 'run3', bob: 0, earDy: -1 }),
  mads({ pose: 'run4', bob: -2, earDy: 1 }),
  mads({ pose: 'jump', bob: -2, feet: 49, earDy: 1 }), // 5 jump, legs tucked
  mads({ pose: 'fall', skull: SKULL_FALL, earDy: -1, feet: 51 }), // 6 fall
  mads({ pose: 'stand', skull: SKULL_BARK, headDy: -1 }), // 7 bark
];

// ---------------------------------------------------------------- the family
// Simple, friendly, front-facing helpers. Every face is built around one centre line, so the
// eyes sit level and the two halves mirror; only William's side-swept fringe breaks it.
const SKIN = 0xf6c8a4;
const SKIN_SHADE = 0xe0a682;
const SKIN_LIGHT = 0xffdcc0;
const CHEEK = 0xf0a0a0;
const EYE = 0x2a2035;
const MOUTH = 0xa82a3a;
const W = 48;
const L = 23; // the left of the two centre columns; L + 1 mirrors it

// Draws a pixel and its mirror image across the centre line.
function mirror(frame, x, y, width, height, color) {
  frame.rect(x, y, width, height, color);
  frame.rect(2 * L + 1 - x - width + 1, y, width, height, color);
}

function face(frame, top, { open = false, wink = false, brow = PALETTE.j } = {}) {
  // Head: a rounded square with a soft chin, and ears.
  frame.rect(L - 9, top + 3, 20, 14, SKIN);
  frame.ellipse(L + 0.5, top + 15, 9.5, 7, SKIN);
  frame.ellipse(L + 0.5, top + 6, 10, 6, SKIN);
  mirror(frame, L - 11, top + 9, 2, 5, SKIN);
  mirror(frame, L - 11, top + 10, 1, 3, SKIN_SHADE);
  // Soft shade down the right of the face, as if lit from the left.
  frame.rect(L + 9, top + 6, 2, 11, SKIN_SHADE);
  frame.rect(L + 5, top + 21, 4, 1, SKIN_SHADE);
  const eyeY = top + 10;
  // Eyes: two dark ovals on one row with a white glint each, and brows above.
  mirror(frame, L - 5, eyeY, 3, 3, EYE);
  frame.set(L - 4, eyeY, PALETTE.W);
  frame.set(L + 5, eyeY, PALETTE.W);
  if (wink) {
    frame.rect(L + 4, eyeY, 3, 3, SKIN);
    frame.rect(L + 4, eyeY + 1, 3, 1, EYE);
  }
  mirror(frame, L - 6, eyeY - 3, 4, 1, brow);
  // Nose, cheeks and mouth.
  frame.rect(L, eyeY + 5, 2, 1, SKIN_SHADE);
  mirror(frame, L - 7, eyeY + 5, 2, 1, CHEEK);
  if (open) {
    mirror(frame, L - 2, eyeY + 7, 3, 3, MOUTH);
    mirror(frame, L - 2, eyeY + 7, 3, 1, PALETTE.W);
    mirror(frame, L - 1, eyeY + 9, 2, 1, PALETTE.P);
  } else {
    mirror(frame, L - 2, eyeY + 8, 3, 1, MOUTH);
    mirror(frame, L - 3, eyeY + 7, 1, 1, MOUTH);
  }
}

// Hair: drawn after the face. top is the top of the head.
const HAIR = {
  // William: short blond hair with a fringe swept across to his left (our right).
  william(frame, top, hair, shade, light) {
    frame.ellipse(L + 0.5, top + 4, 11, 5.5, hair);
    frame.rect(L - 11, top + 4, 23, 4, hair);
    mirror(frame, L - 11, top + 7, 2, 4, hair);
    frame.poly([[L - 9, top + 6], [L + 12, top + 6], [L + 12, top + 10], [L + 6, top + 9], [L - 2, top + 8]], hair);
    for (const [x0, x1] of [[L - 6, L + 8], [L - 2, L + 10]]) frame.line(x0, top + 3, x1, top + 7, 0.5, shade);
    frame.line(L - 7, top + 1, L + 2, top + 1, 0.5, light);
    frame.rect(L + 10, top + 8, 2, 2, shade);
  },
  // Frederik: blond hair with a short straight fringe.
  frederik(frame, top, hair, shade, light) {
    frame.ellipse(L + 0.5, top + 4.5, 11, 6, hair);
    frame.rect(L - 11, top + 4, 24, 4, hair);
    mirror(frame, L - 11, top + 7, 2, 4, hair);
    for (let x = L - 8; x <= L + 8; x += 3) frame.rect(x, top + 8, 2, 1, hair);
    mirror(frame, L - 6, top + 3, 1, 4, shade);
    mirror(frame, L - 1, top + 3, 1, 4, shade);
    mirror(frame, L - 5, top, 4, 1, light);
  },
  // Far: short blond hair, short at the sides, a little longer on top.
  far(frame, top, hair, shade, light) {
    frame.ellipse(L + 0.5, top + 3.5, 10.5, 5, hair);
    mirror(frame, L - 10, top + 4, 3, 4, hair);
    mirror(frame, L - 10, top + 7, 1, 3, shade);
    for (let x = L - 7; x <= L + 6; x += 3) frame.rect(x, top - 1, 2, 1, hair);
    mirror(frame, L - 5, top + 1, 4, 1, light);
    frame.rect(L - 8, top + 6, 18, 1, shade);
  },
  // Mor: long, straight blonde hair with a middle parting, down over her shoulders.
  mor(frame, top, hair, shade, light) {
    frame.ellipse(L + 0.5, top + 4, 11.5, 6, hair);
    mirror(frame, L - 12, top + 4, 4, 30, hair);
    mirror(frame, L - 12, top + 34, 3, 2, hair);
    mirror(frame, L - 10, top + 6, 1, 26, shade);
    frame.poly([[L - 9, top + 5], [L + 1, top + 2], [L + 1, top + 4], [L - 7, top + 10]], hair);
    frame.poly([[L, top + 2], [L + 10, top + 5], [L + 8, top + 10], [L, top + 4]], hair);
    frame.rect(L, top + 1, 2, 3, shade);
    mirror(frame, L - 6, top, 4, 1, light);
  },
};

// Long hair is partly behind the body, so Mor's is drawn twice: behind and over the face.
function hairBack(frame, top, hair, shade) {
  mirror(frame, L - 12, top + 8, 5, 30, hair);
  mirror(frame, L - 12, top + 34, 4, 3, shade);
}

const ARM_POSES = {
  idle: { left: [-2, 1], right: [2, 1] },
  cheer1: { left: [-6, -12], right: [6, -12] },
  cheer2: { left: [-8, -14], right: [8, -14] },
  throw: { left: [-2, 1], right: [9, -12] },
  thumbs1: { left: [-2, 1], right: [6, -10] },
  thumbs2: { left: [-6, -10], right: [6, -10] },
};

function person(look, pose) {
  const { height, torso, hairStyle, top, topShade, topLight, sleeves = top, bottom, bottomShade, shoes, shoeLight,
    coatLength = 0, quilted = false, collar, shortSleeves = false } = look;
  const frame = new Canvas(W, height);
  const hop = pose === 'cheer2' ? -2 : 0;
  const headTop = 4 + hop;
  const torsoY = headTop + 24;
  const hipY = torsoY + torso;
  const feet = height - 2;
  const hair = PALETTE.J;
  const hairShade = PALETTE.j;
  const hairLight = PALETTE.Q;

  if (hairStyle === 'mor') hairBack(frame, headTop, hair, hairShade);

  // Legs with a gap between them, and shoes. A hop lifts the feet off the ground.
  const legBottom = feet - 3 + hop;
  frame.rect(L - 8, hipY, 8, legBottom - hipY, bottom);
  frame.rect(L + 2, hipY, 8, legBottom - hipY, bottom);
  frame.rect(L - 8, hipY, 2, legBottom - hipY, bottomShade);
  frame.rect(L + 8, hipY, 2, legBottom - hipY, bottomShade);
  frame.rect(L - 8, hipY, 18, 3, bottom);
  for (const x of [L - 9, L + 2]) {
    frame.rect(x, legBottom, 9, 3, shoes);
    frame.rect(x + 1, legBottom, 4, 1, shoeLight);
    frame.rect(x, legBottom + 2, 9, 1, PALETTE.S);
  }

  // Torso: shoulders a little rounded, a coat may hang below the hips.
  frame.rect(L - 9, torsoY + 1, 20, torso - 1 + coatLength, top);
  frame.rect(L - 8, torsoY, 18, 1, top);
  frame.rect(L + 7, torsoY + 2, 4, torso - 2 + coatLength, topShade);
  frame.rect(L - 9, torsoY + 2, 2, torso - 2 + coatLength, topLight);
  if (coatLength) frame.rect(L, hipY, 2, coatLength, topShade);
  if (quilted) {
    for (let y = torsoY + 5; y < hipY + coatLength - 1; y += 5) frame.rect(L - 9, y, 20, 1, topShade);
    frame.rect(L, torsoY + 2, 2, torso + coatLength - 3, 0x9aa6c4); // zip
  }
  // Neck and collar.
  frame.rect(L - 2, torsoY - 2, 6, 3, SKIN_SHADE);
  if (collar) {
    frame.rect(L - 4, torsoY - 2, 10, 4, collar);
    frame.rect(L - 4, torsoY + 1, 10, 1, mixDark(collar));
  } else {
    frame.rect(L - 3, torsoY, 8, 2, SKIN_SHADE);
    frame.rect(L - 4, torsoY, 10, 1, topShade);
  }

  // Arms from the shoulders to the hands. Short sleeves show skin below the elbow.
  const { left, right } = ARM_POSES[pose === 'cheer2' && look.thumbs ? 'thumbs2' : pose];
  const hands = [];
  for (const [side, [dx, dy]] of [[-1, left], [1, right]]) {
    const sx = side < 0 ? L - 11 : L + 12;
    const sy = torsoY + 3;
    const hx = sx + dx;
    const hy = dy > 0 ? hipY - 2 + dy : torsoY + dy;
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const color = shortSleeves && t > 0.35 ? SKIN : sleeves;
      frame.ellipse(sx + (hx - sx) * t, sy + (hy - sy) * t, 2, 2, color);
    }
    frame.ellipse(hx, hy + (dy > 0 ? 2 : -2), 2.5, 2.5, SKIN);
    hands.push([Math.round(hx), Math.round(hy + (dy > 0 ? 2 : -2))]);
  }
  return { frame, headTop, hands, hair, hairShade, hairLight };
}

function mixDark(color) {
  return ((color >> 1) & 0x7f7f7f) + 0x101010;
}

function family(look, poses) {
  return poses.map((pose) => {
    const { frame, headTop, hands, hair, hairShade, hairLight } = person(look, pose);
    face(frame, headTop, { open: pose !== 'idle', wink: look.thumbs && pose === 'thumbs1' });
    HAIR[look.hairStyle](frame, headTop, hair, hairShade, hairLight);
    if (pose === 'throw') {
      // A bone biscuit in the raised hand.
      const [hx, hy] = hands[1];
      frame.rect(hx - 3, hy - 5, 7, 2, 0xe2c08a);
      for (const x of [hx - 4, hx + 4]) frame.rect(x, hy - 6, 2, 4, 0xe2c08a);
      frame.rect(hx - 3, hy - 4, 7, 1, 0xc49a62);
    }
    if (look.thumbs && pose !== 'idle') {
      // Thumbs up on each raised hand.
      for (const [hx, hy] of hands) if (hy < headTop + 24) frame.rect(hx - 1, hy - 5, 2, 4, SKIN);
    }
    return frame.outline();
  });
}

const NAVY = { top: PALETTE.I, topShade: PALETTE.i, topLight: 0x34488a, bottom: PALETTE.I, bottomShade: PALETTE.i };
const SNEAKERS = { shoes: 0xf4f4f4, shoeLight: 0xffffff };

export const williamFrames = family(
  { height: 96, torso: 30, hairStyle: 'william', ...NAVY, shortSleeves: true, ...SNEAKERS },
  ['idle', 'cheer1', 'cheer2', 'throw'],
);

export const frederikFrames = family(
  { height: 80, torso: 22, hairStyle: 'frederik', thumbs: true, ...NAVY, ...SNEAKERS },
  ['idle', 'thumbs1', 'cheer2'],
);

export const morFrames = family(
  {
    height: 96, torso: 28, hairStyle: 'mor', top: PALETTE.m, topShade: 0x1c1c24, topLight: 0x44444f,
    bottom: 0x3a3a44, bottomShade: 0x2d2d36, coatLength: 12, shoes: 0x1f1f26, shoeLight: 0x44444f,
  },
  ['idle', 'cheer1', 'cheer2'],
);

export const farFrames = family(
  {
    height: 104, torso: 34, hairStyle: 'far', top: 0x22305c, topShade: 0x18213f, topLight: 0x34457a,
    bottom: PALETTE.l, bottomShade: 0x5f6a55, quilted: true, collar: 0x7f8a7a, shoes: 0x3a3a40, shoeLight: 0x5a5a62,
  },
  ['idle', 'cheer1', 'cheer2'],
);
