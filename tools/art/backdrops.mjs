// 640x360 backdrops, one per level theme plus the ending at home. Colours stay soft so the
// outlined sprites stand out, and every one carries a little birthday: flags, bunting, balloons.
import { bil } from './items.mjs';
import { Canvas, FLAG_RED, dannebrog, seededRandom, text, textWidth } from './lib.mjs';

const WIDTH = 640;
const HEIGHT = 360;

// ---------------------------------------------------------------- shared helpers
// Sky in flat bands with a dithered row between them, the classic 16-bit look.
function bandedSky(frame, colors, bandHeight, bottom = HEIGHT) {
  for (let y = 0; y < bottom; y++) {
    const band = Math.min(Math.floor(y / bandHeight), colors.length - 1);
    const next = Math.min(band + 1, colors.length - 1);
    const nearEdge = y % bandHeight >= bandHeight - 4;
    for (let x = 0; x < WIDTH; x++) frame.set(x, y, nearEdge && (x + y) % 2 === 0 ? colors[next] : colors[band]);
  }
}

function circle(frame, cx, cy, radius, color) {
  frame.ellipse(cx, cy, radius, radius, color);
}

// A puffy cloud: lumps on a flat base, with a shadow underneath.
function cloud(frame, x, y, size, color = 0xffffff, shade = 0xdcebf5) {
  const lumps = [[0, 0, 1], [1.1, -0.5, 1.3], [2.3, -0.1, 1.1], [3.3, 0.2, 0.8]];
  for (const [dx, dy, r] of lumps) circle(frame, x + dx * size, y + dy * size + 3, r * size, shade);
  for (const [dx, dy, r] of lumps) circle(frame, x + dx * size, y + dy * size, r * size, color);
  frame.rect(Math.round(x - size * 0.6), Math.round(y + size * 0.6), Math.round(size * 4.4), Math.round(size * 0.5) + 2, shade);
}

// A string of little Dannebrog flags sagging between two points.
function bunting(frame, x0, y0, x1, y1, sag, { spacing = 16, flagWidth = 9, flagHeight = 7, string = 0x6a5a50 } = {}) {
  const yAt = (x) => {
    const t = (x - x0) / (x1 - x0);
    return y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag;
  };
  for (let x = x0; x <= x1; x++) frame.set(x, Math.round(yAt(x)), string);
  for (let x = x0 + 6; x < x1 - flagWidth; x += spacing) dannebrog(frame, x, Math.round(yAt(x + flagWidth / 2)) + 1, flagWidth, flagHeight);
}

function balloon(frame, x, y, color, { string = 30, shine = 0xffffff } = {}) {
  for (let i = 0; i < string; i++) frame.set(x + (Math.floor(i / 3) % 2), y + 9 + i, 0x6a6a72);
  frame.ellipse(x, y, 6, 7.5, color);
  frame.rect(x - 1, y + 7, 3, 2, color);
  frame.rect(x - 3, y - 4, 2, 3, shine);
}

function flagpole(frame, x, groundY, height, flagWidth = 30) {
  frame.rect(x, groundY - height, 2, height, 0xf4f4f4);
  frame.rect(x + 1, groundY - height, 1, height, 0xc8c4d4);
  circle(frame, x + 1, groundY - height - 1, 2, 0xffc933);
  const flagHeight = Math.round(flagWidth * 0.7);
  dannebrog(frame, x + 2, groundY - height + 1, flagWidth, flagHeight);
  // A gentle wave: notch the top and bottom edges.
  for (let i = 0; i < flagWidth; i++) {
    if (Math.sin(i / 4) > 0.6) {
      frame.set(x + 2 + i, groundY - height + 1, -1);
      frame.set(x + 2 + i, groundY - height + flagHeight + 1, FLAG_RED);
    }
  }
}

// A white-trunked birch with a loose, airy crown.
function birch(frame, x, groundY, height, seed, leaf = 0x7aa860, leafLight = 0x9cc47a) {
  const random = seededRandom(seed);
  frame.rect(x, groundY - height, 3, height, 0xeae6de);
  for (let y = groundY - height; y < groundY; y += 5) frame.rect(x + (y % 2), y + Math.floor(random() * 3), 2, 1, 0x3a3a40);
  for (let i = 0; i < 26; i++) {
    const cy = groundY - height + random() * height * 0.75;
    const spread = 6 + (cy - (groundY - height)) * 0.25;
    const cx = x + 1 + (random() - 0.5) * spread * 2;
    frame.ellipse(cx, cy, 4 + random() * 3, 3 + random() * 3, random() > 0.4 ? leaf : leafLight);
  }
}

// A low modern house: pale brick, dark flat or low-pitched roof, black windows.
function lowHouse(frame, x, groundY, width, height, { wall = 0xd8d0c4, roof = 0x3a3d48, pitched = false } = {}) {
  frame.rect(x, groundY - height, width, height, wall);
  for (let y = groundY - height + 3; y < groundY; y += 4) frame.rect(x, y, width, 1, 0xc8bfb2);
  if (pitched) {
    frame.poly([[x - 4, groundY - height], [x + width * 0.3, groundY - height - 14], [x + width * 0.7, groundY - height - 14], [x + width + 4, groundY - height]], roof);
  } else {
    frame.rect(x - 3, groundY - height - 4, width + 6, 4, roof);
  }
  for (let wx = x + 8; wx < x + width - 14; wx += 26) frame.rect(wx, groundY - height + 8, 14, 10, 0x2f3440);
}

// ---------------------------------------------------------------- bg-rema
// Inside the shop: a long back wall of shelves under the store's blue sign, with party bunting.
export const rema = (() => {
  const frame = new Canvas(WIDTH, HEIGHT, 0xeef1f5);
  const random = seededRandom(101);
  // Ceiling and strip lights.
  frame.rect(0, 0, WIDTH, 26, 0xd2d8e2);
  frame.rect(0, 26, WIDTH, 2, 0xb8c0cc);
  for (let x = 30; x < WIDTH; x += 150) {
    frame.rect(x, 10, 80, 6, 0xffffff);
    frame.rect(x - 2, 16, 84, 2, 0xc4ccd8);
  }
  // The shop sign: a blue band with a red stripe and plain white letters.
  frame.rect(0, 46, WIDTH, 50, 0x1f4ea8);
  frame.rect(0, 46, WIDTH, 3, 0x4f7ad0);
  frame.rect(0, 96, WIDTH, 8, 0xe0283f);
  const signText = 'rema 1000';
  const signScale = 6;
  const signX = Math.round((WIDTH - textWidth(signText, signScale)) / 2);
  text(frame, signText, signX + 3, 59, signScale, 0x14306a);
  text(frame, signText, signX, 56, signScale, 0xffffff);
  // Party bunting along the sign.
  bunting(frame, 0, 32, 320, 34, 12, { spacing: 18 });
  bunting(frame, 320, 34, 640, 32, 12, { spacing: 18 });

  // Shelving units with soft, colourful products.
  const productColors = [0xf2a0a0, 0xa0c8f2, 0xf2e0a0, 0xb0e0a8, 0xf2c4a0, 0xd8b8f0, 0xffffff, 0xf0a0c8];
  for (let unit = 0; unit < 8; unit++) {
    const ux = unit * 82 - 10;
    frame.rect(ux, 120, 78, 190, 0xc8d2e0);
    frame.rect(ux, 120, 78, 4, 0x1f4ea8);
    frame.rect(ux, 120, 3, 190, 0xaab6c8);
    frame.rect(ux + 75, 120, 3, 190, 0xaab6c8);
    for (let shelf = 0; shelf < 4; shelf++) {
      const sy = 130 + shelf * 44;
      // Products standing on the shelf.
      let px = ux + 5;
      while (px < ux + 70) {
        const width = 6 + Math.floor(random() * 8);
        const height = 14 + Math.floor(random() * 18);
        const color = productColors[Math.floor(random() * productColors.length)];
        const fit = Math.min(width, ux + 73 - px);
        frame.rect(px, sy + 34 - height, fit, height, color);
        frame.rect(px, sy + 34 - height, fit, 2, 0xffffff);
        frame.rect(px + 1, sy + 38 - height, Math.max(1, fit - 2), 2, 0x8f97a8);
        px += width + 1;
      }
      frame.rect(ux + 3, sy + 34, 72, 4, 0xe4e9f1);
      frame.rect(ux + 3, sy + 38, 72, 3, 0x1f4ea8);
      for (let tag = ux + 8; tag < ux + 70; tag += 22) frame.rect(tag, sy + 38, 6, 3, 0xffd83d);
    }
  }
  // Balloons tied to the shelf tops.
  balloon(frame, 70, 108, 0xe8303f, { string: 14 });
  balloon(frame, 84, 102, 0xffffff, { string: 20, shine: 0xdde4ee });
  balloon(frame, 560, 106, 0xe8303f, { string: 16 });
  balloon(frame, 574, 112, 0x4f7ad0, { string: 10 });
  // Flags on top of two shelf units.
  for (const x of [232, 396]) {
    frame.rect(x, 96, 1, 24, 0x8d5a34);
    dannebrog(frame, x + 1, 96, 14, 10);
  }
  // Floor.
  frame.rect(0, 310, WIDTH, 50, 0xdfe4ec);
  for (let x = -200; x < WIDTH + 200; x += 40) frame.line(x + 100, 310, x + (x - 320) * 0.4 + 100, 360, 0.5, 0xc9d0da);
  frame.rect(0, 310, WIDTH, 2, 0xb8c0cc);
  frame.rect(0, 330, WIDTH, 1, 0xc9d0da);
  return frame;
})();

// ---------------------------------------------------------------- bg-soe
// The lake: a grey-blue cloudy sky, low modern houses and birches across the water, two swans
// on still water with duckweed, and bulrushes in front.
export const soe = (() => {
  const frame = new Canvas(WIDTH, HEIGHT);
  bandedSky(frame, [0x9cbfdc, 0xaecbe2, 0xc0d6e6, 0xd2e0ea, 0xe2eaee], 36, 240);
  for (const [x, y, size] of [[20, 50, 18], [200, 30, 22], [420, 60, 16], [560, 26, 14], [330, 110, 10], [80, 130, 9]]) {
    cloud(frame, x, y, size, 0xf2f5f8, 0xc6d2de);
  }
  // Balloons that got away, drifting over the lake.
  balloon(frame, 470, 118, 0xe8303f, { string: 18 });
  balloon(frame, 486, 130, 0xffffff, { string: 14, shine: 0xdde4ee });
  // Far trees.
  const random = seededRandom(202);
  for (let x = 0; x < WIDTH; x += 9) circle(frame, x, 206 + random() * 8, 10 + random() * 6, 0x8fb07a);
  // Houses across the water, one with its flag up for the birthday.
  lowHouse(frame, 60, 232, 110, 30, { roof: 0x3a3d48, pitched: true });
  lowHouse(frame, 190, 232, 150, 26);
  lowHouse(frame, 360, 232, 90, 32, { wall: 0xe2dcd2, pitched: true });
  lowHouse(frame, 470, 232, 140, 26, { wall: 0xcfc6b8 });
  flagpole(frame, 352, 234, 54, 20);
  flagpole(frame, 620, 234, 48, 16);
  bunting(frame, 196, 206, 338, 206, 6, { spacing: 14, flagWidth: 6, flagHeight: 5 });
  // Birches between the houses.
  for (const [x, height, seed] of [[30, 70, 1], [178, 90, 2], [350, 60, 3], [455, 84, 4], [600, 76, 5]]) birch(frame, x, 236, height, seed);
  // Grass bank.
  frame.rect(0, 232, WIDTH, 16, 0x7cb85a);
  frame.rect(0, 232, WIDTH, 2, 0x9ed070);
  for (let x = 0; x < WIDTH; x += 60) circle(frame, x + 20, 240, 8, 0x5f9a48);
  // Still water with reflections and duckweed.
  frame.rect(0, 248, WIDTH, 112, 0x8aa4b2);
  for (let y = 248; y < HEIGHT; y += 6) frame.rect(0, y, WIDTH, 1, 0x9ab4c0);
  for (const [x, w] of [[60, 110], [190, 150], [360, 90], [470, 140]]) frame.rect(x, 250, w, 14, 0x9aaab0);
  const weed = seededRandom(203);
  for (let i = 0; i < 700; i++) {
    const x = Math.floor(weed() * WIDTH);
    const y = 252 + Math.floor(weed() * 108);
    frame.rect(x, y, 2 + Math.floor(weed() * 3), 1, weed() > 0.5 ? 0x9cb860 : 0x84a450);
  }
  // Two white swans gliding.
  for (const [x, y] of [[290, 270], [420, 284]]) {
    frame.ellipse(x, y, 11, 4, 0xfbfbfb);
    frame.poly([[x - 10, y - 1], [x - 4, y - 7], [x + 4, y - 2]], 0xfbfbfb);
    frame.rect(x + 8, y - 14, 3, 12, 0xfbfbfb);
    frame.ellipse(x + 11, y - 14, 3, 2, 0xfbfbfb);
    frame.rect(x + 13, y - 14, 4, 2, 0xff8a1f);
    frame.set(x + 12, y - 15, 0x2a2035);
    frame.rect(x - 11, y + 4, 22, 1, 0xb8c8d0);
  }
  // Bulrushes and reeds in the foreground.
  const reeds = seededRandom(204);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(reeds() * 260) - 10 + (i % 3 === 0 ? 420 : 0);
    const top = 250 + Math.floor(reeds() * 60);
    const lean = (reeds() - 0.5) * 16;
    frame.line(x, HEIGHT, x + lean, top, 0.6, reeds() > 0.5 ? 0x6e9a40 : 0x8fb850);
    if (i % 4 === 0) {
      frame.rect(Math.round(x + lean) - 1, top, 3, 10, 0x6e3f22);
      frame.rect(Math.round(x + lean), top - 4, 1, 4, 0x6e9a40);
    }
  }
  return frame;
})();

// ---------------------------------------------------------------- bg-legeplads
// The playground: a big cloudy sky over a golden field, a log swing frame with tyre swings,
// a log climbing frame with a rope net, and sand.
function log(frame, x0, y0, x1, y1, radius = 3) {
  frame.line(x0, y0, x1, y1, radius, 0x8a7a6a);
  frame.line(x0 - 1, y0, x1 - 1, y1, radius * 0.4, 0xb4a898);
}

export const legeplads = (() => {
  const frame = new Canvas(WIDTH, HEIGHT);
  bandedSky(frame, [0x6aaee6, 0x7fbaea, 0x96c6ee, 0xaed4f2, 0xc6e2f6], 40, 250);
  for (const [x, y, size] of [[10, 40, 16], [150, 70, 12], [260, 26, 18], [430, 50, 20], [580, 90, 12], [360, 140, 9], [40, 150, 8]]) cloud(frame, x, y, size);
  // Golden field on the horizon and green bushes.
  frame.rect(0, 218, WIDTH, 20, 0xe8c45a);
  for (let x = 0; x < WIDTH; x += 3) frame.set(x, 219 + (x % 7 === 0 ? 1 : 0), 0xf4d87a);
  const random = seededRandom(301);
  for (let x = -10; x < 340; x += 14) circle(frame, x, 214 + random() * 10, 14 + random() * 8, random() > 0.5 ? 0x5c9a44 : 0x4a8a3a);
  for (let x = 520; x < WIDTH + 10; x += 16) circle(frame, x, 220 + random() * 8, 12 + random() * 6, 0x5c9a44);
  frame.rect(0, 232, WIDTH, 22, 0x7cb85a);
  // Sand.
  frame.rect(0, 250, WIDTH, 110, 0xead2a0);
  const sand = seededRandom(302);
  for (let i = 0; i < 900; i++) frame.set(Math.floor(sand() * WIDTH), 250 + Math.floor(sand() * 110), sand() > 0.5 ? 0xd8bc86 : 0xf6e2b8);
  // A row of short posts along the edge.
  for (let x = 20; x < WIDTH; x += 34) {
    frame.rect(x, 240, 8, 14, 0x9a8a78);
    frame.rect(x, 240, 3, 14, 0xc4b6a4);
    frame.ellipse(x + 4, 240, 4, 1.5, 0xc4b6a4);
  }

  // Swing frame: two leaning A-frames and a long beam.
  for (const x of [70, 300]) {
    log(frame, x - 26, 300, x, 150, 3.5);
    log(frame, x + 26, 300, x, 150, 3.5);
  }
  log(frame, 60, 148, 312, 142, 4);
  // Tyre swings on black straps, with flags tied on.
  for (const [x, top] of [[140, 146], [230, 144]]) {
    frame.line(x - 10, top, x - 12, 262, 0.6, 0x2d2d36);
    frame.line(x + 10, top, x + 12, 262, 0.6, 0x2d2d36);
    frame.ellipse(x, 266, 20, 7, 0x2d2d36);
    frame.ellipse(x, 264, 12, 3, 0x4a4a55);
  }
  bunting(frame, 72, 152, 300, 146, 18, { spacing: 18 });
  balloon(frame, 300, 124, 0xe8303f, { string: 20 });
  balloon(frame, 312, 132, 0xffffff, { string: 14, shine: 0xdde4ee });

  // Climbing frame: upright logs, cross logs and a rope net.
  for (const x of [400, 470, 560]) log(frame, x, 300, x, 160, 4);
  log(frame, 396, 164, 564, 164, 3.5);
  log(frame, 396, 232, 474, 232, 3);
  for (let i = 0; i <= 8; i++) {
    frame.line(474 + i * 10.5, 168, 474 + i * 10.5, 296, 0.5, 0xd8c8a0);
    frame.line(474, 172 + i * 15, 556, 172 + i * 15, 0.5, 0xd8c8a0);
  }
  for (const x of [420, 440]) frame.line(x, 168, x + 4, 228, 0.6, 0xd8c8a0);
  flagpole(frame, 469, 160, 40, 22);
  bunting(frame, 472, 166, 640, 150, 14, { spacing: 18 });
  return frame;
})();

// ---------------------------------------------------------------- bg-hjem
// Home: a low flat-roofed house of dark grey brick, a black front door, a wide black garage
// door, a red-brown beech hedge, a young bare tree in a bark bed and the white car in the
// drive, all dressed up with flags and balloons for the birthday. No house number, no plate.
function brickWall(frame, x, y, width, height) {
  frame.rect(x, y, width, height, 0x5f5e5a);
  for (let row = 0; row * 4 < height; row++) {
    frame.rect(x, y + row * 4, width, 1, 0x52514d);
    for (let bx = x + (row % 2 ? 0 : 7); bx < x + width; bx += 14) frame.rect(bx, y + row * 4, 1, 4, 0x52514d);
  }
}

function hedgeBlock(frame, x, y, width, height, seed) {
  frame.rect(x, y, width, height, 0x8a4626);
  const random = seededRandom(seed);
  for (let i = 0; i < (width * height) / 6; i++) {
    const colors = [0xb0623a, 0x6e3418, 0xc47a4a, 0x9a5030];
    frame.rect(x + Math.floor(random() * width), y + Math.floor(random() * height), 2, 1, colors[i % colors.length]);
  }
  for (let bx = x; bx < x + width; bx += 6) circle(frame, bx + 3, y, 3, 0x9a5030);
}

export const hjem = (() => {
  const frame = new Canvas(WIDTH, HEIGHT);
  bandedSky(frame, [0x5f9ee0, 0x75ace6, 0x8cbaea, 0xa6caee, 0xc0daf2], 40, 300);
  for (const [x, y, size] of [[10, 50, 20], [190, 22, 14], [300, 70, 12], [470, 40, 18], [590, 100, 9]]) cloud(frame, x, y, size);

  // The house. Left block is a little taller, with a dark fascia over the entrance.
  brickWall(frame, 150, 160, 190, 140);
  frame.rect(148, 156, 194, 5, 0x2d2d36);
  brickWall(frame, 330, 182, 250, 118);
  frame.rect(328, 178, 254, 5, 0x2d2d36);
  frame.rect(120, 186, 210, 22, 0x2f3038);
  for (let x = 124; x < 330; x += 24) frame.rect(x, 186, 1, 22, 0x24252c);
  frame.rect(120, 206, 210, 2, 0x24252c);
  // Window and front door with a tall glass panel.
  frame.rect(172, 228, 56, 22, 0x2d2d36);
  frame.rect(175, 231, 50, 16, 0x5a6a80);
  frame.rect(175, 231, 18, 4, 0x8aa0b8);
  frame.rect(248, 228, 16, 72, 0x2d2d36);
  frame.rect(251, 231, 10, 66, 0x5a6a80);
  frame.rect(266, 228, 28, 72, 0x22222a);
  frame.rect(288, 262, 2, 6, 0xb4bccb);
  frame.rect(266, 297, 28, 3, 0xd8d8d4);
  // Wide black garage door.
  frame.rect(362, 218, 190, 82, 0x22222a);
  for (let y = 226; y < 300; y += 9) frame.rect(362, y, 190, 1, 0x34343e);
  // A birthday banner across the garage.
  frame.rect(372, 196, 170, 18, 0xffffff);
  frame.rect(372, 212, 170, 2, 0xd6dbe6);
  const banner = 'tillykke mads';
  text(frame, banner, 372 + Math.round((170 - textWidth(banner, 2)) / 2), 200, 2, FLAG_RED);
  // Bunting along the fascia.
  bunting(frame, 122, 210, 328, 210, 10, { spacing: 16 });
  bunting(frame, 340, 186, 578, 186, 8, { spacing: 16 });

  // Hedges either side.
  hedgeBlock(frame, 0, 250, 236, 52, 401);
  hedgeBlock(frame, 584, 244, 56, 58, 402);
  // Driveway paving.
  frame.rect(0, 300, WIDTH, 60, 0xb8b8b4);
  for (let x = 0; x < WIDTH; x += 40) frame.rect(x, 300, 1, 60, 0x9c9c98);
  for (let y = 300; y < HEIGHT; y += 20) frame.rect(0, y, WIDTH, 1, 0x9c9c98);
  frame.rect(0, 300, WIDTH, 2, 0xd6d6d2);
  // Bark bed with a young bare tree.
  frame.rect(304, 300, 40, 60, 0x4a3020);
  const bark = seededRandom(403);
  for (let i = 0; i < 160; i++) frame.set(304 + Math.floor(bark() * 40), 300 + Math.floor(bark() * 60), bark() > 0.5 ? 0x6e4f36 : 0x2e1c12);
  frame.rect(322, 214, 3, 100, 0xc4b6a4);
  for (const [x1, y1] of [[300, 186], [312, 176], [334, 174], [348, 190], [306, 210], [342, 214]]) frame.line(323, 236, x1, y1, 0.6, 0x8a7a6a);
  // The white car in the drive, no plate.
  frame.blit(bil, 410, 264);
  // Flags and balloons for the birthday.
  flagpole(frame, 20, 302, 120, 40);
  flagpole(frame, 616, 302, 110, 22);
  for (const [x, y, color] of [[226, 226, 0xe8303f], [236, 216, 0xffffff], [214, 218, 0x4f7ad0], [306, 254, 0xe8303f], [296, 246, 0xffd83d]]) {
    balloon(frame, x, y, color, { string: 300 - y - 4, shine: color === 0xffffff ? 0xdde4ee : 0xffffff });
  }
  return frame;
})();

