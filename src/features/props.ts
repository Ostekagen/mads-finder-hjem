// Level props: registers "bounce" and "moving-platform".
import Phaser from 'phaser';
import { ensureTexture, showArt } from '../art';
import { playSound } from '../audio';
import { objectProperty, registerLevelObject } from '../levelObjects';
import type { GameScene } from '../scenes/GameScene';

type TiledObject = Phaser.Types.Tilemaps.TiledObject;

const BOUNCE = { width: 64, height: 16, color: 0xe85d75, power: 760, squashMs: 160 };
const PLATFORM = { width: 96, height: 16, color: 0x8b5a2b };

// Adds a scene event listener for this run of the scene only.
export function listen(scene: GameScene, event: string, listener: (...args: never[]) => void) {
  scene.events.on(event, listener);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(event, listener));
}

// A trampoline or tyre that throws Mads up when he lands or steps on it. It is not
// solid, so Mads never stands on it and his own jump cannot replace the throw.
// Any part of Mads touching it counts, as in tools/check-levels.mjs.
function addBounce(scene: GameScene, object: TiledObject) {
  const x = object.x ?? 0;
  const feetY = object.y ?? 0;
  const power = Number(objectProperty<number>(object, 'power') ?? BOUNCE.power);
  const key = ensureTexture(scene, 'bounce', BOUNCE.color, BOUNCE.width, BOUNCE.height);
  const pad = showArt(scene.physics.add.staticSprite(x, feetY - BOUNCE.height / 2, key, 0)).refreshBody();
  let releaseAt = 0;

  // The real art shows frame 1 while squashed. The placeholder has one frame, so it flattens.
  const rest = () => showArt(pad.setFrame(0)).setY(feetY - BOUNCE.height / 2);
  const squash = () => {
    if (pad.texture.has('1')) pad.setFrame(1);
    else showArt(pad, 1, 0.5).setY(feetY - BOUNCE.height / 4);
    releaseAt = scene.time.now + BOUNCE.squashMs;
  };

  scene.physics.add.overlap(scene.mads, pad, () => {
    if (scene.mads.body.velocity.y < 0) return;
    scene.mads.launch(power);
    squash();
    playSound(scene, 'sfx-bounce');
  });
  listen(scene, Phaser.Scenes.Events.UPDATE, () => {
    if (releaseAt && scene.time.now >= releaseAt) {
      releaseAt = 0;
      rest();
    }
  });
  listen(scene, 'mads:respawned', () => {
    releaseAt = 0;
    rest();
  });
}

export interface RideOptions {
  // Centre of the platform's top edge at the start, in px.
  x: number;
  top: number;
  width: number;
  height: number;
  dx: number;
  dy: number;
  periodMs: number;
  texture: string;
  // Rises this far at each end of its trip and not in the middle, like a swing.
  liftPx?: number;
}

// A platform that travels dx, dy and back over periodMs, easing at each end. It
// carries Mads, who can jump up through it and stand on it. Tyre swings use it too.
export function addRide(scene: GameScene, options: RideOptions) {
  const { x: startX, width, height, dx, dy, texture, liftPx = 0 } = options;
  const startY = options.top + height / 2;
  const periodMs = Math.max(1, options.periodMs);
  const platform = scene.physics.add.image(startX, startY, texture).setDisplaySize(width, height);
  const body = platform.body as Phaser.Physics.Arcade.Body;
  body.setAllowGravity(false).setImmovable(true);
  // Stood on from above only. Friction carries Mads along sideways.
  body.checkCollision.down = false;
  body.checkCollision.left = false;
  body.checkCollision.right = false;
  body.friction.set(1, 0);
  // Standing on it counts as standing on the ground, even while it rises.
  scene.physics.add.collider(scene.mads, platform, () => {
    if (scene.mads.body.touching.down) scene.mads.endJump();
  });

  let startedAt = scene.time.now;
  // share runs 0 to 1 and back. swing runs -1 to 1, 0 in the middle of the trip.
  const progressAt = (time: number) => {
    const share = (1 - Math.cos(((time - startedAt) / periodMs) * Math.PI * 2)) / 2;
    return { share, swing: share * 2 - 1 };
  };
  const positionAt = (time: number) => {
    const { share, swing } = progressAt(time);
    return { x: startX + dx * share, y: startY + dy * share - liftPx * swing * swing };
  };

  // Steers by velocity rather than moving it directly, so the physics can carry a rider.
  // Runs before the physics steps, aiming for where the platform should be one step on.
  const stepMs = 1000 / scene.physics.world.fps;
  listen(scene, Phaser.Scenes.Events.PRE_UPDATE, () => {
    const target = positionAt(scene.time.now + stepMs);
    body.setVelocity(((target.x - platform.x) * 1000) / stepMs, ((target.y - platform.y) * 1000) / stepMs);
  });
  listen(scene, 'mads:respawned', () => {
    startedAt = scene.time.now;
    body.reset(startX, startY);
  });
  return { platform, body, progress: () => progressAt(scene.time.now) };
}

function addMovingPlatform(scene: GameScene, object: TiledObject) {
  const width = object.width || PLATFORM.width;
  const height = object.height || PLATFORM.height;
  addRide(scene, {
    x: object.x ?? 0,
    top: (object.y ?? 0) - height,
    width,
    height,
    dx: Number(objectProperty<number>(object, 'dx') ?? 0),
    dy: Number(objectProperty<number>(object, 'dy') ?? 0),
    periodMs: Number(objectProperty<number>(object, 'periodMs') ?? 4000),
    texture: ensureTexture(scene, 'moving-platform', PLATFORM.color, PLATFORM.width, PLATFORM.height),
  });
}

registerLevelObject('bounce', addBounce);
registerLevelObject('moving-platform', addMovingPlatform);
