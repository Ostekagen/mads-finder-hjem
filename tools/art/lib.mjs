// Small pixel canvas and PNG encoder shared by the art scripts. No dependencies.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { deflateSync } from 'node:zlib';

// One palette for every sprite, so the whole game shares its colours.
// In a grid, each character is one pixel and '.' is transparent.
export const PALETTE = {
  K: 0x2a2035, // outline
  W: 0xffffff, w: 0xf3e9dc, s: 0xc8c4d4, S: 0x9a97ad, // whites and cool greys
  R: 0xe8433f, r: 0xa82a3a, P: 0xff9aa2, p: 0xe8788a, // reds and pinks
  O: 0xffa726, o: 0xd9741a, Y: 0xffd83d, y: 0xe0a52a, // oranges and yellows
  N: 0x8d5a34, n: 0x5f3a24, T: 0xc08a52, t: 0xa4703f, // browns
  F: 0xf7c09a, f: 0xdc9670, // skin
  G: 0x5cb85c, g: 0x3a8c48, L: 0xa6e05a, // greens
  U: 0x3f7fd6, u: 0x2b4f9e, C: 0x6fd0e8, c: 0x3aa0c0, // blues
  A: 0x8b93a5, a: 0x5a6175, M: 0xd7deea, D: 0x3d3a4a, // metal and charcoal
  V: 0x8e5ad6, v: 0x5f3aa0, // purples
  X: 0xe9722a, x: 0xb84f1c, // fox orange
  Z: 0xffc933, z: 0xd9962a, Q: 0xfff0a0, // gold
  B: 0xd5894a, b: 0xa45f2e, E: 0xeeb57a, // Mads' red-fawn coat
  H: 0x3b2b2e, h: 0x5c4447, // Mads' black mask
  I: 0x27386a, i: 0x19234a, // navy clothes
  J: 0xf4d77e, j: 0xcfa94e, // blond hair
  l: 0x75806a, // grey-green trousers
  m: 0x2d2d36, // black coat
  d: 0xc8102e, // Dannebrog red
  e: 0x7a3e18, k: 0x17121a, q: 0x7a4426, // Mads' eye, nose and ear rims
  1: 0xe8742a, 2: 0xf7a254, 3: 0xa8440f, 4: 0xffe0b8, // Kaos-Katten's fur, light, stripes, cream
  5: 0xa6dc3a, 6: 0x4f8a1e, // her green eyes
};

// Every image is drawn at twice the size the game shows it, for finer detail.
export const SCALE = 2;

// Dannebrog red and white, used for every flag.
export const FLAG_RED = 0xc8102e;
export const FLAG_WHITE = 0xffffff;

const TRANSPARENT = -1;

export class Canvas {
  constructor(width, height, fill = TRANSPARENT) {
    this.width = width;
    this.height = height;
    this.pixels = new Int32Array(width * height).fill(fill);
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return TRANSPARENT;
    return this.pixels[y * this.width + x];
  }

  set(x, y, color) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.pixels[y * this.width + x] = color;
  }

  rect(x, y, width, height, color) {
    for (let py = y; py < y + height; py++) {
      for (let px = x; px < x + width; px++) this.set(px, py, color);
    }
    return this;
  }

  // Filled ellipse centred on (cx, cy). Half-pixel centres give even widths.
  ellipse(cx, cy, rx, ry, color) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0001) this.set(x, y, color);
      }
    }
    return this;
  }

  // Filled polygon by the even-odd rule, sampled at pixel centres.
  poly(points, color) {
    const ys = points.map(([, y]) => y);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const cy = y + 0.5;
      const crossings = [];
      for (let i = 0; i < points.length; i++) {
        const [x0, y0] = points[i];
        const [x1, y1] = points[(i + 1) % points.length];
        if ((y0 <= cy && y1 > cy) || (y1 <= cy && y0 > cy)) crossings.push(x0 + ((cy - y0) / (y1 - y0)) * (x1 - x0));
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        for (let x = Math.ceil(crossings[i] - 0.5); x <= Math.floor(crossings[i + 1] - 0.5); x++) this.set(x, y, color);
      }
    }
    return this;
  }

  // A copy of one rectangle of this canvas.
  crop(x, y, width, height) {
    const out = new Canvas(width, height);
    for (let py = 0; py < height; py++) {
      for (let px = 0; px < width; px++) out.set(px, py, this.get(x + px, y + py));
    }
    return out;
  }

  // Mirrored left to right.
  flipped() {
    const out = new Canvas(this.width, this.height);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) out.set(this.width - 1 - x, y, this.get(x, y));
    }
    return out;
  }

  // Thick line between two points, as a row of discs.
  line(x0, y0, x1, y1, radius, color) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, radius, radius, color);
    }
    return this;
  }

  // Draws a character grid. '_' erases, which lets a part cut into what is below it.
  stamp(grid, x = 0, y = 0, { flip = false } = {}) {
    const width = Math.max(...grid.map((row) => row.length));
    grid.forEach((row, rowIndex) => {
      for (let i = 0; i < row.length; i++) {
        const char = row[i];
        if (char === '.') continue;
        const px = flip ? x + width - 1 - i : x + i;
        if (char === '_') {
          this.set(px, y + rowIndex, TRANSPARENT);
          continue;
        }
        const color = PALETTE[char];
        if (color === undefined) throw new Error(`Unknown colour "${char}" in grid row: ${row}`);
        this.set(px, y + rowIndex, color);
      }
    });
    return this;
  }

  blit(source, x = 0, y = 0, scale = 1) {
    for (let sy = 0; sy < source.height; sy++) {
      for (let sx = 0; sx < source.width; sx++) {
        const color = source.get(sx, sy);
        if (color === TRANSPARENT) continue;
        this.rect(x + sx * scale, y + sy * scale, scale, scale, color);
      }
    }
    return this;
  }

  // Rings every opaque shape with a one-pixel line, so sprites read on any backdrop.
  outline(color = PALETTE.K) {
    const original = this.pixels.slice();
    const opaque = (x, y) =>
      x >= 0 && y >= 0 && x < this.width && y < this.height && original[y * this.width + x] !== TRANSPARENT;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (opaque(x, y)) continue;
        if (opaque(x - 1, y) || opaque(x + 1, y) || opaque(x, y - 1) || opaque(x, y + 1)) this.set(x, y, color);
      }
    }
    return this;
  }

  toPng() {
    const rows = Buffer.alloc((this.width * 4 + 1) * this.height);
    let offset = 0;
    for (let y = 0; y < this.height; y++) {
      rows[offset++] = 0; // no row filter
      for (let x = 0; x < this.width; x++) {
        const color = this.get(x, y);
        rows[offset++] = color === TRANSPARENT ? 0 : (color >> 16) & 255;
        rows[offset++] = color === TRANSPARENT ? 0 : (color >> 8) & 255;
        rows[offset++] = color === TRANSPARENT ? 0 : color & 255;
        rows[offset++] = color === TRANSPARENT ? 0 : 255;
      }
    }
    const header = Buffer.alloc(13);
    header.writeUInt32BE(this.width, 0);
    header.writeUInt32BE(this.height, 4);
    header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      pngChunk('IHDR', header),
      pngChunk('IDAT', deflateSync(rows, { level: 9 })),
      pngChunk('IEND', Buffer.alloc(0)),
    ]);
  }
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

// Draws on a canvas in half-resolution coordinates: shapes are rasterised again at full
// resolution, so curves and diagonals come out smooth instead of as blown-up pixels.
// Use .c to add fine detail in full-resolution pixels, and .done() for the finished canvas.
export class Scaled {
  constructor(width, height, fill = TRANSPARENT, s = SCALE) {
    this.s = s;
    this.c = width instanceof Canvas ? width : new Canvas(width * s, height * s, fill);
    this.width = this.c.width / s;
    this.height = this.c.height / s;
  }

  m(v) {
    return (v + 0.5) * this.s - 0.5;
  }

  get(x, y) {
    return this.c.get(Math.floor(x * this.s), Math.floor(y * this.s));
  }

  set(x, y, color) {
    this.c.rect(Math.round(x * this.s), Math.round(y * this.s), this.s, this.s, color);
    return this;
  }

  rect(x, y, width, height, color) {
    const s = this.s;
    this.c.rect(Math.round(x * s), Math.round(y * s), Math.round(width * s), Math.round(height * s), color);
    return this;
  }

  ellipse(cx, cy, rx, ry, color) {
    this.c.ellipse(this.m(cx), this.m(cy), rx * this.s, ry * this.s, color);
    return this;
  }

  poly(points, color) {
    this.c.poly(points.map(([x, y]) => [x * this.s, y * this.s]), color);
    return this;
  }

  line(x0, y0, x1, y1, radius, color) {
    this.c.line(this.m(x0), this.m(y0), this.m(x1), this.m(y1), radius * this.s, color);
    return this;
  }

  stamp(grid, x = 0, y = 0, options) {
    const small = new Canvas(Math.max(...grid.map((r) => r.length)), grid.length).stamp(grid, 0, 0, options);
    this.c.blit(small, x * this.s, y * this.s, this.s);
    return this;
  }

  blit(source, x = 0, y = 0) {
    this.c.blit(source, Math.round(x * this.s), Math.round(y * this.s));
    return this;
  }

  outline(color) {
    this.c.outline(color);
    return this;
  }

  done(outline = true) {
    return outline ? this.c.outline() : this.c;
  }
}

// Mixes two colours, t from 0 (a) to 1 (b).
export function mix(a, b, t) {
  const ch = (shift) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

// Lays frames out in one row, which is what Phaser's spritesheet loader expects.
export function hstrip(frames) {
  const { width, height } = frames[0];
  const strip = new Canvas(width * frames.length, height);
  frames.forEach((frame, index) => strip.blit(frame, index * width, 0));
  return strip;
}

export function writeOutput(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}

// Seeded random numbers, so re-running the scripts gives identical files.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A 3x5 pixel font: uppercase looks, plus digits and the Danish letters.
export const FONT = {
  a: '010101111101101', b: '110101110101110', c: '011100100100011', d: '110101101101110', e: '111100110100111',
  f: '111100110100100', g: '011100101101011', h: '101101111101101', i: '111010010010111', j: '001001001101010',
  k: '101101110101101', l: '100100100100111', m: '101111111101101', n: '110101101101101', o: '010101101101010',
  p: '110101110100100', q: '010101101110011', r: '110101110101101', s: '011100010001110', t: '111010010010010',
  u: '101101101101111', v: '101101101101010', w: '101101111111101', x: '101101010101101', y: '101101010010010',
  z: '111001010100111', 'æ': '011110111110111', 'ø': '011101111101110', 'å': '010000010101111',
  '-': '000000111000000', '!': '010010010000010', '.': '000000000000010',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111',
  3: '110001110001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010',
  8: '111101111101111', 9: '111101111001110',
};

// Writes text in the 3x5 font. Returns the width used.
export function text(canvas, string, x, y, scale, color) {
  const start = x;
  for (const char of string.toLowerCase()) {
    const glyph = FONT[char];
    if (glyph) {
      for (let i = 0; i < 15; i++) {
        if (glyph[i] === '1') canvas.rect(x + (i % 3) * scale, y + Math.floor(i / 3) * scale, scale, scale, color);
      }
    }
    x += 4 * scale;
  }
  return x - start - scale;
}

export function textWidth(string, scale) {
  return string.length * 4 * scale - scale;
}

// A Dannebrog of any size: red with a white Nordic cross, the upright towards the hoist (left).
export function dannebrog(canvas, x, y, width, height, { flip = false } = {}) {
  canvas.rect(x, y, width, height, FLAG_RED);
  const bar = Math.max(1, Math.round(height / 7));
  const crossY = y + Math.floor((height - bar) / 2);
  const crossX = flip ? x + width - Math.round(width * 0.36) - bar : x + Math.round(width * 0.36);
  canvas.rect(x, crossY, width, bar, FLAG_WHITE);
  canvas.rect(crossX, y, bar, height, FLAG_WHITE);
  return canvas;
}
