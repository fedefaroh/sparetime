import { useLayoutEffect, useRef } from "react";
import { COMING_MS, COMING_BACK_MS, paneTimes } from "@/lib/entrance-transition";
import { forgetGlass, leftGlass } from "@/lib/left-glass";
import { paneSound } from "@/lib/system-sounds";

/**
 * Coming in from the entrance: the misted window you were looking through draws back to where it stands on the wall,
 * and the room grows out from around it, both as one movement, with four soft notes. Any key, click or tap ends it at
 * once. Never with reduced motion. Gives the ref for the place the glass hangs; `plan` is null until the room is ready.
 */
export function useComingIn({ arriving, returning, plan, roomRef, onArrived }) {
  const glassRef = useRef(null);

  // The glass is up before anything else, so the picture never breaks.
  useLayoutEffect(() => {
    const glass = arriving ? leftGlass() : null;
    if (glass) glassRef.current.replaceChildren(glass.canvas);
    if (glass) Object.assign(glass.canvas.style, { top: `${glass.height - parseFloat(glass.canvas.style.height)}px` });
  }, [arriving]);

  useLayoutEffect(() => {
    if (!arriving || !plan) return undefined;
    const glass = leftGlass();
    const [room, sheet] = [roomRef.current, glassRef.current];
    if (!glass || !room.animate) {
      onArrived();
      return undefined;
    }
    const { x, y, w, h } = Object.fromEntries(Object.entries(plan.window).map(([side, n]) => [side, n * plan.scale]));
    const [across, down] = [glass.width / w, glass.height / h];
    const time = { duration: returning ? COMING_BACK_MS : COMING_MS, easing: "cubic-bezier(.3,0,.2,1)", fill: "both" };
    const moves = [
      room.animate([{ transform: `translate(${-x * across}px, ${-y * down}px) scale(${across}, ${down})` }, { transform: "none" }], time),
      sheet.animate([{ transform: "none" }, { transform: `translate(${x}px, ${y}px) scale(${1 / across}, ${1 / down})` }], time),
      sheet.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0, offset: 0.8 }, { opacity: 0 }], { ...time, easing: "linear" }),
    ];
    const wall = getComputedStyle(sheet).backgroundColor; // the wall under the window goes first
    moves.push(sheet.animate([{ backgroundColor: wall }, { backgroundColor: "transparent", offset: 0.5 }, { backgroundColor: "transparent" }], { ...time, easing: "linear" }));
    const notes = paneTimes(returning).map((at, index) => setTimeout(() => paneSound(index, returning), at));
    const done = () => {
      forgetGlass();
      onArrived();
    };
    moves[0].onfinish = done;
    window.addEventListener("pointerdown", done, true);
    window.addEventListener("keydown", done, true);
    return () => {
      moves.forEach((move) => {
        move.onfinish = null;
        move.cancel();
      });
      notes.forEach(clearTimeout);
      window.removeEventListener("pointerdown", done, true);
      window.removeEventListener("keydown", done, true);
    };
  }, [arriving, returning, plan, roomRef, onArrived]);

  return glassRef;
}
