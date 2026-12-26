import { appVerb } from "@/lib/app-catalog";

/** Today's pick: one app put forward, a different one each day. Holds its place, unseen, until the day is known. */
export default function StorePick({ program, known, onShow, onStart }) {
  return (
    <section aria-label="Today’s pick" style={known ? undefined : { visibility: "hidden" }} className="overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-line)] bg-[var(--st-surface-2)]">
      <div className="grid window-wide:grid-cols-2">
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => onStart(program, "pick-action")} className="st-hand st-store-picture st-store-picture-pick">
          {known ? <img src={program.screenshot} alt="" width={1072} height={670} draggable={false} /> : null}
        </button>
        <div className="flex min-h-[13rem] flex-col items-start justify-center gap-3 p-5">
          <p className="text-sm font-semibold text-[var(--st-ink-soft)]">Today’s pick</p>
          <h3 className="font-display text-[1.6rem] leading-tight">{program.name}</h3>
          <p className="text-[15px]">{program.blurb}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" id="pick-action" aria-label={`${appVerb(program)} ${program.name}`} onClick={() => onStart(program, "pick-action")} className="st-hand st-button st-button-primary min-w-[6.5rem]">
              {appVerb(program)}
            </button>
            <button type="button" id="pick-entry" aria-label={`About ${program.name}`} onClick={() => onShow(program.id, "pick-entry")} className="st-hand st-button">
              About
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
