import Phaser from 'phaser';
import { ART_SCALE, GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from './config';

// All art is drawn at ART_SCALE pixels per world unit. Sizes in code are world units, as if
// the art were drawn at 1x: Mads is 28x28 in the world, from a 56x56 frame.

// The scale that shows art at `scale` times its world size.
export function artScale(scale = 1) {
  return scale / ART_SCALE;
}

// Shows an image or sprite made from art at `scale` times its world size. Use it for every
// game object made from a texture. A static physics body then needs refreshBody().
export function showArt<T extends Phaser.GameObjects.Components.Transform>(object: T, scale = 1, scaleY = scale): T {
  object.setScale(scale / ART_SCALE, scaleY / ART_SCALE);
  return object;
}

// Sets an arcade body's box in world units, measured on the art at its normal size:
// width, height and offset from the frame's top-left corner. Phaser takes these in texture
// pixels, so they are multiplied by ART_SCALE here.
export function setBodyBox(body: Phaser.Physics.Arcade.Body, width: number, height: number, offsetX: number, offsetY: number) {
  // Picks up the sprite's current scale first, as setSize uses it at once.
  body.updateBounds();
  return body.setSize(width * ART_SCALE, height * ART_SCALE, false).setOffset(offsetX * ART_SCALE, offsetY * ART_SCALE);
}

// The same as setBodyBox for a round body.
export function setBodyCircle(body: Phaser.Physics.Arcade.Body, radius: number, offsetX: number, offsetY: number) {
  body.updateBounds();
  return body.setCircle(radius * ART_SCALE, offsetX * ART_SCALE, offsetY * ART_SCALE);
}

// Returns a texture key, drawing a plain rectangle if the real art is missing. Width and
// height are world units: the placeholder is drawn at ART_SCALE, like real art.
export function ensureTexture(scene: Phaser.Scene, key: string, color: number, width: number, height: number) {
  if (!scene.textures.exists(key)) {
    const g = scene.add.graphics();
    g.fillStyle(color).fillRect(0, 0, width * ART_SCALE, height * ART_SCALE);
    g.generateTexture(key, width * ART_SCALE, height * ART_SCALE);
    g.destroy();
  }
  return key;
}

// Every scene's main camera zooms by RENDER_SCALE, so GAME_WIDTH x GAME_HEIGHT world units
// fill the canvas. The origin stays in the middle, as Phaser's follow, deadzone, bounds and
// worldView (which tile culling uses) all assume. A scene that doesn't scroll is centred on
// the 640x360 screen, so its scrollX and scrollY are negative.
export function setUpCamera(scene: Phaser.Scene, follows = false) {
  const camera = scene.cameras.main.setZoom(RENDER_SCALE);
  if (!follows) camera.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
  return camera;
}

// The left edge of what the camera shows, in world units, and the way back to scrollX.
// With the origin in the middle and a zoom, scrollX is not the left edge.
export function viewLeft(camera: Phaser.Cameras.Scene2D.Camera) {
  return camera.scrollX + viewInset(camera).x;
}

export function setViewLeft(camera: Phaser.Cameras.Scene2D.Camera, left: number) {
  camera.scrollX = left - viewInset(camera).x;
}

// Where an object with scrollFactor 0 goes to sit at the top-left corner of the screen.
export function viewInset(camera: Phaser.Cameras.Scene2D.Camera) {
  return {
    x: (camera.width - camera.displayWidth) * camera.originX,
    y: (camera.height - camera.displayHeight) * camera.originY,
  };
}
