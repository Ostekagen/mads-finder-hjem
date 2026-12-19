// Mads' abilities and power-ups: registers the "powerup" level object.
// Bark (X/J, always available): a short "WUF" wave that stuns what it hits.
// Fart (C/K, needs the "boenner" power-up): stuns everything on screen, once.
// Sniff (S/L, always available): shows the way to the goal for a moment.
import Phaser from 'phaser';
import { ensureTexture } from '../art';
import { playSound } from '../audio';
import { MADS, POWERUPS, PowerUpKind } from '../config';
import { objectProperty, registerLevelObject } from '../levelObjects';
import type { GameScene } from '../scenes/GameScene';

const PICK_UP_SIZE = 24;
const BARK_SIZE = 20;

interface PowerUpState {
  barks: Phaser.Physics.Arcade.Group;
  pickUps: Phaser.Physics.Arcade.Image[];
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

export function spawnPowerUp(scene: GameScene, kind: PowerUpKind, x: number, feetY: number) {
  const key = ensureTexture(scene, `powerup-${kind}`, POWERUPS.colors[kind], PICK_UP_SIZE, PICK_UP_SIZE);
  const pickUp = scene.physics.add.staticImage(x, feetY - PICK_UP_SIZE / 2, key);
  stateOf(scene).pickUps.push(pickUp);
  scene.physics.add.overlap(scene.mads, pickUp, () => {
    if (!pickUp.visible) return;
    pickUp.setVisible(false);
    scene.mads.setPowerUp(kind);
    playSound(scene, 'sfx-powerup');
  });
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
    if (scene.mads.powerUp === 'boenner') fart(scene);
  };
  const sniff = () => scene.events.emit('mads:sniff');
  // The touch action button barks, or farts while holding beans.
  const useAction = () => (scene.mads.powerUp === 'boenner' ? tryFart() : tryBark());
  onKeys(scene, [K.X, K.J], tryBark);
  onKeys(scene, [K.C, K.K], tryFart);
  onKeys(scene, [K.S, K.L], sniff);
  scene.events.on('input:action', useAction);
  scene.events.on('input:sniff', sniff);

  // A caught Mads gets the pick-ups back, so a level can't be left without one it needs.
  const restorePickUps = () => state.pickUps.forEach((pickUp) => pickUp.setVisible(true));
  scene.events.on('mads:respawned', restorePickUps);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off('mads:respawned', restorePickUps);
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
  const wave: Phaser.Physics.Arcade.Image = barks.create(mads.x + direction * BARK_SIZE, mads.y - 4, key);
  wave.setFlipX(direction < 0).setAlpha(0.85);
  (wave.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
  wave.setVelocityX(direction * MADS.barkSpeed);
  scene.tweens.add({ targets: wave, scale: 1.6, alpha: 0, duration: MADS.barkLifeMs });
  scene.time.delayedCall(MADS.barkLifeMs, () => wave.destroy());
  scene.events.emit('mads:bark');
  playSound(scene, 'sfx-bark');
}

function fart(scene: GameScene) {
  const { mads } = scene;
  mads.setPowerUp(null);
  scene.events.emit('mads:fart');
  playSound(scene, 'sfx-fart');
  const cloud = scene.add.circle(mads.x, mads.y, mads.width / 2, POWERUPS.colors.boenner, 0.5);
  scene.tweens.add({
    targets: cloud,
    radius: POWERUPS.fartRingRadius,
    alpha: 0,
    duration: POWERUPS.fartRingMs,
    onComplete: () => cloud.destroy(),
  });
}
