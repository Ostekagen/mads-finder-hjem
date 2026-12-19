// Mads and his family, built from parts so every frame stays on model.
import { Canvas, PALETTE } from './lib.mjs';

// ---------------------------------------------------------------- mads 28x28
// A red-fawn French bulldog seen from the side, facing right: huge bat ears, a black
// mask, a white chest, a black harness and a little Dannebrog-red party hat.
const HEAD = [
  '.bb......bb...',
  'bBBb....bBBb..',
  'bppBb..bBppBb.',
  'bpppB..bBpppb.',
  'bpppB..bBpppb.',
  '.bppBBBBBppb..',
  '.bBBBBBBBBBB..',
  '.bBBBBBBBBBBB.',
  'bBBBBBBBBHHBB.',
  'bBEBBBBBHKWHB.',
  'bBBBBBBBHKKHHH',
  'bBBBBBBBHHHHKK',
  '.bBBBBBBhHHHHH',
  '.bbBBBBBBHHHH.',
  '..bbbbbbbbbb..',
];

// The same head barking: mouth wide open.
const HEAD_BARK = HEAD.map((row, index) => [
  null, null, null, null, null, null, null, null,
  'bBBBBBBBBHHBBH',
  'bBEBBBBBHKWHHK',
  'bBBBBBBBHKKHHH',
  'bBBBBBBBHHHK..',
  '.bBBBBBBhHKR..',
  '.bbBBBBBBHHPR.',
  '..bbbbbbbbbHH.',
][index] ?? row);

// Falling: the eye goes wide.
const HEAD_FALL = HEAD.map((row, index) => (index === 9 ? 'bBEBBBBBKWKHB.' : index === 10 ? 'bBBBBBBBKKKHHH' : row));

const BODY = [
  '.....bbbbbbbbb...',
  '.B.bBBBBBKKBBBBB.',
  '.bbBBBBBBKKBBBBBB',
  '..bBBBBBBKKBBBWWW',
  '..bBBBBBBKKBBWWWW',
  '..bBBBBBBKKKKWWWW',
  '...bbBBBBKKBBWWW.',
  '....bbbbbbbbbbb..',
];

const HAT = [
  '...YY',
  '..YQY',
  '..RY.',
  '..WW.',
  '.RRR.',
  '.WWW.',
  'RRRRR',
];

// Each leg: [top x, foot offset, near (true) or far]. Legs hang from the body's underside.
const POSES = {
  stand: [[4, 0, false], [7, 0, true], [14, 0, false], [17, 0, true]],
  run1: [[3, -2, false], [6, -2, true], [15, 2, false], [18, 2, true]],
  run2: [[5, 1, false], [8, 1, true], [13, -1, false], [16, -1, true]],
  run3: [[3, -3, false], [6, -2, true], [15, 3, false], [18, 2, true]],
  run4: [[5, 2, false], [8, 1, true], [13, -2, false], [16, -1, true]],
  jump: [[3, -3, false], [6, -3, true], [15, 3, false], [18, 3, true]],
  fall: [[4, -1, false], [7, 0, true], [14, 1, false], [17, 0, true]],
};

function leg(frame, x, dx, near, length) {
  const color = near ? PALETTE.B : PALETTE.b;
  for (let t = 0; t < length; t++) {
    const px = x + Math.round((dx * t) / Math.max(1, length - 1));
    frame.rect(px, 21 + t, 2, 1, color);
  }
  const footX = x + dx;
  frame.rect(footX, 21 + length - 1, 3, 1, near ? PALETTE.E : PALETTE.b);
}

function mads({ pose, bob = 0, head = HEAD, legLength = 5, headDy = 0 }) {
  const frame = new Canvas(28, 28);
  for (const [x, dx, near] of POSES[pose].filter(([, , near]) => !near)) leg(frame, x, dx, near, legLength);
  frame.stamp(BODY, 2, 13 + bob);
  for (const [x, dx, near] of POSES[pose].filter(([, , near]) => near)) leg(frame, x, dx, near, legLength);
  frame.stamp(head, 13, 2 + bob + headDy);
  frame.stamp(HAT, 17, 1 + bob + headDy);
  return frame.outline();
}

export const madsFrames = [
  mads({ pose: 'stand' }), // 0 idle
  mads({ pose: 'run1', bob: 0 }), // 1-4 run
  mads({ pose: 'run2', bob: -1 }),
  mads({ pose: 'run3', bob: 0 }),
  mads({ pose: 'run4', bob: -1 }),
  mads({ pose: 'jump', legLength: 4, bob: -1 }), // 5 jump
  mads({ pose: 'fall', head: HEAD_FALL, legLength: 5 }), // 6 fall
  mads({ pose: 'stand', head: HEAD_BARK, headDy: -1 }), // 7 bark
];

// ---------------------------------------------------------------- the family
// Simple, front-facing helpers. They are drawn from plain shapes so they read as the
// family's colours and hair, not as portraits.
const SKIN = 0xf6c8a4;
const SKIN_SHADE = 0xdca17e;

function person({
  height, headHeight = 12, torso, hair, hairColor = PALETTE.J, top, topShade, armColor = topShade,
  bottom, bottomShade, shoes = 0x2a2a33, shoeSole = shoes, coatLength = 0, quilted = false, collar, thumbs = false,
  shortSleeves = false,
}, pose) {
  const frame = new Canvas(24, height);
  const bob = pose === 'cheer2' ? -1 : 0;
  const cx = 12;
  const feet = height - 2;
  const headY = 2 + bob;
  const torsoY = headY + headHeight - 1;
  const hipY = torsoY + torso;
  const legLength = feet - hipY;

  // Long hair falls behind the shoulders.
  if (hair === 'long') frame.rect(cx - 7, headY + 3, 14, headHeight + 6, hairColor);

  // Legs and shoes, with a gap between the legs. A hop lifts the feet.
  frame.rect(cx - 4, hipY, 4, legLength - 1 + bob, bottom);
  frame.rect(cx, hipY, 4, legLength - 1 + bob, bottomShade);
  frame.rect(cx, hipY + 2, 1, legLength - 3 + bob, PALETTE.K);
  frame.rect(cx - 5, feet - 1 + bob, 5, 2, shoes);
  frame.rect(cx + 1, feet - 1 + bob, 5, 2, shoes);
  frame.rect(cx - 5, feet + bob, 5, 1, shoeSole);
  frame.rect(cx + 1, feet + bob, 5, 1, shoeSole);

  // Torso, with a coat that can hang lower than the hips.
  frame.rect(cx - 5, torsoY, 10, torso + coatLength, top);
  frame.rect(cx + 3, torsoY, 2, torso + coatLength, topShade);
  if (quilted) for (let y = torsoY + 3; y < hipY + coatLength; y += 3) frame.rect(cx - 5, y, 10, 1, topShade);
  if (quilted) frame.rect(cx, torsoY + 1, 1, torso + coatLength - 1, 0x9aa6c4); // zip
  if (collar) frame.rect(cx - 2, torsoY, 4, 2, collar);
  else frame.rect(cx - 2, torsoY, 4, 1, SKIN_SHADE); // neck

  // Arms: shoulder point plus the offset to the hand.
  const shoulderY = torsoY + 1;
  const down = torso - 3;
  const arms = {
    idle: [[cx - 7, shoulderY, 0, down], [cx + 5, shoulderY, 0, down]],
    cheer1: [[cx - 7, shoulderY, -2, -9], [cx + 5, shoulderY, 2, -9]],
    cheer2: [[cx - 7, shoulderY, -3, -10], [cx + 5, shoulderY, 3, -10]],
    throw: [[cx - 7, shoulderY, 0, down], [cx + 5, shoulderY, 5, -7]],
    thumbs1: [[cx - 7, shoulderY, 0, down], [cx + 5, shoulderY, 2, -8]],
    thumbs2: [[cx - 7, shoulderY, -2, -8], [cx + 5, shoulderY, 2, -8]],
  }[pose === 'cheer2' && thumbs ? 'thumbs2' : pose];
  const hands = [];
  for (const [sx, sy, dx, dy] of arms) {
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(sx + (dx * i) / steps);
      const y = Math.round(sy + (dy * i) / steps);
      frame.rect(x, y, 2, 2, shortSleeves && i > steps * 0.4 ? SKIN : armColor);
    }
    hands.push([Math.round(sx + dx), Math.round(sy + dy) + (dy < 0 ? -2 : 1)]);
  }
  for (const [hx, hy] of hands) frame.rect(hx, hy, 2, 2, SKIN);
  return { frame, headY, cx, hands };
}

// The head is drawn last, over raised arms.
function head(frame, { cx, headY, headHeight, hair, hairColor = PALETTE.J, hairShade = PALETTE.j, open = false }) {
  frame.rect(cx - 6, headY + 1, 12, headHeight - 2, SKIN);
  frame.rect(cx - 5, headY + headHeight - 1, 10, 1, SKIN);
  frame.rect(cx + 4, headY + 3, 2, headHeight - 5, SKIN_SHADE);
  // Hair: a cap on top with a fringe swept to one side.
  frame.rect(cx - 5, headY - 1, 10, 1, hairColor);
  frame.rect(cx - 6, headY, 12, 3, hairColor);
  frame.rect(cx - 7, headY + 1, 1, 3, hairColor);
  frame.rect(cx + 6, headY + 1, 1, 3, hairColor);
  frame.rect(cx, headY + 3, 6, 1, hairColor);
  frame.rect(cx + 3, headY + 4, 3, 1, hairColor);
  frame.rect(cx - 6, headY + 3, 2, 1, hairColor);
  frame.rect(cx - 3, headY, 5, 1, PALETTE.Q);
  frame.rect(cx - 6, headY + 2, 12, 1, hairShade);
  if (hair === 'long') {
    frame.rect(cx - 7, headY + 1, 2, headHeight + 5, hairColor);
    frame.rect(cx + 5, headY + 1, 2, headHeight + 5, hairShade);
    frame.rect(cx - 6, headY + 3, 3, 1, hairColor);
  }
  // Face.
  const eyeY = headY + 6;
  frame.rect(cx - 3, eyeY, 1, 2, PALETTE.K);
  frame.rect(cx + 2, eyeY, 1, 2, PALETTE.K);
  frame.rect(cx - 5, eyeY + 2, 2, 1, 0xf2a6a0);
  frame.rect(cx + 3, eyeY + 2, 2, 1, 0xf2a6a0);
  if (open) {
    frame.rect(cx - 1, eyeY + 3, 3, 2, PALETTE.r);
    frame.rect(cx - 1, eyeY + 3, 3, 1, PALETTE.W);
  } else {
    frame.rect(cx - 1, eyeY + 3, 3, 1, PALETTE.r);
    frame.set(cx - 2, eyeY + 2, PALETTE.r);
    frame.set(cx + 2, eyeY + 2, PALETTE.r);
  }
}

function family(look, poses) {
  return poses.map((pose) => {
    const { frame, headY, cx, hands } = person(look, pose);
    head(frame, { cx, headY, headHeight: look.headHeight ?? 12, hair: look.hair, hairColor: look.hairColor, open: pose !== 'idle' });
    if (pose === 'throw') {
      // A dog biscuit in the raised hand.
      const [hx, hy] = hands[1];
      frame.rect(hx - 1, hy - 2, 4, 2, 0xe2c08a);
      frame.set(hx - 2, hy - 2, 0xe2c08a);
      frame.set(hx + 3, hy - 1, 0xe2c08a);
    }
    if (look.thumbs && pose !== 'idle') {
      // Thumbs up: a thumb on each raised hand.
      for (const [hx, hy] of hands) if (hy < headY + 12) frame.rect(hx + 1, hy - 2, 1, 2, SKIN);
    }
    return frame.outline();
  });
}

const NAVY = { top: PALETTE.I, topShade: PALETTE.i, bottom: PALETTE.I, bottomShade: PALETTE.i };
const SNEAKERS = { shoes: 0xf4f4f4, shoeSole: 0x9a97ad };

export const williamFrames = family(
  { height: 48, torso: 14, hair: 'short', ...NAVY, armColor: PALETTE.I, shortSleeves: true, ...SNEAKERS },
  ['idle', 'cheer1', 'cheer2', 'throw'],
);

export const frederikFrames = family(
  { height: 40, torso: 10, headHeight: 12, hair: 'short', thumbs: true, ...NAVY, ...SNEAKERS },
  ['idle', 'thumbs1', 'cheer2'],
);

export const morFrames = family(
  {
    height: 48, torso: 14, hair: 'long', top: PALETTE.m, topShade: 0x1f1f26, bottom: 0x3a3a44, bottomShade: 0x2d2d36,
    coatLength: 6, shoes: 0x1f1f26,
  },
  ['idle', 'cheer1', 'cheer2'],
);

export const farFrames = family(
  {
    height: 52, torso: 16, hair: 'short', top: 0x22305c, topShade: 0x18213f, bottom: PALETTE.l, bottomShade: 0x5f6a55,
    quilted: true, collar: 0x7f8a7a, shoes: 0x3a3a40,
  },
  ['idle', 'cheer1', 'cheer2'],
);
