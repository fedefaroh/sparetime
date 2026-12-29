import { useLayoutEffect, useRef } from "react";
import { COMING_MS, COMING_BACK_MS, clearsAt, paneTimes } from "@/lib/entrance-transition";
import { journey } from "@/lib/entrance-journey";
import { forgetEntrance, leftEntrance } from "@/lib/left-glass";
import { paneSound } from "@/lib/system-sounds";

/**
 * Coming in: the computer's casing goes past the edges of your own screen, so what you're holding takes its place. The
 * window it was round settles back to the wall of the room inside, its mist clearing outward from the key, and what stood
 * on the lip goes with it to the sill. One movement, with four soft notes. Any key, click or tap ends it at once. Never
 * with reduced motion. Gives the ref for the place the entrance is laid; `plan` and `stand` (home-room.js) are null until
 * the room is ready.
 */
export function useComingIn({ arriving, returning, plan, stand, roomRef, onArrived }) {
  const layerRef = useRef(null);

  // The entrance is up before anything else, so the picture never breaks.
  useLayoutEffect(() => {
    const was = arriving ? leftEntrance() : null;
    if (was) layerRef.current.replaceChildren(was.element);
  }, [arriving]);

  useLayoutEffect(() => {
    if (!arriving || !plan) return undefined;
    const was = leftEntrance();
    const room = roomRef.current;
    if (!was || !room.animate) {
      onArrived();
      return undefined;
    }
    const { element, plan: machine, glass } = was;
    const duration = returning ? COMING_BACK_MS : COMING_MS;
    element.style.background = "transparent";
    const moves = journey({ element, machine, room, plan, stand, left: room.offsetLeft, top: room.offsetTop }, { duration }); // the room keeps clear of a phone's notch

    // The mist goes outward from the key, in the picture's own pixels.
    const canvas = element.querySelector('[data-part="glass"] canvas');
    const context = canvas?.getContext("2d");
    const image = context?.createImageData(glass.width, glass.height);
    const out = image && new Uint32Array(image.data.buffer);
    const wave = clearsAt(machine);
    const began = performance.now();
    let frame = 0;
    const clear = () => {
      const passed = Math.min(1, (performance.now() - began) / (duration * 0.6));
      wave(out, glass, passed);
      context.putImageData(image, 0, 0);
      if (passed < 1) frame = requestAnimationFrame(clear);
    };
    if (context) clear();

    const notes = paneTimes(returning).map((at, index) => setTimeout(() => paneSound(index, returning), at));
    const done = () => {
      forgetEntrance();
      onArrived();
    };
    moves[0].onfinish = done;
    window.addEventListener("pointerdown", done, true);
    window.addEventListener("keydown", done, true);
    return () => {
      cancelAnimationFrame(frame);
      moves.forEach((move) => {
        move.onfinish = null;
        move.cancel();
      });
      notes.forEach(clearTimeout);
      window.removeEventListener("pointerdown", done, true);
      window.removeEventListener("keydown", done, true);
    };
  }, [arriving, returning, plan, stand, roomRef, onArrived]);

  return layerRef;
}
