import { useId } from "react";
import { LEVEL_NAMES } from "@/lib/sports-ground-saved";

/** How good the other side is. `who` is what they're called. */
export default function Levels({ who, level, onLevel }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="st-sport-levels">
      <span id={id}>{who} are</span>
      {Object.entries(LEVEL_NAMES).map(([one, name]) => <button key={one} type="button" aria-pressed={level === one} onClick={() => onLevel(one)} className="st-hand">{name}</button>)}
    </div>
  );
}
