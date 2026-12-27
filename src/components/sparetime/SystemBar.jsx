import ClockDock from "@/components/sparetime/ClockDock";
import RadioDock from "@/components/sparetime/RadioDock";
import { useSaves } from "@/hooks/useSaves";

/**
 * The Status Bar: Radio while it is in use (not at home, where it has the sill, or in Radio itself), and the
 * program under the pointer or, at rest, a running timer (not while Clock is open) or
 * whether this browser keeps your work.
 */
export default function SystemBar({ hint, hideRadio = false, onOpenClock }) {
  const saves = useSaves();

  const words = (
    <span aria-hidden={hint ? "true" : undefined} className={`shrink-0 whitespace-nowrap text-[var(--st-ink-soft)] ${saves ? "st-bar-rest" : ""}`}>
      {hint ? `Open ${hint.name}` : saves === null ? "" : saves ? "Your work is kept on this device" : "This browser isn’t keeping your work"}
    </span>
  );

  return (
    <footer className="st-machine-bar">
      <div className="flex min-w-0 items-center">{hideRadio ? null : <RadioDock />}</div>
      {hint || !onOpenClock ? words : <ClockDock onOpen={onOpenClock} rest={words} />}
    </footer>
  );
}
