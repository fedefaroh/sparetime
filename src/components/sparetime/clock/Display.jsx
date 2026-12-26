import DotTime from "@/components/sparetime/clock/DotTime";

/** Clock's dark display: large lit digits, with words above and below. */
export default function Display({ digits, label, side, above, below, seconds = null }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-[var(--st-radius-display)] bg-[var(--st-display)] px-5 py-6 text-[var(--st-display-text)]">
      {above ? <p className="text-center text-[15px]">{above}</p> : null}
      <div className="flex w-full items-end justify-center gap-3">
        <DotTime text={digits} label={label} className={`h-auto max-h-[5.5rem] min-w-0 ${digits.length > 7 ? "w-full max-w-[21rem]" : "w-[74%] max-w-[15rem]"}`} />
        {side ? <span aria-hidden="true" className="text-[15px] font-semibold leading-none">{side}</span> : null}
      </div>
      {seconds === null ? null : (
        // One small square for every second of the minute.
        <div aria-hidden="true" className="flex w-full max-w-[19rem] justify-between">
          {Array.from({ length: 60 }, (_, index) => <span key={index} className={`h-[3px] w-[3px] bg-current ${index <= seconds ? "" : "opacity-20"}`} />)}
        </div>
      )}
      {below ? <p className="text-center text-[15px] text-[var(--st-display-soft)]">{below}</p> : null}
    </div>
  );
}
