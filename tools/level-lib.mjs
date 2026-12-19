// Shared helper for the level scripts: builds a map and writes it as Tiled JSON.
// Columns and rows are in tiles. A "row" for an object is the tile row it stands
// on, so feet touch the top of that row.
import { mkdirSync, writeFileSync } from 'node:fs';

const SIZE = 32;
const [TOP, FILL, ONE_WAY, HAZARD] = [1, 2, 3, 4];
// Decoration tiles (5-8) scattered on the ground. Only tiles that don't look solid.
const DECORATION = { rema: [7, 8], soe: [5, 6, 7], legeplads: [7, 8], hjem: [] };
const PLATFORM_HEIGHT = 16;

function propertyType(value) {
  if (typeof value !== 'number') return 'string';
  return Number.isInteger(value) ? 'int' : 'float';
}

export class Level {
  constructor({ width, height, tileset }) {
    this.width = width;
    this.height = height;
    this.tileset = tileset;
    this.tiles = new Array(width * height).fill(0);
    this.objects = [];
    this.properties = {}; // map properties, such as scrollSpeed
    this.x = 0; // where run() and gap() continue from
  }

  set(x, y, tile) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) throw new Error(`Tile outside the map: ${x}, ${y}`);
    this.tiles[y * this.width + x] = tile;
  }
  get(x, y) { return this.tiles[y * this.width + x]; }

  // Solid ground with its surface at `row`, filled down to the bottom of the map.
  ground(from, to, row) { this.block(from, to, row, this.height - 1); }

  block(from, to, top, bottom) {
    for (let x = from; x <= to; x++) for (let y = top; y <= bottom; y++) this.set(x, y, FILL);
  }

  carve(from, to, top, bottom) {
    for (let x = from; x <= to; x++) for (let y = top; y <= bottom; y++) this.set(x, y, 0);
  }

  // Lays ground left to right and returns the first column of the new stretch.
  run(length, row) {
    const start = this.x;
    this.ground(start, start + length - 1, row);
    this.x += length;
    return start;
  }

  gap(length) { this.x += length; }

  oneWay(from, to, row) {
    for (let x = from; x <= to; x++) this.set(x, row, ONE_WAY);
  }

  // Spikes standing on the surface `row`.
  hazard(from, to, row) {
    for (let x = from; x <= to; x++) this.set(x, row - 1, HAZARD);
  }

  point(type, x, row, properties, name = '') {
    this.objects.push({ name, type, x: (x + 0.5) * SIZE, y: row * SIZE, properties });
  }

  spawn(x, row) { this.point('', x, row, undefined, 'spawn'); }
  goal(x, row) { this.point('', x, row, undefined, 'goal'); }
  checkpoint(x, row) { this.point('checkpoint', x, row); }
  gave(x, row) { this.point('gave', x, row); }
  boss(x, row) { this.point('boss', x, row); }
  enemy(kind, x, row) { this.point('enemy', x, row, { kind }); }
  powerup(kind, x, row) { this.point('powerup', x, row, { kind }); }
  // A seagull's point is its feet while flying, `height` tiles above the floor `row`.
  maage(x, row, height = 4) { this.enemy('maage', x, row - height); }

  // A trampoline or tyre standing on `row` that throws Mads up at `power` px/s.
  bounce(x, row, power) { this.point('bounce', x, row, power ? { power } : undefined); }

  // A moving platform `width` tiles wide from column `x`, its top level with the top of
  // `row`, like a one-way tile there. It travels dx, dy tiles and back over periodMs.
  platform(x, row, width, dx, dy, periodMs) {
    this.objects.push({
      name: '', type: 'moving-platform', x: (x + width / 2) * SIZE, y: row * SIZE + PLATFORM_HEIGHT,
      width: width * SIZE, height: PLATFORM_HEIGHT, properties: { dx: dx * SIZE, dy: dy * SIZE, periodMs },
    });
  }

  // William or Frederik standing on `row`. `mode` is cheer or throw.
  helper(who, mode, x, row) { this.point('helper', x, row, { who, mode }); }

  // A tyre swing with William or Frederik in it, ridden like a moving platform: `width`
  // tiles wide from column `x`, its top level with the top of `row`, swinging `dx`
  // tiles sideways and back over periodMs.
  swing(who, x, row, width, dx, periodMs) {
    this.objects.push({
      name: '', type: 'helper', x: (x + width / 2) * SIZE, y: row * SIZE + PLATFORM_HEIGHT,
      width: width * SIZE, height: PLATFORM_HEIGHT,
      properties: { who, mode: 'swing', dx: dx * SIZE, dy: 0, periodMs },
    });
  }

  // Birthday decoration with no physics: flag-guirlande, dannebrog, ballon or bil. Its
  // bottom-centre sits on the top of `row` at the middle of column `x`. Both may be
  // fractions, so a guirlande can hang under a roof and a balloon can float.
  decor(key, x, row) {
    this.objects.push({ name: '', type: 'decor', x: (x + 0.5) * SIZE, y: row * SIZE, properties: { key } });
  }

  // A string of flags hanging just under the solid row `ceiling`.
  guirlande(x, ceiling) { this.decor('flag-guirlande', x, ceiling + 1.75); }

  // Outdoors: a string of flags between two Dannebrog flagpoles, standing on `row`.
  bunting(x, row) {
    this.decor('dannebrog', x - 2, row);
    this.decor('dannebrog', x + 2, row);
    this.decor('flag-guirlande', x, row - 0.9);
  }

  // A few balloons tied together, floating above the surface `row`.
  balloons(x, row) {
    this.decor('ballon', x - 0.3, row - 1.2);
    this.decor('ballon', x + 0.3, row - 1.4);
    this.decor('ballon', x, row - 1.8);
  }

  // Moving levels: the screen speeds up or slows down once its middle passes column x.
  scrollSpeed(x, row, speed) { this.point('scroll-speed', x, row, { speed }); }

  // A solid box standing on the surface `row`, such as a crate or a market stall.
  box(x, row, width = 1, height = 1) { this.block(x, x + width - 1, row - height, row - 1); }

  // A dog biscuit hovers a little above the surface `row`.
  kiks(x, row) {
    this.objects.push({ name: '', type: 'kiks', x: (x + 0.5) * SIZE, y: row * SIZE - 8 });
  }

  kiksLine(from, to, row, step = 1) {
    for (let x = from; x <= to; x += step) this.kiks(x, row);
  }

  // A hop of biscuits from one column to another, `lift` tiles above `row` at the middle.
  kiksArc(from, to, row, lift = 2) {
    for (let x = from; x <= to; x++) {
      const t = (x - from) / (to - from);
      this.kiks(x, row - lift * 4 * t * (1 - t));
    }
  }

  // x and y are the bottom-centre, as for every object in CONTRACTS.md, not Tiled's
  // usual top-left. Tall and wide, so a jump cannot pass over it.
  chaseZone(type, x, row) {
    const [width, height] = [6, 6];
    this.objects.push({
      name: '', type, x: (x + 0.5) * SIZE, y: row * SIZE, width: width * SIZE, height: height * SIZE,
    });
  }

  chaseStart(x, row) { this.chaseZone('chase-start', x, row); }
  chaseEnd(x, row) { this.chaseZone('chase-end', x, row); }

  // Grass, tile tops and scattered decoration, once all terrain is in place.
  finish() {
    const solid = (x, y) => [TOP, FILL].includes(this.get(x, y));
    for (let y = 1; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) === FILL && !solid(x, y - 1)) this.set(x, y, TOP);
      }
    }
    const decoration = DECORATION[this.tileset];
    for (let y = 1; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const pattern = (x * 7 + y * 13) % 11;
        if (this.get(x, y) === TOP && !this.get(x, y - 1) && pattern < decoration.length) {
          this.set(x, y - 1, decoration[pattern]);
        }
      }
    }
  }

  save(name) {
    this.finish();
    const objects = this.objects.map(({ name: objectName, type, x, y, width = 0, height = 0, properties }, index) => ({
      id: index + 1,
      name: objectName,
      type,
      ...(width ? {} : { point: true }),
      x,
      y,
      width,
      height,
      rotation: 0,
      visible: true,
      ...(properties && {
        properties: Object.entries(properties).map(([key, value]) => (
          { name: key, type: propertyType(value), value }
        )),
      }),
    }));
    const map = {
      type: 'map',
      orientation: 'orthogonal',
      renderorder: 'right-down',
      infinite: false,
      version: '1.10',
      tiledversion: '1.11.0',
      width: this.width,
      height: this.height,
      tilewidth: SIZE,
      tileheight: SIZE,
      nextlayerid: 3,
      nextobjectid: objects.length + 1,
      ...(Object.keys(this.properties).length && {
        properties: Object.entries(this.properties).map(([key, value]) => ({ name: key, type: propertyType(value), value })),
      }),
      tilesets: [{
        firstgid: 1,
        name: this.tileset,
        image: `../assets/tiles/tiles-${this.tileset}.png`,
        imagewidth: SIZE * 8,
        imageheight: SIZE,
        tilewidth: SIZE,
        tileheight: SIZE,
        tilecount: 8,
        columns: 8,
        margin: 0,
        spacing: 0,
      }],
      layers: [
        {
          id: 1, name: 'ground', type: 'tilelayer', visible: true, opacity: 1, x: 0, y: 0,
          width: this.width, height: this.height, data: this.tiles,
        },
        {
          id: 2, name: 'objects', type: 'objectgroup', visible: true, opacity: 1, x: 0, y: 0,
          draworder: 'topdown', objects,
        },
      ],
    };
    mkdirSync('public/levels', { recursive: true });
    writeFileSync(`public/levels/${name}.json`, JSON.stringify(map));
  }
}
