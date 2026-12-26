import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { useNow } from "@/hooks/useNow";
import { timerLeft } from "@/lib/clock-core";
import { formatHms } from "@/lib/clock-format";
import { useClockStore } from "@/lib/clock-store";

/** The timer that finishes first, in the status bar while Clock is closed. `rest` shows when none runs. */
export default function ClockDock({ onOpen, rest }) {
  const { timers } = useClockStore();
  const { isInstalled } = useInstalledPrograms();
  const next = isInstalled("clock") ? timers.filter(({ status }) => status === "running").sort((a, b) => a.endAt - b.endAt)[0] : null;
  const [now] = useNow(Boolean(next), 250);
  if (!next || now === null) return rest;
  const left = formatHms(Math.ceil(timerLeft(next, now) / 1000));
  return (
    <button type="button" aria-label={`${next.name || "Timer"}, open Clock`} onClick={onOpen} className="st-hand st-button st-button-chrome min-h-[1.75rem] min-w-0 max-w-[14rem] text-[13px]">
      <span className="min-w-0 truncate font-normal">{next.name || "Timer"}</span>
      <span className="shrink-0 tabular-nums">{left}</span>
    </button>
  );
}
