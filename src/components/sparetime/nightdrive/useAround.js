import { useEffect, useState } from "react";
import { isAround } from "@/lib/night-drive-seen";

const NONE = Object.freeze({ of: null, world: null, failed: false });
const SLICE = 8; // ms of making it at a time, so nothing else on the page is kept waiting
const KEPT = 60_000; // ms it's kept once nobody's looking
let place = null; // { id, making, world, failed, users, timer }: there's never more than one
let start = 0;

/** Lets the page get on with things, if it's been kept waiting. */
async function breathe() {
  if (performance.now() - start < SLICE) return;
  await new Promise((done) => { setTimeout(done, 0); });
  start = performance.now();
}
function letGo(one) {
  if (place === one) place = null;
  one.world?.close();
}
function hold(id) {
  const one = id.replace(/-back$/, "");
  if (place && place.id !== one) letGo(place);
  if (!place) {
    const made = { id: one, users: 0, world: null, failed: false, timer: null };
    place = made;
    start = performance.now();
    made.making = import("@/lib/night-drive-around").then(({ createAround }) => createAround(one, breathe)).then((world) => {
      if (place !== made) world.close();
      else made.world = world;
    }).catch(() => { made.failed = true; });
  }
  const mine = place;
  clearTimeout(mine.timer);
  mine.users += 1;
  return [mine, () => {
    mine.users -= 1;
    if (!mine.users) mine.timer = setTimeout(() => letGo(mine), KEPT);
  }];
}

/** A road you can look all the way round on, made as soon as it's likely to be wanted: { world, failed }. Neither yet while it's being made. */
export function useAround(id) {
  const [state, setState] = useState(NONE); // `of` is the road it's about, which may be the one before
  const round = isAround(id) ? id.replace(/-back$/, "") : null;
  useEffect(() => {
    if (!round) return undefined;
    const [mine, release] = hold(round);
    let gone = false;
    let canvas = null;
    const lost = (event) => {
      event.preventDefault();
      mine.failed = true;
      if (place === mine) place = null;
      setState({ of: round, world: null, failed: true });
    };
    mine.making.then(() => {
      if (gone) return;
      canvas = mine.world?.canvas;
      canvas?.addEventListener("webglcontextlost", lost);
      setState({ of: round, world: mine.world, failed: mine.failed });
    });
    return () => {
      gone = true;
      canvas?.removeEventListener("webglcontextlost", lost);
      release();
      setState(NONE);
    };
  }, [round]);
  return state.of === round ? state : NONE; // never one that's being put away
}
