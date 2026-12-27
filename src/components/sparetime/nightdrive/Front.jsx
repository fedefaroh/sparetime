import Cover from "@/components/sparetime/nightdrive/Cover";
import { MODE_NAMES } from "@/components/sparetime/nightdrive/Setup";
import { nextTurn } from "@/lib/night-drive-friends";
import { findRoad } from "@/lib/night-drive-roads";
import { hasTime } from "@/lib/night-drive-saved";

const MODES = [
  ["clock", "Once round, as quick as you can."],
  ["free", "No clock. Go wherever you like."],
  ["friends", "Take turns on this device.", "Playing online is coming soon."],
];

/** The front of Night Drive: what sort of drive it's going to be. `mine` is the car from the Garage that Just Drive takes out, or null. */
export default function Front({ drives, mine, match, onChoose, onCarryOn, onTimes }) {
  return (
    <section aria-label="Night Drive" className="st-night-front mx-auto w-full max-w-[68rem] space-y-4">
      {match ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 py-3">
          <p className="text-[15px]">{match.players.map(({ name }) => name).join(", ")} on {findRoad(match.road).name.replace("The", "the")}. {match.players[nextTurn(match).player].name} is next.</p>
          <button type="button" onClick={onCarryOn} className="st-hand st-button st-button-primary">Carry on</button>
        </div>
      ) : null}
      <div className="st-night-ways">
        {MODES.map(([mode, line, later]) => (
          <button key={mode} type="button" onClick={() => onChoose(mode)} className="st-hand st-night-way overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] text-left hover:bg-[var(--st-hover)]">
            <Cover which={mode} car={mode === "free" && mine ? mine : drives.car} />
            <span className="block px-4 py-3">
              <span className="block font-display text-[1.25rem] leading-tight">{MODE_NAMES[mode]}</span>
              <span className="mt-1 block text-[15px]">{line}</span>
              {later ? <span className="block text-[15px] text-[var(--st-ink-soft)]">{later}</span> : null}
            </span>
          </button>
        ))}
      </div>
      {hasTime(drives) ? <button type="button" onClick={onTimes} className="st-hand st-button">Your times</button> : null}
    </section>
  );
}
