import { CarBars } from "@/components/sparetime/nightdrive/CarGrid";
import { dayText } from "@/components/sparetime/nightdrive/Earlier";
import { PartPicture, Pick } from "@/components/sparetime/nightdrive/PartTiles";
import { LONGEST_CAR_NAME, MOST_CARS, MOST_EARLIER } from "@/lib/night-drive-garage";

/** Your cars, and what can be done with the one you're on. `name` is what to do with its name as it's typed: { text, onType, onDone }. `gone` is the name of one just taken apart. */
export default function YourCars({ works, cars, work, words, name, full, earlier, changed, gone, onChoose, onNew, onCopy, onSurprise, onApart, onPutBack, onEarlier, onAsSaved }) {
  return (
    <>
      <div className="st-night-line">
        <input
          type="text"
          value={name.text}
          maxLength={LONGEST_CAR_NAME}
          autoComplete="off"
          aria-label="The car’s name"
          onChange={(event) => name.onType(event.target.value)}
          onBlur={name.onDone}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          className="min-h-[2.75rem] w-full min-w-0 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 font-display text-[1.125rem] sm:w-56"
        />
        <div className="st-night-steps">
          <button type="button" disabled={full} onClick={onNew} className="st-hand st-button">New car</button>
          <button type="button" disabled={full} onClick={onCopy} className="st-hand st-button">Copy it</button>
          <button type="button" onClick={onSurprise} className="st-hand st-button">Surprise me</button>
          {gone ? <button type="button" onClick={onPutBack} className="st-hand st-button">Put {gone} back</button> : <button type="button" onClick={onApart} className="st-hand st-button">Take it apart</button>}
        </div>
      </div>
      <div role="group" aria-label="Your cars" className="st-night-tiles">
        {works.map((one) => (
          <Pick key={one.id} on={one.id === work.id} label={`${one.name}. ${cars.find(({ id }) => id === one.id).kind}${one.saved ? "" : ". Not saved"}`} onClick={() => onChoose(one.id)} picture={<PartPicture plan={one.plan} part="shape" />}>
            {one.name}
            {one.saved ? null : <i>Not saved</i>}
          </Pick>
        ))}
      </div>
      <div className="st-night-line">
        <p className="min-w-0 max-w-[60ch] flex-1 basis-72 text-[15px]">{words}</p>
        <CarBars car={cars.find(({ id }) => id === work.id)} />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[15px] text-[var(--st-ink-soft)]">
        {changed ? <button type="button" onClick={onAsSaved} className="st-hand st-button text-[var(--st-ink)]">As you saved it</button> : null}
        {earlier.length ? <span>How it was before</span> : null}
        {earlier.map((version) => <button key={version.at} type="button" onClick={() => onEarlier(version)} className="st-hand st-button text-[var(--st-ink)]">{dayText(version.at)}</button>)}
        <span className="ml-auto">{full ? "The Garage is full. Take one apart to make room." : `${works.length} of ${MOST_CARS}.${earlier.length ? "" : ` Each keeps the last ${MOST_EARLIER} ways you saved it.`}`}</span>
      </div>
    </>
  );
}
