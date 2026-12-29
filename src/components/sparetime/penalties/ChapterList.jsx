import { CHAPTERS, EXTRA_TIME } from "@/lib/penalties-chapters";
import { isDone, lockedBy, recordLine } from "@/lib/penalties-records";

/** The seven places in order, then extra time. Each opens when the one before it is finished. */
export default function ChapterList({ records, onChoose }) {
  const next = CHAPTERS.find(({ id }) => !isDone(records, id));
  const row = (id, name, about) => {
    const before = lockedBy(records, id);
    return (
      <li key={id}>
        <button
          type="button"
          disabled={Boolean(before)}
          onClick={() => onChoose(id)}
          className={`st-hand st-button h-full w-full flex-col items-start justify-start gap-1 whitespace-normal px-4 py-3 text-left ${before ? "st-locked" : next?.id === id ? "st-on" : ""}`}
        >
          <span className="text-[1rem] font-semibold">{name}</span>
          <span className="text-sm font-normal">{before ? `Finish ${before.name.replace("The", "the")} to open` : about}</span>
          {before ? null : <span className="text-sm font-normal text-[var(--st-ink-soft)]">{next?.id === id ? "Next" : recordLine(records, id)}</span>}
        </button>
      </li>
    );
  };
  return (
    <section aria-label="Places" className="mx-auto w-full max-w-[44rem] space-y-4">
      <div className="space-y-1">
        <h3 className="font-display text-[1.5rem] leading-tight">One ball, seven places</h3>
        <p className="text-[15px]">From the back yard to the last kick of the last game.</p>
      </div>
      <ol className="grid gap-2 min-[700px]:grid-cols-2">
        {CHAPTERS.map(({ id, name, before }, index) => row(id, `${index + 1}. ${name}`, before))}
        {row(EXTRA_TIME, "Extra time", "Keep scoring. Three misses and it's over.")}
      </ol>
    </section>
  );
}
