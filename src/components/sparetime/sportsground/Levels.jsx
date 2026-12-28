import { useId } from "react";
import { LEVEL_NAMES } from "@/lib/sports-ground-saved";

/** How good the other side is. `who` is what they're called. */
export default function Levels({ who, level, onLevel }) {
  const id = useId();
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
      <span id={id}>{who} are</span>
      <div role="group" aria-labelledby={id} className="st-night-switch st-night-many">
        {Object.entries(LEVEL_NAMES).map(([one, name]) => (
          <button key={one} type="button" aria-pressed={level === one} onClick={() => onLevel(one)} className={`st-hand st-button ${level === one ? "st-on" : ""}`}>{name}</button>
        ))}
      </div>
    </div>
  );
}
