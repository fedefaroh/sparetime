import Cover from "@/components/sparetime/nightdrive/Cover";
import { WITH_FRIENDS } from "@/lib/night-drive-friends";
import { leftWords } from "@/lib/night-drive-nights";

// What each is called stands in its picture, but for With Friends, which hasn't got its sign yet.
const WAYS = [
  ["job", "town", "Night Shift", "Twelve jobs to do before morning."],
  ["free", "coast", "Just Drive", "No clock. Go wherever you like."],
  ...(WITH_FRIENDS ? [["friends", "valley", "With Friends", "Take turns on this device."]] : []),
];

/**
 * The front of Night Drive: what sort of drive it's going to be. `mine` is the car from the Garage that Just Drive
 * takes out, or null, and `left` the drive you left part of the way round, or null.
 */
export default function Front({ drives, mine, left, news, onChoose, onCarryOn }) {
  return (
    <section aria-label="Night Drive" className="st-night-front mx-auto w-full max-w-[68rem]">
      <div className="st-night-front-in">
        {news}
        {left ? (
          <div className="flex items-center justify-between gap-3 rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] py-2.5 pl-4 pr-2.5">
            <p className="text-[15px]">{leftWords(left)}</p>
            <button type="button" onClick={onCarryOn} className="st-hand st-button st-button-primary shrink-0">Carry on</button>
          </div>
        ) : null}
        <div className="st-night-ways">
          {WAYS.map(([mode, cover, name, line]) => (
            <button key={mode} type="button" aria-label={`${name}. ${line}`} onClick={() => onChoose(mode)} className="st-hand st-night-way overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] text-left hover:bg-[var(--st-hover)]">
              <Cover which={cover} car={mode === "free" && mine ? mine : drives.car} />
              <span className="block px-4 py-3 text-base">{mode === "friends" ? <b className="font-semibold">{name}. </b> : null}{line}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
