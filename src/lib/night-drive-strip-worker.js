// Draws one upright strip of Night Drive's picture, away from the page, so several can share the work of a fine one.
import { drawDrive } from "./night-drive-draw.js";
import { Light } from "./night-drive-light.js";
import { drawPulledOver } from "./night-drive-pulled-over.js";
import { keepRoad } from "./night-drive-roads.js";

let picture = null;

globalThis.onmessage = ({ data: { road, frame, scene, width, height, from, to, spill, pixels } }) => {
  if (road) keepRoad(road); // one from the Road Maker, which only the page knows about
  if (!scene) return;
  const began = performance.now();
  if (picture?.width !== width || picture.height !== height) picture = new Light(width, height);
  // A little more than its own is drawn, for what the wet road shows of the strip next door.
  drawScene(picture.strip(from - spill, to + spill), scene);
  const out = pixels?.byteLength === (to - from) * height * 4 ? pixels : new ArrayBuffer((to - from) * height * 4);
  picture.cut(from, to, new Uint32Array(out));
  globalThis.postMessage({ frame, pixels: out, took: performance.now() - began }, [out]);
};

/** `scene` is everything there is to see: { drive, camera, look }, or with `pulled` the car from outside. */
function drawScene(p, { drive, camera, look, pulled }) {
  if (pulled) drawPulledOver(p, drive, camera, look);
  else drawDrive(p, drive, camera, look);
}
