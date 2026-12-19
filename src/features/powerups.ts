// Mads' abilities and power-ups: registers the "powerup" level object.
// Bark (X/J, always available): a short "WUF" wave that stuns the enemy it hits.
// Fart (C/K, needs the "boenner" power-up): stuns everything on screen, once.
// Sniff (S/L, always available): see sniff.ts.
// The touch WUF button barks, or farts while holding beans. The touch ? button sniffs.
import Phaser from 'phaser';
import { artScale, ensureTexture, showArt } from '../art';
import { playSound } from '../audio';
import { MADS, POWERUPS, PowerUpKind } from '../config';
import { objectProperty, registerLevelObject } from '../levelObjects';
import type { GameScene } from '../scenes/GameScene';
import { trySniff } from './sniff';

const PICK_UP_SIZE = 24;
const PICK_UP_BOB_PX = 3;
const PICK_UP_BOB_MS = 700;
const BARK_SIZE = 20;
const BARK_DEPTH = 15;
const FART_DEPTH = 15;

interface PickUp {
  image: Phaser.Physics.Arcade.Image;
  // Comes back when Mads is caught, so a level can't be left without one it needs.
  respawns: boolean;
}

interface PowerUpState {
  barks: Phaser.Physics.Arcade.Group;
  pickUps: PickUp[];
}

const states = new Map<GameScene, PowerUpState>();

registerLevelObject('powerup', (scene, object) => {
  const kind = objectProperty<PowerUpKind>(object, 'kind');
  if (!kind || !(kind in POWERUPS.colors)) throw new Error(`Unknown power-up kind "${kind}"`);
  spawnPowerUp(scene, kind, object.x ?? 0, object.y ?? 0);
});

// The bark waves in flight, for overlap checks. Destroy a wave when it hits something.
export function getBarks(scene: GameScene) {
  return stateOf(scene).barks;
}

// Places a pick-up with its bottom at feetY. One with respawns false, such as a spare
// dropped by Kaos-Katten, is gone for good once taken, and removed when Mads is caught.
export function spawnPowerUp(scene: GameScene, kind: PowerUpKind, x: number, feetY: number, respawns = true) {
  const key = ensureTexture(scene, `powerup-${kind}`, POWERUPS.colors[kind], PICK_UP_SIZE, PICK_UP_SIZE);
  const image = showArt(scene.physics.add.staticImage(x, feetY - PICK_UP_SIZE / 2, key)).refreshBody();
  const pickUp = { image, respawns };
  stateOf(scene).pickUps.push(pickUp);
  scene.tweens.add({
    targets: image, y: image.y - PICK_UP_BOB_PX, duration: PICK_UP_BOB_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
  });
  scene.physics.add.overlap(scene.mads, image, () => {
    if (!image.visible) return;
    image.setVisible(false);
    scene.mads.setPowerUp(kind);
    playSound(scene, 'sfx-powerup');
    sparkle(scene, image.x, image.y, POWERUPS.colors[kind]);
  });
  return image;
}

// Whether a pick-up of this kind is lying somewhere, ready to be taken.
export function hasPowerUpWaiting(scene: GameScene, kind: PowerUpKind) {
  return stateOf(scene).pickUps.some(({ image }) => image.active && image.visible && image.texture.key === `powerup-${kind}`);
}

// One set of barks, pick-ups and keys per run of the scene.
function stateOf(scene: GameScene) {
  const existing = states.get(scene);
  if (existing) return existing;

  const state: PowerUpState = { barks: scene.physics.add.group(), pickUps: [] };
  states.set(scene, state);
  scene.physics.add.collider(state.barks, scene.ground, (wave) => (wave as Phaser.GameObjects.GameObject).destroy());

  // Key events, because polling misses a tap shorter than a frame.
  const K = Phaser.Input.Keyboard.KeyCodes;
  let nextBarkAt = 0;
  const tryBark = () => {
    if (scene.isFinished || scene.time.now < nextBarkAt) return;
    nextBarkAt = scene.time.now + MADS.barkCooldownMs;
    bark(scene, state.barks);
  };
  const tryFart = () => {
    if (!scene.isFinished && scene.mads.powerUp === 'boenner') fart(scene);
  };
  const sniff = () => trySniff(scene);
  const useAction = () => (scene.mads.powerUp === 'boenner' ? tryFart() : tryBark());
  onKeys(scene, [K.X, K.J], tryBark);
  onKeys(scene, [K.C, K.K], tryFart);
  onKeys(scene, [K.S, K.L], sniff);
  scene.events.on('input:action', useAction);
  scene.events.on('input:sniff', sniff);

  const onRespawned = () => {
    state.pickUps = state.pickUps.filter((pickUp) => {
      if (pickUp.respawns) pickUp.image.setVisible(true);
      else {
        scene.tweens.killTweensOf(pickUp.image);
        pickUp.image.destroy();
      }
      return pickUp.respawns;
    });
  };
  scene.events.on('mads:respawned', onRespawned);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off('mads:respawned', onRespawned);
    scene.events.off('input:action', useAction);
    scene.events.off('input:sniff', sniff);
    states.delete(scene);
  });
  return state;
}

// Phaser removes these keys and their listeners when the scene shuts down.
function onKeys(scene: GameScene, keyCodes: number[], action: () => void) {
  for (const code of keyCodes) scene.input.keyboard!.addKey(code).on('down', action);
}

function bark(scene: GameScene, barks: Phaser.Physics.Arcade.Group) {
  const { mads } = scene;
  const direction = mads.flipX ? -1 : 1;
  const key = ensureTexture(scene, 'bark', 0xffffff, BARK_SIZE, BARK_SIZE);
  const wave: Phaser.Physics.Arcade.Image = barks.create(mads.x + direction * BARK_SIZE, mads.y - 2, key);
  showArt(wave, 0.7).setFlipX(direction < 0).setDepth(BARK_DEPTH);
  (wave.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
  wave.setVelocityX(direction * MADS.barkSpeed);
  scene.tweens.add({ targets: wave, scale: artScale(1.5), duration: MADS.barkLifeMs, ease: 'Quad.easeOut' });
  scene.tweens.add({ targets: wave, alpha: 0, delay: MADS.barkLifeMs * 0.6, duration: MADS.barkLifeMs * 0.4 });
  scene.time.delayedCall(MADS.barkLifeMs, () => wave.destroy());
  mads.showBark();
  scene.events.emit('mads:bark');
  playSound(scene, 'sfx-bark');
}

// A big green cloud from Mads' rear end, rolling out over the whole screen.
function fart(scene: GameScene) {
  const { mads } = scene;
  const { fartRingRadius, fartRingMs, fartPuffs, fartCloudColor } = POWERUPS;
  const behind = mads.flipX ? 1 : -1;
  const originX = mads.x + behind * 10;
  const originY = mads.y + 6;
  mads.setPowerUp(null);
  scene.events.emit('mads:fart');
  playSound(scene, 'sfx-fart');
  scene.cameras.main.shake(250, 0.006);

  const ring = scene.add.circle(originX, originY, 10, fartCloudColor, 0.45).setDepth(FART_DEPTH);
  scene.tweens.add({
    targets: ring, radius: fartRingRadius, alpha: 0, duration: fartRingMs, ease: 'Quad.easeOut', onComplete: () => ring.destroy(),
  });
  for (let i = 0; i < fartPuffs; i++) {
    const puff = scene.add.circle(originX, originY, Phaser.Math.Between(6, 11), fartCloudColor, 0.8).setDepth(FART_DEPTH);
    scene.tweens.add({
      targets: puff,
      x: originX + behind * Phaser.Math.Between(10, 60) + Phaser.Math.Between(-20, 20),
      y: originY - Phaser.Math.Between(0, 40),
      scale: Phaser.Math.FloatBetween(2, 3.2),
      alpha: 0,
      delay: i * 40,
      duration: 900 + i * 60,
      ease: 'Quad.easeOut',
      onComplete: () => puff.destroy(),
    });
  }
}

function sparkle(scene: GameScene, x: number, y: number, color: number) {
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const star = scene.add.star(x, y, 4, 2, 5, color).setDepth(FART_DEPTH);
    scene.tweens.add({
      targets: star,
      x: x + Math.cos(angle) * 26,
      y: y + Math.sin(angle) * 26,
      alpha: 0,
      duration: 400,
      onComplete: () => star.destroy(),
    });
  }
}
