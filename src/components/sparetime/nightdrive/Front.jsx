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
        <div className="st-night-identity">
          <div className="st-night-mark" aria-hidden="true">ND</div>
          <div className="min-w-0">
            <p className="st-night-kicker">SPARETIME / NIGHT DRIVE</p>
            <h2 className="font-display text-[clamp(1.75rem,4vw,3rem)] leading-none">The night is yours.</h2>
            <p className="mt-2 max-w-[34rem] text-[15px] text-[var(--st-ink-soft)]">A quiet little machine for roads, weather, and the miles you decide to keep.</p>
          </div>
          <div className="st-night-index" aria-label="Night Drive">
            <span>Night Drive</span>
            <b>001</b>
          </div>
        </div>
        {news}
        {left ? (
          <div className="st-night-continue">
            <div className="min-w-0">
              <p className="st-night-kicker">LEFT ON THE ROAD</p>
              <p className="truncate text-[15px]">{leftWords(left)}</p>
            </div>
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
