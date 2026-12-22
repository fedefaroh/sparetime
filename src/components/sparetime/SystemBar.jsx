import RadioDock from "@/components/sparetime/RadioDock";

/**
 * The Status Bar: Radio while it is in use (not while Radio itself is open)
 * and the system status (loading, the program under the pointer, Ready).
 */
export default function SystemBar({ status, hideRadio = false }) {
  return (
    <footer className="st-machine-bar st-glitch-header">
      <div className="flex min-w-0 items-center">{hideRadio ? null : <RadioDock />}</div>
      {status ? (
        <span aria-hidden="true" className="shrink-0 whitespace-nowrap text-[var(--st-ink-soft)]">
          {status}
        </span>
      ) : null}
    </footer>
  );
}