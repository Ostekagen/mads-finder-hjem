# Shared contracts

How the parts of the game connect, so four agents can work in parallel without
editing the same files. Names here are fixed: use them even before the matching
art, sound or code exists. Change this file only if a contract truly has to
change, and say so in the pull request. Player-facing text is Danish. Code,
comments and file names are English, apart from the Danish names fixed below.

## File ownership

| Owner                      | Files |
| -------------------------- | ----- |
| Agent A, art and sound     | `public/assets/`, `tools/art/`, `src/scenes/BootScene.ts`, `CREDITS.md`, `docs/art-contact-sheet.png` |
| Agent B, gameplay          | `src/objects/Mads.ts`, `src/features/powerups.ts`, `src/features/enemies/`, `src/features/sniff.ts` (new), `src/config.ts` |
| Agent C, levels            | `public/levels/`, `tools/` except `tools/art/`, `src/features/collectibles.ts`, `src/features/props.ts`, `src/features/helpers.ts` (new), `src/features/decor.ts` (new), `src/features/index.ts`, the level scripts in `package.json` |
| Agent D, story and screens | `src/scenes/MenuScene.ts`, `src/scenes/LevelCompleteScene.ts`, `src/scenes/VictoryScene.ts`, `src/scenes/HudScene.ts`, `src/scenes/IntroScene.ts` (new), `src/text.ts`, `src/ui.ts`, `src/touch.ts`, `src/main.ts`, `index.html` |
| Coordinator                | `src/scenes/GameScene.ts`, `src/levels.ts`, `src/levelObjects.ts`, `src/art.ts`, `src/audio.ts`, `docs/`, `README.md`, `.github/` |

A feature can grow from `src/features/name.ts` into a `src/features/name/` folder.
Don't edit files you don't own. If you need a change in one, describe it in the
pull request. B and C both need `src/features/index.ts` to import their new
files: C owns it, so B lists any new import it needs in the pull request.

## Story and level order

`src/levels.ts`: `LEVELS = ['level-1', 'level-2', 'level-3', 'boss']`. A level
unlocks when the one before it has stars. After `boss` the ending scene
`victory` plays.

| Level     | Name (in `TEXT.levelNames`) | Tileset     | Music             |
| --------- | --------------------------- | ----------- | ----------------- |
| `level-1` | Rema 1000                   | `rema`      | `music-rema`      |
| `level-2` | Søen                        | `soe`       | `music-soe`       |
| `level-3` | Legepladsen                 | `legeplads` | `music-legeplads` |
| `boss`    | Kaos-Katten                 | `legeplads` | `music-boss`      |

Scenes: `boot` → `menu` → `intro` (before `level-1`) → `game` + `hud` →
`level-complete` → next level, or `victory` after `boss`. Start a level with
`this.scene.start('game', { level })`. `victory` is the ending at home.

## Level objects

Maps have a `ground` tile layer and an `objects` object layer. Objects are found
by `name` for `spawn` and `goal`. Everything else uses the Tiled `type` field,
and the owner claims it with `registerLevelObject(type, factory)` from
`src/levelObjects.ts`. Read custom properties with `objectProperty`. Objects use
their bottom-centre as x and y. Point objects sit where feet touch the ground.

| Type              | Properties | Owner |
| ----------------- | ---------- | ----- |
| `kiks`            | none: a dog biscuit. 100 give back a heart | C |
| `gave`            | none: a hidden present. 3 per main level, 1-3 stars | C |
| `checkpoint`      | none: a Dannebrog flagpole. Frame 1 when reached | C |
| `bounce`          | `power` (optional, upward px/s, default 760): a trampoline or tyre that throws Mads up | C |
| `moving-platform` | rectangle at its start; `dx`, `dy` (px), `periodMs`. Carries Mads, stood on from above only | C |
| `helper`          | `who`: `william` or `frederik`; `mode`: `cheer` (stands and cheers), `throw` (William throws a biscuit now and then that lands as a `kiks` near Mads' path), `swing` (sits on a tyre swing that Mads can ride, like a moving platform) | C |
| `decor`           | `key`: `flag-guirlande`, `dannebrog`, `ballon`, `bil`. Looks only, no physics, drawn behind Mads | C |
| `powerup`         | `kind`: `lagkage` or `boenner` | B |
| `enemy`           | `kind`: `ansat`, `vogn`, `svane`, `maage`, `and` (see Enemies) | B |
| `chase-start`     | rectangle Mads enters; `speed` (optional, px/s): Kaos-Katten starts chasing | B |
| `chase-end`       | rectangle Mads enters: Kaos-Katten gives up | B |
| `boss`            | point where the Kaos-Katten fight happens | B |
| `scroll-speed`    | point; `speed` (px/s). A map property `scrollSpeed` makes a moving level | Coordinator |

### Enemies

| Kind    | What it is                       | Behaviour (kept from the engine) |
| ------- | -------------------------------- | -------------------------------- |
| `ansat` | Rema 1000 worker with a broom    | patrols slowly |
| `vogn`  | a runaway shopping trolley       | notices Mads, wobbles, then charges |
| `svane` | an angry swan                    | patrols, with short bursts of speed |
| `and`   | a duck                           | patrols fast and low |
| `maage` | a seagull                        | flies around its point and swoops. Its point is its feet while flying, 3-5 tiles above the floor below |

Jumping on an enemy defeats it. A bark stuns the enemy it hits. A fart stuns
everything on screen. Kaos-Katten is not an `enemy` kind: she appears only
through `chase-start` and `boss`.

### Kaos-Katten

The evil red-orange cat. In chases she runs after Mads, hisses and throws balls
of yarn (`garnnoegle`). Being caught sends Mads back to the checkpoint. In the
boss fight she jumps around the playground climbing frame, throws yarn, and gets
dizzy after each volley: that is when Mads can jump on her. 6 hits, then she
flees off screen, hissing, and the level is finished. Nobody gets hurt. A fart
makes her dizzy at once. A bark only makes her flinch. The arena needs at least
110 px of flat floor on each side of the boss point, 210 px on one side, and a
spare `boenner` power-up.

## GameScene API

- `scene.mads`, `scene.ground`, `scene.levelKey`, `scene.isFinished`,
  `scene.isAutoscroll`, `scene.goalPosition` (bottom-centre of the goal)
- `scene.setCheckpoint(x, feetY)`: where Mads returns when caught
- `scene.catchMads()`: sends Mads back to the checkpoint
- `scene.finishLevel()`: ends the level, for example when the boss is beaten
- Events on `scene.events`:
  - `mads:respawned`: reset chases and pick-ups
  - `mads:bark`, `mads:fart`, `mads:sniff`: sent by the power-up code
  - `input:action`, `input:sniff`: sent by the touch buttons in the HUD

  Remove your listeners on `Phaser.Scenes.Events.SHUTDOWN`, because scene events
  outlive a restart.

## Mads API

- `mads.takeHit()`: every source of damage calls this
- `mads.hearts`, `mads.maxHearts` (3)
- `mads.launch(speed)`, `mads.endJump()`
- `mads.powerUp`: `'lagkage'`, `'boenner'` or null. Set it with `setPowerUp(kind)`
- Events: `hit`, `defeated`
- Movement numbers in `MADS` in `src/config.ts` are copied in
  `tools/check-levels.mjs`. B tells C in the pull request before changing them.

## Controls

| Action  | Keys                     | Touch |
| ------- | ------------------------ | ----- |
| Move    | arrows, A/D              | `<` `>` |
| Jump    | Space, Up, W             | `^` |
| Bark    | X, J                     | `WUF` (farts instead while holding beans) |
| Fart    | C, K (needs `boenner`)   | `WUF` |
| Sniff   | S, L                     | `?` |
| Pause   | P, Esc                   | `II` |
| Mute    | M                        | `♪` |

## Tiles

Each tileset is 8 tiles in a single row of 32x32 tiles, loaded as
`tiles-<theme>`. The meaning of each index is fixed in `TILE` in
`src/config.ts`: 1 top, 2 fill, 3 one-way platform, 4 hazard, 5-8 decoration
that doesn't look solid. Until a tileset exists, the game uses the placeholder
`tiles`. Each level's backdrop is `bg-<tileset>`. `hjem` is used only for the
ending's backdrop `bg-hjem`.

| Theme       | Look |
| ----------- | ---- |
| `rema`      | shop floor tiles, shelves as one-way platforms, spilled things as the hazard, blue and red shop colours with a simple sign that does not copy the real logo |
| `soe`       | grass and mud, wooden bridge planks as one-way, thistles as the hazard, reeds and bulrushes |
| `legeplads` | sand, wooden logs as one-way, thistles as the hazard |
| `hjem`      | the ending only |

## Art

Code never depends on art existing. BootScene draws a plain rectangle for any
missing image, and `ensureTexture(scene, key, color, width, height)` from
`src/art.ts` does the same in code. Agent A makes the real images under these
keys at these sizes. All art is pixel art made by scripts in `tools/art/`.

| Key | Frame size | Frames |
| --- | ---------- | ------ |
| `mads` | 28x28 | 0 idle, 1-4 run, 5 jump, 6 fall, 7 bark. Wears a small party hat in every frame |
| `kaos-kat` | 40x32 | 0-3 run, 4 hiss, 5 dizzy |
| `ansat` | 28x40 | 0-1 walk |
| `vogn` | 40x32 | 0-1 roll |
| `svane` | 32x32 | 0-1 walk |
| `maage` | 28x20 | 0-1 fly |
| `and` | 28x20 | 0-1 walk |
| `william` | 24x48 | 0 idle, 1-2 cheer, 3 throw |
| `frederik` | 24x40 | 0 idle, 1-2 cheer |
| `mor` | 24x48 | 0 idle, 1-2 cheer |
| `far` | 24x52 | 0 idle, 1-2 cheer |
| `checkpoint` | 24x48 | 0 flag lowered, 1 Dannebrog raised |
| `bounce` | 64x16 | 0 resting, 1 squashed |
| `kiks`, `garnnoegle` | 16x16 | |
| `gave` | 20x20 | |
| `bark` | 20x20 | a white "WUF" wave, facing right |
| `snuse-pil` | 24x24 | an arrow pointing right |
| `powerup-lagkage`, `powerup-boenner` | 24x24 | |
| `goal` | 32x64 | a sign or gate at the end of a level |
| `moving-platform` | 96x16 | |
| `flag-guirlande` | 128x24 | a string of little Dannebrog flags |
| `dannebrog` | 24x48 | a flag on a pole |
| `ballon` | 16x24 | |
| `lagkage-stor` | 48x40 | a big birthday layer cake with Danish flags |
| `bil` | 96x40 | a white car seen from the side, no number plate |
| `tiles-<theme>` | 256x32 | see Tiles |
| `bg-rema`, `bg-soe`, `bg-legeplads`, `bg-hjem` | 640x360 | |

Animations made in BootScene: `mads-idle`, `mads-run`, `mads-jump`, `mads-fall`,
`mads-bark`, `kaos-kat-run`, `kaos-kat-hiss`, `kaos-kat-dazed`, `ansat-walk`,
`vogn-roll`, `svane-walk`, `maage-fly`, `and-walk`, `william-idle`,
`william-cheer`, `william-throw`, `frederik-idle`, `frederik-cheer`, `mor-idle`,
`mor-cheer`, `far-idle`, `far-cheer`.

### The family

Drawn from photos kept outside the repository. The characters must look like the
descriptions, but are simple pixel art that a stranger would not recognise.

- **Mads:** French bulldog, red-fawn coat, black mask around the muzzle and eyes,
  huge upright bat ears, a white patch on the chest, a black harness
- **William (12):** tall and slim, short blond hair, a navy t-shirt and navy
  joggers
- **Frederik (10):** shorter, blond hair, navy clothes, often a thumbs up
- **Mor:** long straight blonde hair, a black coat
- **Far:** short blond hair, a navy puffer jacket, grey-green trousers
- **Home:** a low flat-roofed house of dark grey brick, a black front door, a wide
  black garage door, a red-brown beech hedge, a young bare tree in a bed of
  bark, a white car in the drive with no number plate

## Sound

Keys: `sfx-jump`, `sfx-hit`, `sfx-stomp`, `sfx-kiks`, `sfx-gave`, `sfx-powerup`,
`sfx-checkpoint`, `sfx-bark`, `sfx-fart`, `sfx-sniff`, `sfx-mjav`, `sfx-hvaes`,
`sfx-bounce`, `sfx-splash`, `sfx-hurra`, `music-rema`, `music-soe`,
`music-legeplads`, `music-boss`, `music-fodselsdag` (menu and ending). Files are
`public/assets/audio/<key>.wav`, made by scripts. Play them with `playSound` and
`playMusic` from `src/audio.ts`, which do nothing when a sound is missing.

## Privacy

Never commit the photos, and never put an address, street name, coordinates or
number plate in the game or the repository. "Solbjerg", "Rema 1000", "Søen" and
"Legepladsen" are fine.
