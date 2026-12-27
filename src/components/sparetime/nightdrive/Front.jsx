import Picture from "@/components/sparetime/nightdrive/Picture";
import { MODE_NAMES } from "@/components/sparetime/nightdrive/Setup";
import { nextTurn } from "@/lib/night-drive-friends";
import { findRoad } from "@/lib/night-drive-roads";
import { hasTime } from "@/lib/night-drive-saved";

const MODES = [
  ["clock", "Once round as quick as you can, beside your own best or somebody from the valley."],
  ["friends", "Two to four of you, taking turns on this device. Everyone’s car stays out there."],
  ["free", "No clock. Change the hour, the weather and the road’s own rules while you drive."],
];

/** The front of Night Drive: what sort of drive it's going to be. */
export default function Front({ drives, match, onChoose, onCarryOn, onTimes }) {
  return (
    <section aria-label="Night Drive" className="mx-auto w-full max-w-[46rem] space-y-4">
      <Picture car={drives.car} time={drives.time} weather={drives.weather} />
      {match ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 py-3">
          <p className="text-[15px]">{match.players.map(({ name }) => name).join(", ")} on {findRoad(match.road).name.replace("The", "the")}. {match.players[nextTurn(match).player].name} is next.</p>
          <button type="button" onClick={onCarryOn} className="st-hand st-button st-button-primary">Carry on</button>
        </div>
      ) : null}
      <div className="space-y-2">
        {MODES.map(([mode, line]) => (
          <button key={mode} type="button" onClick={() => onChoose(mode)} className="st-hand block w-full rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 py-3 text-left hover:bg-[var(--st-hover)]">
            <span className="block font-display text-[1.125rem] leading-tight">{MODE_NAMES[mode]}</span>
            <span className="mt-1 block text-[15px] text-[var(--st-ink-soft)]">{line}</span>
          </button>
        ))}
      </div>
      {hasTime(drives) ? <button type="button" onClick={onTimes} className="st-hand st-button">Your times</button> : null}
    </section>
  );
}
