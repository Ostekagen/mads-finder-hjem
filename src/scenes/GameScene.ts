import Phaser from 'phaser';
import { setUpCamera, setViewLeft, showArt, viewInset, viewLeft } from '../art';
import { playMusic } from '../audio';
import { ART_SCALE, TILE, TILE_SIZE } from '../config';
import { getLevelStats, saveStars } from '../features/collectibles';
import { createLevelObjects, findLevelObject, objectProperty } from '../levelObjects';
import { isBossLevel } from '../levels';
import { Mads, MadsInput } from '../objects/Mads';
import { touch } from '../touch';
import '../features';

const FALL_MARGIN = 64;
const CAMERA_LIFT = 60;
const COMPLETE_DELAY_MS = 700;
// In a moving level, a mads past this share of the screen pulls it along faster,
// and after being caught the screen starts with the mads this far from its left edge.
const SCROLL_PULL_SHARE = 0.7;
const SCROLL_RESPAWN_LEAD = 200;
// The screen waits this long after the start or a catch before it moves.
const SCROLL_START_DELAY_MS = 1000;

interface ScrollMark {
  x: number;
  speed: number;
}

export class GameScene extends Phaser.Scene {
  mads!: Mads;
  ground!: Phaser.Tilemaps.TilemapLayer;

  private levelName = '';
  private goal = new Phaser.Math.Vector2();
  private checkpoint = new Phaser.Math.Vector2();
  private keys!: Record<'left' | 'right' | 'a' | 'd' | 'up' | 'w' | 'space', Phaser.Input.Keyboard.Key>;
  private levelHeight = 0;
  private finished = false;
  // Moving levels: the screen scrolls at baseScrollSpeed px/s, changing at each mark it passes.
  private baseScrollSpeed = 0;
  private scrollMarks: ScrollMark[] = [];
  private scrollStartsAt = 0;
  // Kept here unrounded, because the camera rounds its own position down every frame.
  private scrollPosition = 0;

  constructor() {
    super('game');
  }

  get isFinished() {
    return this.finished;
  }

  get isAutoscroll() {
    return this.baseScrollSpeed > 0;
  }

  get levelKey() {
    return this.levelName;
  }

  // Where the level's goal is, for Mads' sniff arrow.
  get goalPosition() {
    return this.goal;
  }

  create(data: { level: string }) {
    this.finished = false;
    this.levelName = data.level;
    const camera = setUpCamera(this, true);
    const map = this.make.tilemap({ key: data.level });
    const tilesetName = map.tilesets[0].name;
    const texture = this.textures.exists(`tiles-${tilesetName}`) ? `tiles-${tilesetName}` : 'tiles';
    // The level's own map, 32 px tiles, is what everything collides with and reads. It is
    // hidden: a copy of it with the tiles' art size shows the tiles at half size on top.
    const artTileSize = TILE_SIZE * ART_SCALE;
    const tileset = map.addTilesetImage(tilesetName, texture, artTileSize, artTileSize);
    const ground = tileset && map.createLayer('ground', tileset);
    if (!ground) throw new Error(`Level ${data.level} needs a "ground" layer and a tileset`);
    this.ground = ground.setVisible(false);
    this.addTileArt(data.level, texture);

    if (this.textures.exists(`bg-${tilesetName}`)) {
      // Fixed to the screen. The camera zooms around its middle, so the screen's
      // top-left corner is not at 0, 0.
      const inset = viewInset(camera);
      showArt(this.add.image(inset.x, inset.y, `bg-${tilesetName}`)).setOrigin(0).setScrollFactor(0).setDepth(-10);
    }
    playMusic(this, isBossLevel(data.level) ? `music-${data.level}` : `music-${tilesetName}`);

    ground.setCollision([TILE.top, TILE.fill]);
    ground.forEachTile((tile) => {
      if (tile.index === TILE.oneWay) tile.setCollision(false, false, true, false);
    });

    const spawn = findLevelObject(map, 'spawn');
    this.setCheckpoint(spawn.x ?? 0, spawn.y ?? 0);
    this.mads = new Mads(this, this.checkpoint.x, this.checkpoint.y);
    this.mads.on('defeated', () => this.catchMads());
    this.physics.add.collider(this.mads, ground);

    const goalPoint = findLevelObject(map, 'goal');
    this.goal.set(goalPoint.x ?? 0, goalPoint.y ?? 0);
    const goal = showArt(this.physics.add.staticImage(goalPoint.x ?? 0, (goalPoint.y ?? 0) - 32, 'goal')).refreshBody();
    this.physics.add.overlap(this.mads, goal, () => this.finishLevel());

    this.levelHeight = map.heightInPixels;
    // The bottom stays open, so the mads can fall into pits.
    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels + FALL_MARGIN * 2);
    this.physics.world.setBoundsCollision(true, true, false, false);

    camera.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.setUpScrolling(map);
    if (this.isAutoscroll) {
      // Follow up and down only. The update loop moves the screen sideways.
      camera.startFollow(this.mads, true, 0, 0.15);
      this.placeScreenAtCheckpoint();
    } else {
      camera.startFollow(this.mads, true, 0.15, 0.15);
      camera.setDeadzone(60, 60);
      // Mads sits below the middle of the screen, so more of the level above him shows.
      camera.setFollowOffset(0, CAMERA_LIFT);
    }

    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard!.addKeys({
      left: K.LEFT, right: K.RIGHT, a: K.A, d: K.D, up: K.UP, w: K.W, space: K.SPACE,
    }) as typeof this.keys;

    createLevelObjects(this, map);
    this.scene.launch('hud');
  }

  update(time: number, delta: number) {
    if (this.finished) return;
    this.mads.move(this.readInput(), time);
    if (this.isAutoscroll) this.updateScrolling(delta);
    if (this.ground.getTileAtWorldXY(this.mads.x, this.mads.y)?.index === TILE.hazard) {
      this.mads.takeHit();
    }
    if (this.mads.y > this.levelHeight + FALL_MARGIN) this.catchMads();
  }

  // The mads returns here when caught. Pass the point its feet should touch.
  setCheckpoint(x: number, feetY: number) {
    this.checkpoint.set(x, feetY - 14);
  }

  // Sends the mads back to the latest checkpoint. Listen for
  // 'mads:respawned' on the scene's events to reset anything chasing it.
  catchMads() {
    this.mads.respawn(this.checkpoint.x, this.checkpoint.y);
    if (this.isAutoscroll) this.placeScreenAtCheckpoint();
    this.events.emit('mads:respawned');
  }

  finishLevel() {
    if (this.finished) return;
    this.finished = true;
    this.mads.setAcceleration(0, 0).setVelocity(0, 0);
    const stats = getLevelStats(this);
    saveStars(this.levelName, stats.stars);
    this.time.delayedCall(COMPLETE_DELAY_MS, () => {
      this.scene.launch('level-complete', { level: this.levelName, stats });
    });
  }

  // Draws the ground with art at ART_SCALE: the same map with its tiles ART_SCALE times as
  // big, scaled down to fit the level. Only for looks: the hidden layer does the work.
  private addTileArt(level: string, texture: string) {
    const key = `${level}@art`;
    if (!this.cache.tilemap.exists(key)) {
      const { format, data } = this.cache.tilemap.get(level);
      const art = structuredClone(data);
      art.tilewidth *= ART_SCALE;
      art.tileheight *= ART_SCALE;
      art.layers = art.layers.filter((layer: { type: string }) => layer.type === 'tilelayer');
      for (const tileset of art.tilesets) {
        for (const field of ['tilewidth', 'tileheight', 'imagewidth', 'imageheight', 'margin', 'spacing']) {
          if (typeof tileset[field] === 'number') tileset[field] *= ART_SCALE;
        }
      }
      this.cache.tilemap.add(key, { format, data: art });
    }
    const map = this.make.tilemap({ key });
    const tileset = map.addTilesetImage(map.tilesets[0].name, texture);
    const layer = tileset && map.createLayer('ground', tileset);
    layer?.setScale(1 / ART_SCALE);
  }

  // A map property "scrollSpeed" makes a moving level. Objects of type "scroll-speed"
  // change the speed once the middle of the screen passes them.
  private setUpScrolling(map: Phaser.Tilemaps.Tilemap) {
    // Phaser gives an empty object, not a list, when a map has no properties.
    const properties = Array.isArray(map.properties) ? (map.properties as { name: string; value: unknown }[]) : [];
    this.baseScrollSpeed = Number(properties.find((p) => p.name === 'scrollSpeed')?.value ?? 0);
    this.scrollMarks = (map.getObjectLayer('objects')?.objects ?? [])
      .filter((object) => object.type === 'scroll-speed')
      .map((object) => ({ x: object.x ?? 0, speed: Number(objectProperty(object, 'speed') ?? this.baseScrollSpeed) }))
      .sort((a, b) => a.x - b.x);
  }

  // scrollPosition is the left edge of the screen in the world, and the screen is
  // camera.displayWidth wide: the camera's width is in canvas pixels.
  private placeScreenAtCheckpoint() {
    const camera = this.cameras.main;
    const lastScrollX = this.physics.world.bounds.width - camera.displayWidth;
    this.scrollPosition = Phaser.Math.Clamp(this.checkpoint.x - SCROLL_RESPAWN_LEAD, 0, lastScrollX);
    setViewLeft(camera, this.scrollPosition);
    this.scrollStartsAt = this.time.now + SCROLL_START_DELAY_MS;
  }

  private updateScrolling(delta: number) {
    if (this.time.now < this.scrollStartsAt) return;
    const camera = this.cameras.main;
    const middle = this.scrollPosition + camera.displayWidth / 2;
    const speed = this.scrollMarks.filter((mark) => mark.x <= middle).at(-1)?.speed ?? this.baseScrollSpeed;
    const lastScrollX = this.physics.world.bounds.width - camera.displayWidth;
    this.scrollPosition = Math.min(lastScrollX, this.scrollPosition + (speed * delta) / 1000);
    setViewLeft(camera, this.scrollPosition);

    const { body } = this.mads;
    // A mads running ahead pulls the screen along, so a jump is never stopped at the right edge.
    const pullLine = this.scrollPosition + camera.displayWidth * SCROLL_PULL_SHARE;
    if (body.right > pullLine) {
      this.scrollPosition = Math.min(lastScrollX, this.scrollPosition + body.right - pullLine);
      setViewLeft(camera, this.scrollPosition);
    }
    // Falling behind the left edge counts as caught.
    if (body.right < viewLeft(camera)) this.catchMads();
  }

  private readInput(): MadsInput {
    const { left, right, a, d, up, w, space } = this.keys;
    return {
      left: left.isDown || a.isDown || touch.left,
      right: right.isDown || d.isDown || touch.right,
      jump: up.isDown || w.isDown || space.isDown || touch.jump,
    };
  }
}
