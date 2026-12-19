# Credits

## Third-party assets

None. If Kenney or OpenGameArt files are added later, list each one here with its
source URL and licence. Only CC0 assets may be used.

## Generated art and sound

All sprites, tilesets, backdrops, sound effects and music in `public/assets/` are
original and made by the scripts in `tools/art/`, with no dependencies. Every image is
drawn at twice the size it is shown in the game (Mads is 56x56, backdrops 1280x720):

```sh
node tools/art/build-art.mjs    # sprites, tilesets, backdrops, contact sheet in docs/
node tools/art/build-audio.mjs  # sound effects and music loops
```

- `heroes.mjs`: Mads and the family (William, Frederik, mor and far)
- `enemies.mjs`: Kaos-Katten, the Rema 1000 worker, the shopping trolley, swan, gull and duck
- `items.mjs`: biscuits, presents, power-ups, flags, balloons, the birthday cake and the car
- `tilesets.mjs`, `backdrops.mjs`: Rema 1000, Søen, Legepladsen and home
- `build-audio.mjs`, `synth.mjs`: chiptune sound effects and music, including an
  original birthday march (`music-fodselsdag`)

The family and places are drawn from private photos kept outside the repository, as
simple pixel art. The shop sign is plain pixel letters, not the real logo.

The engine and its tools come from Chicken Run Away.
