// Dog biscuits, hidden presents and checkpoints: registers "kiks", "gave" and "checkpoint".
import Phaser from 'phaser';
import { artScale, ensureTexture, showArt } from '../art';
import { playSound } from '../audio';
import { registerLevelObject } from '../levelObjects';
import type { GameScene } from '../scenes/GameScene';

const KIKS_PER_HEART = 100;
const STARS_KEY = 'mads-finder-hjem:stars';
const CHECKPOINT_ACTIVE_TINT = 0x7dff7d;

export interface LevelStats {
  kiks: number;
  kiksTotal: number;
  gaver: number;
  gaveTotal: number;
  stars: number;
}

interface LevelState {
  stats: LevelStats;
  kiks?: Phaser.Physics.Arcade.StaticGroup;
  gaver?: Phaser.Physics.Arcade.StaticGroup;
}

// Collected items are only forgotten when the scene restarts, so they stay
// collected through a respawn at a checkpoint.
const states = new WeakMap<GameScene, LevelState>();

function starsFor(gaver: number) {
  return 1 + Number(gaver >= 2) + Number(gaver >= 3);
}

function levelState(scene: GameScene) {
  let state = states.get(scene);
  if (!state) {
    state = { stats: { kiks: 0, kiksTotal: 0, gaver: 0, gaveTotal: 0, stars: 1 } };
    states.set(scene, state);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => states.delete(scene));
  }
  return state;
}

function collectKiks(scene: GameScene, stats: LevelStats) {
  stats.kiks += 1;
  if (stats.kiks % KIKS_PER_HEART === 0) {
    scene.mads.hearts = Math.min(scene.mads.hearts + 1, scene.mads.maxHearts);
  }
  playSound(scene, 'sfx-kiks');
}

function collectGave(scene: GameScene, stats: LevelStats) {
  stats.gaver += 1;
  stats.stars = starsFor(stats.gaver);
  playSound(scene, 'sfx-gave');
}

// One group per scene keeps levels with hundreds of biscuits cheap.
function collectibleGroup(scene: GameScene, onCollect: () => void) {
  const group = scene.physics.add.staticGroup();
  scene.physics.add.overlap(scene.mads, group, (_mads, item) => {
    (item as Phaser.Physics.Arcade.Sprite).destroy();
    onCollect();
  });
  return group;
}

// Adds a biscuit whose bottom-centre is at x, y. Also used for the biscuits William
// throws, which count towards the level's total once they land.
export function addKiks(scene: GameScene, x: number, y: number) {
  const state = levelState(scene);
  state.kiks ??= collectibleGroup(scene, () => collectKiks(scene, state.stats));
  const key = ensureTexture(scene, 'kiks', 0xffd23f, 16, 16);
  state.stats.kiksTotal += 1;
  return showArt(state.kiks.create(x, y - 8, key) as Phaser.Physics.Arcade.Sprite).refreshBody();
}

registerLevelObject('kiks', (scene, object) => {
  addKiks(scene, object.x ?? 0, object.y ?? 0);
});

registerLevelObject('gave', (scene, object) => {
  const state = levelState(scene);
  state.gaver ??= collectibleGroup(scene, () => collectGave(scene, state.stats));
  const key = ensureTexture(scene, 'gave', 0xe5383b, 20, 20);
  showArt(state.gaver.create(object.x ?? 0, (object.y ?? 0) - 10, key) as Phaser.Physics.Arcade.Sprite).refreshBody();
  state.stats.gaveTotal += 1;
});

registerLevelObject('checkpoint', (scene, object) => {
  const x = object.x ?? 0;
  const feetY = object.y ?? 0;
  const key = ensureTexture(scene, 'checkpoint', 0xc8c8c8, 24, 48);
  const flag = showArt(scene.physics.add.staticImage(x, feetY - 24, key)).refreshBody();
  const overlap = scene.physics.add.overlap(scene.mads, flag, () => {
    overlap.destroy();
    scene.setCheckpoint(x, feetY);
    // The real art has a second frame for reached. The placeholder is tinted.
    if (flag.texture.has('1')) flag.setFrame(1);
    else flag.setTint(CHECKPOINT_ACTIVE_TINT);
    scene.tweens.add({ targets: flag, scaleX: artScale(1.25), scaleY: artScale(1.25), duration: 120, yoyo: true });
    playSound(scene, 'sfx-checkpoint');
  });
});

// Counts for the HUD and the end-of-level screen.
export function getLevelStats(scene: GameScene): LevelStats {
  return { ...levelState(scene).stats };
}

function readStars(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(STARS_KEY) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

// Best rating saved for a level, or 0 if it has not been finished.
export function getSavedStars(level: string) {
  return readStars()[level] ?? 0;
}

export function saveStars(level: string, stars: number) {
  const saved = readStars();
  if ((saved[level] ?? 0) >= stars) return;
  saved[level] = stars;
  try {
    localStorage.setItem(STARS_KEY, JSON.stringify(saved));
  } catch {
    // Storage is blocked. The game still works, it just won't remember the rating.
  }
}
