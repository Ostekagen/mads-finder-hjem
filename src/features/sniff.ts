// Sniff (S/L, or the touch "?" button): Mads puts his nose down, and an arrow
// near him points the way home for a few seconds. powerups.ts wires the keys.
import Phaser from 'phaser';
import { ensureTexture, showArt } from '../art';
import { playSound } from '../audio';
import { POWERUPS } from '../config';
import type { GameScene } from '../scenes/GameScene';

const ARROW_SIZE = 24;
const ARROW_DEPTH = 20;
const BOB_PX = 4;
const BOB_MS = 300;
const FADE_MS = 250;
const SNIFF_PUFFS = 3;
const SNIFF_PUFF_MS = 140;

type Target = () => { x: number; y: number } | null;

interface SniffState {
  nextSniffAt: number;
  arrow?: Phaser.GameObjects.Image;
  hideAt: number;
  // Something other than the goal to point at, such as Kaos-Katten in the boss fight.
  target?: Target;
}

const states = new Map<GameScene, SniffState>();

// Points the sniff arrow at something other than the level's goal. Pass nothing to undo.
export function setSniffTarget(scene: GameScene, target?: Target) {
  stateOf(scene).target = target;
}

// Shows the arrow unless Mads sniffed a moment ago. Returns whether he sniffed.
export function trySniff(scene: GameScene) {
  const state = stateOf(scene);
  const now = scene.time.now;
  if (scene.isFinished || now < state.nextSniffAt) return false;
  state.nextSniffAt = now + POWERUPS.sniffCooldownMs;
  state.hideAt = now + POWERUPS.sniffShowMs;

  const key = ensureTexture(scene, 'snuse-pil', 0xffe14d, ARROW_SIZE, ARROW_SIZE);
  state.arrow?.destroy();
  state.arrow = showArt(scene.add.image(scene.mads.x, scene.mads.y, key)).setDepth(ARROW_DEPTH).setAlpha(0);
  scene.tweens.add({ targets: state.arrow, alpha: 1, duration: FADE_MS });
  placeArrow(scene, state);

  puffAtNose(scene);
  playSound(scene, 'sfx-sniff');
  scene.events.emit('mads:sniff');
  return true;
}

function stateOf(scene: GameScene) {
  const existing = states.get(scene);
  if (existing) return existing;
  const state: SniffState = { nextSniffAt: 0, hideAt: 0 };
  states.set(scene, state);

  const update = () => {
    if (!state.arrow) return;
    if (scene.time.now >= state.hideAt || scene.isFinished) hideArrow(scene, state);
    else placeArrow(scene, state);
  };
  const reset = () => {
    state.nextSniffAt = 0;
    state.arrow?.destroy();
    state.arrow = undefined;
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  scene.events.on('mads:respawned', reset);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, update);
    scene.events.off('mads:respawned', reset);
    states.delete(scene);
  });
  return state;
}

// The arrow circles Mads on the side facing home, bobbing gently.
function placeArrow(scene: GameScene, state: SniffState) {
  const { arrow } = state;
  if (!arrow) return;
  const { mads } = scene;
  const target = state.target?.() ?? scene.goalPosition;
  const angle = Phaser.Math.Angle.Between(mads.x, mads.y, target.x, target.y);
  const bob = Math.sin((scene.time.now / BOB_MS) * Math.PI) * BOB_PX;
  const distance = POWERUPS.sniffArrowDistance + bob;
  arrow.setPosition(mads.x + Math.cos(angle) * distance, mads.y + Math.sin(angle) * distance);
  arrow.setRotation(angle);
}

// Little puffs of air at Mads' nose, one after another: sniff, sniff, sniff.
function puffAtNose(scene: GameScene) {
  const { mads } = scene;
  const facing = mads.flipX ? -1 : 1;
  for (let i = 0; i < SNIFF_PUFFS; i++) {
    scene.time.delayedCall(i * SNIFF_PUFF_MS, () => {
      const puff = scene.add.circle(mads.x + facing * 14, mads.y + 4, 2, 0xffffff, 0.9).setDepth(ARROW_DEPTH);
      scene.tweens.add({
        targets: puff,
        x: puff.x + facing * 8,
        y: puff.y - 6,
        scale: 2,
        alpha: 0,
        duration: 300,
        onComplete: () => puff.destroy(),
      });
    });
  }
}

function hideArrow(scene: GameScene, state: SniffState) {
  const { arrow } = state;
  state.arrow = undefined;
  if (!arrow) return;
  scene.tweens.add({ targets: arrow, alpha: 0, duration: FADE_MS, onComplete: () => arrow.destroy() });
}
