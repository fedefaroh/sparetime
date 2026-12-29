// What a road can be laid with, for roads from the Road Maker: how each holds, how it rolls and how it looks.
// The six roads in the valley are all tar. No React.
const speck = (x, y = 0) => {
  const h = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263, 1274126177);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
const PALE = 5.5; // metres from the middle, where its paler edge begins
const mix = (from, to, share) => from + (to - from) * share;

// `hold` is the grip a car keeps there, from one that hates rough ground to one made for it; `wet` what rain leaves of
// that; `roll` how much it holds you back; `shake` how much you feel.
export const SURFACES = Object.freeze({
  tar: { name: "Tar", about: "Smooth, with a white line to follow.", hold: [1, 1], wet: 1, roll: 0, shake: 0 },
  cobbles: { name: "Cobbles", about: "Old stones. You’ll feel them, and they’re slippery in the rain.", hold: [0.9, 0.95], wet: 0.88, roll: 60, shake: 0.011 },
  gravel: { name: "Gravel", about: "Loose. The back comes round if you hurry it.", hold: [0.64, 0.94], wet: 0.97, roll: 280, shake: 0.007 },
  dirt: { name: "Dirt", about: "Two worn tracks and grass between them. Slow, and mud when it rains.", hold: [0.6, 0.92], wet: 0.8, roll: 520, shake: 0.013 },
});
export const isPaved = (id = "tar") => id === "tar";
/** How much of its grip a car keeps on it. */
export function holdOn(id, car, world) {
  if (id === "tar") return 1;
  const { hold: [least, most], wet } = SURFACES[id];
  return mix(least, most, Math.max(0, Math.min(1, (car.rough - 0.25) / 0.72))) * (world.puddles ? wet : 1);
}
export const rollOn = (id) => SURFACES[id].roll;
export const shakeOf = (id) => SURFACES[id]?.shake ?? 0;

/** How light it is, `m` metres right of the middle and `spot` along. `metre` is how many pixels a metre is there. The edges
 * are always paler than the ground beside them, so you can see where it goes without a line. */
export function drawnAs(id, m, spot, metre) {
  const side = Math.abs(m);
  const edge = side > PALE ? 0.24 : 0;
  if (id === "cobbles") {
    const row = spot / 0.34;
    const stone = m / 0.3 + (Math.floor(row) % 2) * 0.5 + 40;
    const joint = metre > 16 && (row - Math.floor(row) < 0.16 || stone - Math.floor(stone) < 0.14);
    return (0.34 + speck(Math.floor(stone), Math.floor(row)) * (metre > 8 ? 0.16 : 0.08) + (side > PALE ? 0.3 : 0)) * (joint ? 0.5 : 1);
  }
  const worn = Math.abs(side - 1.9) < 0.75; // where wheels have been
  if (id === "gravel") return (worn ? 0.4 : 0.52) + (speck(Math.floor(m * 15), Math.floor(spot * 9)) - 0.5) * 0.26 + edge;
  const grass = side < 0.8;
  return (worn ? 0.36 : grass ? 0.16 : 0.27) + (speck(Math.floor(m * 9), Math.floor(spot * 6)) - 0.5) * 0.14 + edge * 1.1;
}
