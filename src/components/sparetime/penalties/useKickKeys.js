import { useEffect } from "react";
import { VIEW_W, aimAt, kick, setBend, startCharge, stepAim } from "@/lib/penalties-engine";

const BENDS = [0, -1, 1];
const KICKS = ["Space", "KeyS"]; // S is what shoots in every sport at the Sports Ground

/**
 * Taking a kick with the keys, while `live`: arrows aim, Space or S is held and let go, B bends it, and P or Escape
 * pauses. `act(change)` makes a change to the run. Gives back what to do with a pointer on the picture, which aims.
 */
export function useKickKeys({ live, act, onPause }) {
  useEffect(() => {
    if (!live) return undefined;
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape" || event.code === "KeyP") {
        event.preventDefault(); // pauses, instead of closing the window
        if (!event.repeat) onPause();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        act((now) => stepAim(now, event.key === "ArrowLeft" ? -1 : 1));
      } else if (KICKS.includes(event.code)) {
        event.preventDefault();
        if (!event.repeat) act(startCharge);
      } else if (event.code === "KeyB" && !event.repeat) {
        act((now) => setBend(now, BENDS[(BENDS.indexOf(now.bend) + 1) % 3]));
      }
    };
    const onKeyUp = (event) => {
      if (!KICKS.includes(event.code)) return;
      event.preventDefault();
      act(kick);
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [live, act, onPause]);

  return (event) => {
    if (event.type === "pointermove" && !event.buttons) return;
    const box = event.currentTarget.getBoundingClientRect();
    act((now) => aimAt(now, ((event.clientX - box.left) / box.width) * VIEW_W));
  };
}
