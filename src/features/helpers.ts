// William and Frederik in the levels: registers "helper". They cheer Mads on, William
// throws biscuits, and on the playground they sit in tyre swings that Mads can ride.
import Phaser from 'phaser';
import { ensureTexture, showArt } from '../art';
import { ART_SCALE, TILE, TILE_SIZE } from '../config';
import { objectProperty, registerLevelObject } from '../levelObjects';
import type { GameScene } from '../scenes/GameScene';
import { addText } from '../ui';
import { addKiks } from './collectibles';
import { addRide, listen } from './props';

type TiledObject = Phaser.Types.Tilemaps.TiledObject;
type Who = 'william' | 'frederik';

// Placeholder look, as in docs/CONTRACTS.md.
const LOOKS: Record<Who, { color: number; width: number; height: number }> = {
  william: { color: 0x1d2b4f, width: 24, height: 48 },
  frederik: { color: 0x1d2b4f, width: 24, height: 40 },
};

// What the boys shout when Mads comes close. Danish, as all player-facing text.
const LINES: Record<string, string[]> = {
  cheer: ['Kom så, Mads!', 'Hop, Mads, hop!', 'Du kan godt!', 'Tillykke, Mads!'],
  throw: ['Her, Mads! En kiks!', 'Grib, Mads!', 'Kiks til dig!'],
  swing: ['Hop op, Mads!', 'Vi gynger!', 'Hold fast, Mads!'],
};
const NAMES: Record<Who, string> = { william: 'William', frederik: 'Frederik' };

const DEPTH = -1;
const NOTICE = { x: 260, y: 200 };
const BUBBLE = { ms: 2200, everyMs: 7000, rise: 10 };
const CHEER_HOP = { px: 6, ms: 180 };

const THROW = {
  noticeX: 460,
  noticeY: 260,
  everyMs: 2600,
  firstMs: 600,
  flightMs: 850,
  arcPx: 90,
  handAbove: 40,
  minDistance: 56,
  maxDistance: 300,
  scatterPx: 24,
  // At most this many thrown biscuits lie uncollected at once.
  maxWaiting: 3,
  poseMs: 350,
};

const SWING = {
  liftPx: 10,
  ropeTiles: 4,
  ropeColor: 0x5a4632,
  frameColor: 0x8a5a33,
  tyreColor: 0x26262b,
  tyreInner: 0x4a4a52,
  // The boy sits in the tyre this far from its left end, legs hidden inside it.
  seatX: 20,
  sinkPx: 14,
};

function whoOf(object: TiledObject): Who {
  return objectProperty<string>(object, 'who') === 'frederik' ? 'frederik' : 'william';
}

function makeBoy(scene: GameScene, who: Who, x: number, feetY: number) {
  const look = LOOKS[who];
  const sprite = showArt(scene.add.sprite(x, feetY, ensureTexture(scene, who, look.color, look.width, look.height)))
    .setOrigin(0.5, 1)
    .setDepth(DEPTH);
  playIfExists(sprite, `${who}-idle`);
  return sprite;
}

function playIfExists(sprite: Phaser.GameObjects.Sprite, animation: string) {
  if (sprite.scene.anims.exists(animation)) sprite.play(animation, true);
}

function madsNear(scene: GameScene, x: number, y: number, range = NOTICE) {
  const { mads } = scene;
  return Math.abs(mads.x - x) < range.x && Math.abs(mads.y - y) < range.y;
}

// A speech bubble over a boy's head, with his name, now and then while Mads is near.
// Frederik waits a moment and starts on another line, so the boys take turns.
function speaker(scene: GameScene, who: Who, lines: string[]) {
  let nextAt = -1;
  let index = who === 'frederik' ? 1 : 0;
  return (x: number, headY: number) => {
    if (nextAt < 0) nextAt = scene.time.now + (who === 'frederik' ? BUBBLE.ms * 0.7 : 0);
    if (scene.time.now < nextAt) return;
    nextAt = scene.time.now + BUBBLE.everyMs;
    const line = lines[index % lines.length];
    index += 1;
    const text = addText(scene, x, headY - 14, `${NAMES[who]}: ${line}`, 12, '#ffe14d').setDepth(5);
    scene.tweens.add({
      targets: text,
      y: text.y - BUBBLE.rise,
      alpha: { from: 1, to: 0 },
      delay: BUBBLE.ms * 0.6,
      duration: BUBBLE.ms * 0.4,
      onComplete: () => text.destroy(),
    });
  };
}

// Stands and cheers, with a little hop, when Mads comes by.
function addCheer(scene: GameScene, object: TiledObject) {
  const who = whoOf(object);
  const x = object.x ?? 0;
  const feetY = object.y ?? 0;
  const boy = makeBoy(scene, who, x, feetY);
  const say = speaker(scene, who, LINES.cheer);
  let cheering = false;
  let hop: Phaser.Tweens.Tween | undefined;

  listen(scene, Phaser.Scenes.Events.UPDATE, () => {
    const near = madsNear(scene, x, feetY);
    boy.setFlipX(scene.mads.x < x);
    if (near && !cheering) {
      cheering = true;
      playIfExists(boy, `${who}-cheer`);
      hop = scene.tweens.add({ targets: boy, y: feetY - CHEER_HOP.px, duration: CHEER_HOP.ms, yoyo: true, repeat: -1 });
    } else if (!near && cheering) {
      cheering = false;
      hop?.stop();
      boy.setY(feetY);
      playIfExists(boy, `${who}-idle`);
    }
    if (near) say(x, feetY - boy.displayHeight);
  });
}

// The top of the first surface Mads could stand on at or below row, in px, or null.
function surfaceBelow(scene: GameScene, x: number, fromRow: number) {
  const column = Math.floor(x / TILE_SIZE);
  const standable = [TILE.top, TILE.fill, TILE.oneWay];
  for (let row = Math.max(1, fromRow); row < scene.ground.layer.height; row++) {
    const tile = scene.ground.getTileAt(column, row);
    const above = scene.ground.getTileAt(column, row - 1);
    if (tile && standable.includes(tile.index) && !(above && [TILE.top, TILE.fill, TILE.hazard].includes(above.index))) {
      return row * TILE_SIZE;
    }
  }
  return null;
}

// William throws a biscuit now and then. It arcs out towards Mads and lands on the
// ground between them as a real kiks. Thrown biscuits stay put through a respawn.
function addThrow(scene: GameScene, object: TiledObject) {
  const who = whoOf(object);
  const x = object.x ?? 0;
  const feetY = object.y ?? 0;
  const boy = makeBoy(scene, who, x, feetY);
  const say = speaker(scene, who, LINES.throw);
  const waiting = new Set<Phaser.GameObjects.GameObject>();
  let nextThrowAt = 0;
  let wasNear = false;

  const landingFor = (): { x: number; y: number } | null => {
    const toMads = scene.mads.x - x;
    const direction = Math.sign(toMads) || 1;
    const distance = Phaser.Math.Clamp(
      Math.abs(toMads) * 0.6 + Phaser.Math.Between(-THROW.scatterPx, THROW.scatterPx),
      THROW.minDistance,
      THROW.maxDistance,
    );
    const fromRow = Math.floor((feetY - TILE_SIZE * 3) / TILE_SIZE);
    // Water and pits catch nothing, so try a little nearer, then a little further.
    for (const nudge of [0, -32, 32, -64, 64, -96]) {
      const landX = x + direction * Math.max(THROW.minDistance, distance + nudge);
      const surface = surfaceBelow(scene, landX, fromRow);
      if (surface !== null && surface - feetY < TILE_SIZE * 6) return { x: landX, y: surface };
    }
    return null;
  };

  const throwKiks = () => {
    const landing = landingFor();
    if (!landing) return;
    boy.setFlipX(landing.x < x);
    playIfExists(boy, `${who}-throw`);
    scene.time.delayedCall(THROW.poseMs, () => playIfExists(boy, `${who}-idle`));
    const [fromX, fromY] = [x, feetY - THROW.handAbove];
    const toY = landing.y - 16;
    const kiks = showArt(scene.add.image(fromX, fromY, ensureTexture(scene, 'kiks', 0xffd23f, 16, 16))).setDepth(1);
    const flight = { t: 0 };
    scene.tweens.add({
      targets: flight,
      t: 1,
      duration: THROW.flightMs,
      onUpdate: () => {
        const { t } = flight;
        kiks.setPosition(
          Phaser.Math.Linear(fromX, landing.x, t),
          Phaser.Math.Linear(fromY, toY, t) - THROW.arcPx * 4 * t * (1 - t),
        );
        kiks.setAngle(t * 540);
      },
      onComplete: () => {
        kiks.destroy();
        if (scene.isFinished) return;
        const real = addKiks(scene, landing.x, landing.y);
        waiting.add(real);
        real.once(Phaser.GameObjects.Events.DESTROY, () => waiting.delete(real));
        scene.tweens.add({ targets: real, y: real.y - 6, duration: 120, yoyo: true });
      },
    });
  };

  listen(scene, Phaser.Scenes.Events.UPDATE, () => {
    const near = madsNear(scene, x, feetY, { x: THROW.noticeX, y: THROW.noticeY });
    if (near && !wasNear) nextThrowAt = Math.max(nextThrowAt, scene.time.now + THROW.firstMs);
    wasNear = near;
    if (!near) {
      boy.setFlipX(scene.mads.x < x);
      return;
    }
    if (madsNear(scene, x, feetY)) say(x, feetY - boy.displayHeight);
    if (scene.time.now >= nextThrowAt && waiting.size < THROW.maxWaiting && !scene.isFinished) {
      nextThrowAt = scene.time.now + THROW.everyMs;
      throwKiks();
    }
  });
}

// A swing frame: two posts down to the ground and a beam across the top.
function drawSwingFrame(scene: GameScene, left: number, right: number, beamY: number) {
  const g = scene.add.graphics().setDepth(DEPTH - 1);
  g.fillStyle(SWING.frameColor);
  g.fillRect(left - 4, beamY - 8, right - left + 8, 8);
  for (const postX of [left, right]) {
    const ground = surfaceBelow(scene, postX, Math.floor(beamY / TILE_SIZE) + 1);
    const bottom = ground ?? scene.ground.layer.height * TILE_SIZE;
    g.fillRect(postX - 4, beamY - 8, 8, bottom - beamY + 8);
  }
}

// Drawn at ART_SCALE like the rest of the art. The ride sets its size in the world.
function drawTyre(scene: GameScene, width: number, height: number) {
  const key = `daekgynge-${width}x${height}`;
  if (!scene.textures.exists(key)) {
    const g = scene.add.graphics();
    const s = ART_SCALE;
    g.fillStyle(SWING.tyreColor).fillRoundedRect(0, 0, width * s, height * s, (height * s) / 2);
    g.fillStyle(SWING.tyreInner).fillRoundedRect(6 * s, 4 * s, (width - 12) * s, (height - 8) * s, ((height - 8) * s) / 2);
    g.fillStyle(SWING.tyreColor).fillRoundedRect(12 * s, 6 * s, (width - 24) * s, (height - 12) * s, ((height - 12) * s) / 2);
    g.generateTexture(key, width * s, height * s);
    g.destroy();
  }
  return key;
}

// One of the boys in a tyre swing. Mads rides it like a moving platform. The
// rectangle is the tyre at one end of its swing; dx is how far it swings.
function addSwing(scene: GameScene, object: TiledObject) {
  const who = whoOf(object);
  const width = object.width || TILE_SIZE * 3;
  const height = object.height || 16;
  const x = object.x ?? 0;
  const top = (object.y ?? 0) - height;
  const dx = Number(objectProperty<number>(object, 'dx') ?? 0);
  const periodMs = Number(objectProperty<number>(object, 'periodMs') ?? 3600);

  const pivotX = x + dx / 2;
  const beamY = top - SWING.ropeTiles * TILE_SIZE;
  const reach = Math.abs(dx) / 2 + width / 2 + 20;
  drawSwingFrame(scene, pivotX - reach, pivotX + reach, beamY);

  const ropes = scene.add.graphics().setDepth(DEPTH - 0.5);
  const ride = addRide(scene, {
    x, top, width, height, dx, dy: 0, periodMs, texture: drawTyre(scene, width, height), liftPx: SWING.liftPx,
  });
  ride.platform.setDepth(DEPTH);
  const boy = makeBoy(scene, who, x, top + SWING.sinkPx).setDepth(DEPTH - 0.25);
  const say = speaker(scene, who, LINES.swing);
  let cheering = false;

  listen(scene, Phaser.Scenes.Events.POST_UPDATE, () => {
    const { platform } = ride;
    const tyreTop = platform.y - height / 2;
    const seatX = platform.x - width / 2 + SWING.seatX;
    boy.setPosition(seatX, tyreTop + SWING.sinkPx);
    // Leans with the swing, a few degrees each way.
    const { swing } = ride.progress();
    boy.setAngle(swing * 6 * Math.sign(dx || 1));
    ropes.clear().lineStyle(2, SWING.ropeColor);
    for (const side of [-1, 1]) {
      ropes.lineBetween(pivotX + side * 14, beamY, platform.x + side * (width / 2 - 6), tyreTop + 2);
    }
    const near = madsNear(scene, platform.x, tyreTop);
    if (near !== cheering) {
      cheering = near;
      playIfExists(boy, near ? `${who}-cheer` : `${who}-idle`);
    }
    if (near) say(platform.x, tyreTop - boy.displayHeight);
  });
}

registerLevelObject('helper', (scene, object) => {
  const mode = objectProperty<string>(object, 'mode');
  if (mode === 'throw') addThrow(scene, object);
  else if (mode === 'swing') addSwing(scene, object);
  else addCheer(scene, object);
});
