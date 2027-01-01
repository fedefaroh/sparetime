import { useEffect, useRef, useState } from "react";

const SLICE = 14; // ms of making it at a time
const KEPT = 60_000; // ms it's kept once nobody's looking
// What draws it is sent for as soon as Night Drive is, so it's here by the time it's wanted.
const sentFor = typeof window === "undefined" ? null : import("@/lib/night-drive-around-fork").catch(() => null);
let place = null; // { making, world, users, timer }
let start = 0;

async function breathe() {
  if (performance.now() - start < SLICE) return;
  await new Promise((done) => { setTimeout(done, 0); });
  start = performance.now();
}
function hold() {
  if (!place) {
    const made = { users: 0, world: null, timer: null };
    place = made;
    start = performance.now();
    made.making = Promise.resolve(sentFor).then((drawing) => drawing.createFork(breathe)).then((world) => {
      if (place === made) made.world = world;
      else world.close();
    }).catch(() => { if (place === made) place = null; });
  }
  const mine = place;
  clearTimeout(mine.timer);
  mine.users += 1;
  return [mine, () => {
    mine.users -= 1;
    if (mine.users) return;
    mine.timer = setTimeout(() => {
      if (place === mine) place = null;
      mine.world?.close();
    }, KEPT);
  }];
}

/** The place where the road splits, ready for a picture `width` by `height` with `car` in it: { world, failed }. Neither while it's being made. `next` is the road likely to be wanted after it, which is surveyed while it's still dark. */
export function useFork(width, height, car, next) {
  const [state, setState] = useState({ world: null, failed: false });
  const first = useRef({ width, height, car, next });
  useEffect(() => {
    const [mine, release] = hold();
    let gone = false;
    let canvas = null;
    const lost = (event) => {
      event.preventDefault();
      if (place === mine) place = null;
      setState({ world: null, failed: true });
    };
    (async () => {
      await mine.making;
      if (gone) return;
      if (!mine.world) { setState({ world: null, failed: true }); return; }
      const { width: w, height: h, car: who, next: road } = first.current;
      await mine.world.ready(w, h, who);
      if (road) {
        const [{ landOf }, { findRoad }, { fieldMap, hasField }] = await Promise.all([import("@/lib/night-drive-land"), import("@/lib/night-drive-roads"), import("@/lib/night-drive-field")]);
        const after = findRoad(road.replace(/-back$/, ""));
        landOf(after);
        if (hasField(after)) fieldMap(after);
      }
      if (gone) return;
      canvas = mine.world.canvas;
      canvas.addEventListener("webglcontextlost", lost);
      setState({ world: mine.world, failed: false });
    })().catch(() => !gone && setState({ world: null, failed: true }));
    return () => {
      gone = true;
      canvas?.removeEventListener("webglcontextlost", lost);
      release();
    };
  }, []);
  return state;
}
