// Birthday decoration: registers "decor". Flag strings, Dannebrog flags, balloons and
// parked cars. Looks only: no physics, and drawn behind Mads and the ground.
import Phaser from 'phaser';
import { ensureTexture, showArt } from '../art';
import { objectProperty, registerLevelObject } from '../levelObjects';

const DEPTH = -1;

// Placeholder colour and size for each key, as in docs/CONTRACTS.md.
const LOOKS: Record<string, { color: number; width: number; height: number }> = {
  'flag-guirlande': { color: 0xc8102e, width: 128, height: 24 },
  dannebrog: { color: 0xc8102e, width: 24, height: 48 },
  ballon: { color: 0xe5383b, width: 16, height: 24 },
  bil: { color: 0xf4f4f4, width: 96, height: 40 },
};

const BALLOON_BOB = { px: 4, minMs: 1300, maxMs: 1900 };
const FLAG_SWAY = { degrees: 3, ms: 1600 };

registerLevelObject('decor', (scene, object) => {
  const key = String(objectProperty<string>(object, 'key') ?? '');
  const look = LOOKS[key];
  if (!look) return;
  const x = object.x ?? 0;
  const y = object.y ?? 0;
  const image = showArt(scene.add.image(x, y, ensureTexture(scene, key, look.color, look.width, look.height)))
    .setOrigin(0.5, 1)
    .setDepth(DEPTH);

  // A little life, so the party feels on. Positions seed the timing, so balloons
  // next to each other do not bob in step.
  const seed = Math.abs(Math.sin(x * 12.9898 + y * 78.233));
  if (key === 'ballon') {
    scene.tweens.add({
      targets: image,
      y: y - BALLOON_BOB.px,
      duration: BALLOON_BOB.minMs + seed * (BALLOON_BOB.maxMs - BALLOON_BOB.minMs),
      ease: Phaser.Math.Easing.Sine.InOut,
      yoyo: true,
      repeat: -1,
      delay: seed * 800,
    });
  } else if (key === 'dannebrog') {
    image.setAngle(-FLAG_SWAY.degrees / 2);
    scene.tweens.add({
      targets: image,
      angle: FLAG_SWAY.degrees / 2,
      duration: FLAG_SWAY.ms,
      ease: Phaser.Math.Easing.Sine.InOut,
      yoyo: true,
      repeat: -1,
      delay: seed * 600,
    });
  }
});
