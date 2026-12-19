import Phaser from 'phaser';
import { MADS, GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from './config';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { HudScene } from './scenes/HudScene';
import { IntroScene } from './scenes/IntroScene';
import { LevelCompleteScene } from './scenes/LevelCompleteScene';
import { MenuScene } from './scenes/MenuScene';
import { VictoryScene } from './scenes/VictoryScene';
import { TEXT } from './text';
import { loadMute } from './ui';

const REFIT_DELAY_MS = 300;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  // Twice the pixels of the 640x360 world, so the art shows its detail. See setUpCamera.
  width: GAME_WIDTH * RENDER_SCALE,
  height: GAME_HEIGHT * RENDER_SCALE,
  backgroundColor: '#8fd3f4',
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: MADS.gravity } } },
  scene: [BootScene, MenuScene, IntroScene, GameScene, HudScene, LevelCompleteScene, VictoryScene],
});

// Sound on or off, as chosen last time.
loadMute(game.sound);

const rotateNotice = document.getElementById('rotate');
if (rotateNotice) rotateNotice.textContent = TEXT.rotate;

// Phaser sizes the canvas before it reads the new screen size, so after rotating a phone the
// canvas keeps its old size. Refit once now, and again for browsers that settle their layout late.
const refit = () => {
  game.scale.getParentBounds();
  game.scale.refresh();
};
const refitAfterResize = () => {
  refit();
  setTimeout(refit, REFIT_DELAY_MS);
};
window.addEventListener('resize', refitAfterResize);
window.addEventListener('orientationchange', refitAfterResize);

if (import.meta.env.DEV) {
  (window as unknown as { phaserGame: Phaser.Game }).phaserGame = game;
}
