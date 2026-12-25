import { useEffect, useState } from "react";
import RadioDock from "@/components/sparetime/RadioDock";
import { canStore } from "@/lib/storage";

/**
 * The Status Bar: Radio while it is in use (not while Radio itself is open), and the
 * program under the pointer or, at rest, whether this browser keeps your work.
 */
export default function SystemBar({ hint, hideRadio = false }) {
  const [saves, setSaves] = useState(null); // null until the browser has been asked
  useEffect(() => setSaves(canStore()), []);

  return (
    <footer className="st-machine-bar">
      <div className="flex min-w-0 items-center">{hideRadio ? null : <RadioDock />}</div>
      <span aria-hidden={hint ? "true" : undefined} className="shrink-0 whitespace-nowrap text-[var(--st-ink-soft)]">
        {hint ? `Open ${hint.name}` : saves === null ? "" : saves ? "Your work is kept on this device" : "This browser isn’t keeping your work"}
      </span>
    </footer>
  );
}
