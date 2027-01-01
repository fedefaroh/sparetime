// Shares out the drawing of Night Drive's picture. Each worker draws an upright strip of it, the strips are made wider or narrower
// until they all take as long as each other, and the page puts them together. No React.
import { isMade } from "./night-drive-roads.js";

export const SPILL = 12; // columns more than its own that each strip draws, each side
const [LEAST, MOST] = [2, 5]; // workers
const EVEN_UP = 24; // pictures between one evening up of the strips and the next
const NARROWEST = 32; // columns
const WARM = 40; // pictures before their time counts: the first few have everything to work out
const FEW = 60; // so many pictures between one look at how it's keeping up and the next
const [DUE, MANY, QUICK] = [16.6, 0.3, 7]; // ms each has to be ready in. Fewer pixels when more than MANY of them are late, more when they'd all still take less than QUICK

/** How many workers a machine with this many cores should have, leaving some for the page. None if it hasn't enough to be worth it. */
export const workersFor = (cores) => (cores >= 4 ? Math.max(LEAST, Math.min(MOST, cores - 2)) : 0);

/** Where the strips meet, evenly across: always on a fourth column, so the weave of grays carries straight on. */
export const evenly = (width, count) => Array.from({ length: count + 1 }, (_, i) => (i === count ? width : Math.round((i * width) / count / 4) * 4));

/** Moves where they meet so each has the same work, going by how long each `took`. */
export function balanced(edges, took) {
  const [count, width] = [took.length, edges.at(-1)];
  const share = took.reduce((sum, ms) => sum + ms, 0) / count;
  if (!(share > 0)) return edges;
  const next = [0];
  let [strip, spent] = [0, 0]; // walking across, by the time it takes
  for (let i = 1; i < count; i += 1) {
    while (strip < count - 1 && spent + took[strip] < share * i) spent += took[strip++];
    const place = edges[strip] + ((share * i - spent) / took[strip]) * (edges[strip + 1] - edges[strip]);
    const eased = edges[i] + (place - edges[i]) * 0.5;
    next.push(Math.max(next[i - 1] + NARROWEST, Math.min(width - (count - i) * NARROWEST, Math.round(eased / 4) * 4)));
  }
  return [...next, width];
}

/**
 * The same where the graphics chip draws it, by the ms between one picture and the next: { step, calm, wait }. Too slow and it's a step coarser.
 * Once it's kept up for `wait` looks running it's a step finer, and each time that turns out to be too much it waits twice as long.
 */
export function nextStep({ step, calm = 0, wait = 3, tried = false }, ms, { slow, easy, fewest }) {
  if (ms > slow) return { step: Math.min(fewest, step + 1), calm: 0, wait: tried ? Math.min(96, wait * 2) : wait, tried: false };
  if (ms > easy || !step) return { step, calm: 0, wait, tried: tried && step > 0 };
  return calm + 1 < wait ? { step, calm: calm + 1, wait, tried } : { step: step - 1, calm: 0, wait, tried: true };
}

/**
 * The same, for a screen that might only be showing so many pictures a second whatever's in them, as one does to save a battery. If two steps coarser
 * hasn't made them come any sooner then it was never the picture: it goes back to where it was. From then on only a good deal slower than that is too slow, and one bad moment is made up for.
 */
export function heldStep({ held = 0, from = null, ...pace }, ms, limits) {
  if (held && ms > limits.slow) {
    const { step, calm = 0, wait = 3, tried = false } = pace;
    if (ms > held * 1.3) return step === limits.fewest ? { step, calm: 0, wait, tried: false, held: ms, from: null } : { step: step + 1, calm: 0, wait: tried ? Math.min(96, wait * 2) : wait, tried: false, held, from: null };
    return !step ? { step, calm: 0, wait, tried: false, held, from: null } : calm + 1 < wait ? { step, calm: calm + 1, wait, tried, held, from: null } : { step: step - 1, calm: 0, wait, tried: true, held, from: null };
  }
  if (ms <= limits.slow) return { ...nextStep(pace, ms, limits), held: 0, from: null };
  const start = from ?? { step: pace.step, ms }, last = pace.step === limits.fewest; if (pace.step > start.step && (pace.step >= start.step + 2 || last) && ms > start.ms * 0.88) return { step: start.step, calm: 0, wait: pace.wait ?? 3, tried: false, held: ms, from: null };
  return { ...nextStep(pace, ms, limits), held: 0, from: ms < start.ms * 0.88 ? { step: pace.step, ms } : start };
}

/** Which of `sizes` to draw at next, the finest first, when this share of the pictures at `now` came `late` and they took `ms`. Machines slow down when there's less to do, so
 * how long it takes is no reason to go coarser if they still come in time. */
export function nextSize(sizes, now, { late, ms }) {
  if (late > MANY) return Math.min(sizes.length - 1, now + 1);
  return now > 0 && ms * (sizes[now - 1] / sizes[now]) < QUICK ? now - 1 : now;
}

/**
 * The workers, or null where there can't be any. `onPicture(strips)` is given each picture as [{ from, to, pixels }], `onPace({ late, ms })` how
 * it's been keeping up: see nextSize, `steady` leaves the strips where they start, for a worker that keeps what it has drawn, and `onFail` is told if they can't be used after all.
 */
export function createShare(count, { onPicture, onPace, onFail, steady = false, spill = SPILL }) {
  if (!count || typeof Worker === "undefined") return null;
  const workers = [];
  const close = () => workers.splice(0).forEach((worker) => worker.terminate());
  let [size, edges, frame, waiting, next, known] = [null, null, 0, 0, null, null];
  let strips = [];
  let spare = [];
  let took = [];
  let [made, sent, spent, late] = [0, 0, 0, 0]; // pictures at this size, when the last was sent for, how long they've taken since anybody looked, and how many were too slow

  const send = () => {
    const { width, height, scene, road } = next();
    next = null;
    if (size?.width !== width || size.height !== height) {
      [size, edges, spare, took, made, spent, late] = [{ width, height }, evenly(width, workers.length), [], workers.map(() => 0), 0, 0, 0];
    }
    const own = scene.drive && isMade(scene.drive.road) && known !== road ? road : null;
    known = own ?? known;
    [frame, waiting, strips] = [frame + 1, workers.length, []];
    workers.forEach((worker, i) => {
      const pixels = spare[i];
      worker.postMessage({ road: own, frame, scene, width, height, from: edges[i], to: edges[i + 1], spill, pixels }, pixels ? [pixels] : []);
      strips[i] = { from: edges[i], to: edges[i + 1], pixels: null };
    });
    spare = [];
    sent = performance.now();
  };
  const back = (i, { frame: which, pixels, took: ms }) => {
    if (which !== frame || !workers.length) return;
    strips[i].pixels = pixels;
    took[i] = took[i] ? took[i] * 0.85 + ms * 0.15 : ms;
    waiting -= 1;
    if (waiting) return;
    onPicture(strips, size);
    spare = strips.map((strip) => strip.pixels);
    made += 1;
    const whole = performance.now() - sent;
    if (made > WARM) [spent, late] = [spent + whole, late + (whole > DUE ? 1 : 0)];
    if (made === WARM) took = took.map(() => 0);
    else if (!steady && made % EVEN_UP === 0) edges = balanced(edges, took);
    if (made > WARM && (made - WARM) % FEW === 0) {
      onPace({ late: late / FEW, ms: spent / FEW });
      [spent, late] = [0, 0];
    }
    if (next && workers.length) send();
  };
  try {
    for (let i = 0; i < count; i += 1) {
      const worker = new Worker(new URL("./night-drive-strip-worker.js", import.meta.url), { type: "module" });
      worker.onmessage = ({ data }) => back(i, data);
      worker.onerror = () => {
        if (!workers.length) return;
        close();
        onFail();
      };
      workers.push(worker);
    }
  } catch {
    close();
    return null;
  }
  return {
    close,
    /** Draws what `scene()` gives, { width, height, scene, road }, now, or as soon as the picture before it is done. Only the last one asked for is drawn. */
    draw(scene) {
      if (!workers.length) return;
      next = scene;
      if (!waiting) send();
    },
  };
}
