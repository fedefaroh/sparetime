import { useEffect, useState } from "react";
import { PANES, paneTimes } from "@/lib/entrance-transition";
import { paneSound } from "@/lib/system-sounds";

/**
 * The last moment of coming in: four dark panes over the desktop clear one at a time,
 * each with a soft note. Any key, click or tap clears the rest at once. Never shown
 * with reduced motion. Hidden from screen readers; the desktop is already there.
 */
export default function PaneReveal({ returning, onDone }) {
  const [cleared, setCleared] = useState(0);

  useEffect(() => {
    const timers = paneTimes(returning).map((at, index) =>
      setTimeout(() => {
        paneSound(index, returning);
        setCleared(index + 1);
        if (index === PANES - 1) onDone();
      }, at),
    );
    window.addEventListener("pointerdown", onDone, true);
    window.addEventListener("keydown", onDone, true);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("pointerdown", onDone, true);
      window.removeEventListener("keydown", onDone, true);
    };
  }, [returning, onDone]);

  return (
    <div aria-hidden="true" className="st-panes">
      {Array.from({ length: PANES }, (_, index) => (
        <span key={index} className={index < cleared ? "invisible" : undefined} />
      ))}
      <i className="st-panes-upright" />
      <i className="st-panes-bar" />
    </div>
  );
}
