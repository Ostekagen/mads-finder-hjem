// Writes every sprite, tileset and backdrop into public/assets, plus a contact sheet for
// review at docs/art-contact-sheet.png. Run with: node tools/art/build-art.mjs
// Keys, sizes and frame orders are fixed in docs/CONTRACTS.md.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as backdrops from './backdrops.mjs';
import { andFrames, ansatFrames, kaosKatFrames, maageFrames, svaneFrames, vognFrames } from './enemies.mjs';
import { farFrames, frederikFrames, madsFrames, morFrames, williamFrames } from './heroes.mjs';
import * as items from './items.mjs';
import { Canvas, PALETTE, hstrip, text, writeOutput } from './lib.mjs';
import * as tilesets from './tilesets.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ASSETS = join(ROOT, 'public', 'assets');

const sheets = {
  mads: madsFrames,
  'kaos-kat': kaosKatFrames,
  ansat: ansatFrames,
  vogn: vognFrames,
  svane: svaneFrames,
  maage: maageFrames,
  and: andFrames,
  william: williamFrames,
  frederik: frederikFrames,
  mor: morFrames,
  far: farFrames,
  checkpoint: items.checkpointFrames,
  bounce: items.bounceFrames,
};

const images = {
  kiks: items.kiks,
  gave: items.gave,
  goal: items.goal,
  garnnoegle: items.garnnoegle,
  bark: items.bark,
  'snuse-pil': items.snusePil,
  'powerup-lagkage': items.powerupLagkage,
  'powerup-boenner': items.powerupBoenner,
  'moving-platform': items.movingPlatform,
  'flag-guirlande': items.flagGuirlande,
  dannebrog: items.dannebrogPole,
  ballon: items.ballon,
  'lagkage-stor': items.lagkageStor,
  bil: items.bil,
};

const THEMES = ['rema', 'soe', 'legeplads', 'hjem'];

for (const [key, frames] of Object.entries(sheets)) {
  writeOutput(join(ASSETS, 'sprites', `${key}.png`), hstrip(frames).toPng());
}
for (const [key, image] of Object.entries(images)) {
  writeOutput(join(ASSETS, 'sprites', `${key}.png`), image.toPng());
}
for (const theme of THEMES) {
  writeOutput(join(ASSETS, 'tiles', `tiles-${theme}.png`), tilesets[theme].toPng());
  writeOutput(join(ASSETS, 'backdrops', `bg-${theme}.png`), backdrops[theme].toPng());
}

// ---------------------------------------------------------------- contact sheet
// Everything is drawn at twice its in-game size, so sprites show at 2x here (4x the game's
// pixels would be 8x) and the backdrops at 1x, which is twice the game's size.
const SCALE = 2;

function rows() {
  const list = [];
  const add = (label, canvases, drawScale = SCALE) => list.push({ label, canvases, drawScale });
  for (const [key, frames] of Object.entries(sheets)) add(`${key} - ${frames.length} frames`, frames);
  add('kiks gave garnnoegle bark snuse-pil ballon', [images.kiks, images.gave, images.garnnoegle, images.bark, images['snuse-pil'], images.ballon]);
  add('powerup-lagkage powerup-boenner goal dannebrog lagkage-stor', [
    images['powerup-lagkage'], images['powerup-boenner'], images.goal, images.dannebrog, images['lagkage-stor'],
  ]);
  add('moving-platform flag-guirlande bil', [images['moving-platform'], images['flag-guirlande'], images.bil]);
  for (const theme of THEMES) add(`tiles-${theme}`, [tilesets[theme]], 3);
  add('bg-rema bg-soe', [mockup('rema'), mockup('soe')], 1);
  add('bg-legeplads bg-hjem', [mockup('legeplads'), ending()], 1);
  return list;
}

// Positions below are in game pixels; the images are twice that size.
function tileAt(frame, theme, index, x, y) {
  frame.blit(tilesets[theme].crop(index * 64, 0, 64, 64), x * 2, y * 2);
}

function put(frame, image, x, y) {
  frame.blit(image, x * 2, y * 2);
}

// Shows how a tileset, its backdrop and the sprites sit together, without needing the game.
function mockup(theme) {
  const frame = new Canvas(1280, 720).blit(backdrops[theme]);
  for (let x = 0; x < 640; x += 32) {
    if (x === 384) {
      tileAt(frame, theme, 3, x, 296);
    } else {
      tileAt(frame, theme, 0, x, 296);
    }
    tileAt(frame, theme, 1, x, 328);
  }
  for (let x = 160; x < 288; x += 32) tileAt(frame, theme, 2, x, 200);
  for (let i = 4; i < 8; i++) tileAt(frame, theme, i, 16 + (i - 4) * 40 + (i > 5 ? 400 : 0), 264);
  put(frame, madsFrames[1], 200, 268);
  put(frame, images.kiks, 212, 176);
  put(frame, items.checkpointFrames[1], 120, 248);
  put(frame, images['flag-guirlande'], 256, 120);
  if (theme === 'rema') {
    put(frame, ansatFrames[0], 290, 256);
    put(frame, vognFrames[0], 520, 264);
    put(frame, kaosKatFrames[0], 60, 264);
    put(frame, images['powerup-lagkage'], 230, 160);
  } else if (theme === 'soe') {
    put(frame, svaneFrames[0], 290, 264);
    put(frame, maageFrames[0], 440, 120);
    put(frame, andFrames[0], 520, 276);
    put(frame, williamFrames[3], 250, 152);
    put(frame, images['moving-platform'], 420, 200);
  } else {
    put(frame, kaosKatFrames[4], 300, 264);
    put(frame, frederikFrames[1], 440, 256);
    put(frame, items.bounceFrames[0], 520, 280);
    put(frame, images.garnnoegle, 280, 250);
  }
  return frame;
}

// The ending as the victory scene might show it.
function ending() {
  const frame = new Canvas(1280, 720).blit(backdrops.hjem);
  const feet = 330;
  put(frame, morFrames[1], 120, feet - 48);
  put(frame, farFrames[1], 150, feet - 52);
  put(frame, williamFrames[2], 180, feet - 48);
  put(frame, frederikFrames[2], 206, feet - 40);
  put(frame, images['lagkage-stor'], 240, feet - 40);
  put(frame, madsFrames[7], 300, feet - 28);
  put(frame, images.dannebrog, 340, feet - 48);
  return frame;
}

function contactSheet(list) {
  const margin = 12;
  const width = 2600;
  let height = margin;
  for (const row of list) {
    let x = margin;
    let lines = 1;
    for (const canvas of row.canvases) {
      if (x + canvas.width * row.drawScale > width - margin) {
        x = margin;
        lines++;
      }
      x += (canvas.width + 3) * row.drawScale;
    }
    const tallest = Math.max(...row.canvases.map((c) => c.height));
    row.step = (tallest + 3) * row.drawScale;
    height += 24 + lines * row.step;
  }

  const sheet = new Canvas(width, height, 0x7fb8d8);
  let y = margin;
  for (const row of list) {
    text(sheet, row.label, margin, y, 3, PALETTE.K);
    y += 24;
    let x = margin;
    for (const canvas of row.canvases) {
      if (x + canvas.width * row.drawScale > width - margin) {
        x = margin;
        y += row.step;
      }
      sheet.blit(canvas, x, y, row.drawScale);
      x += (canvas.width + 3) * row.drawScale;
    }
    y += row.step;
  }
  return sheet;
}

writeOutput(join(ROOT, 'docs', 'art-contact-sheet.png'), contactSheet(rows()).toPng());
