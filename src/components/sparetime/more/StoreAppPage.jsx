import { useEffect, useRef, useState } from "react";
import ProgramGlyph from "@/components/sparetime/ProgramGlyph";
import StoreConfirm from "@/components/sparetime/more/StoreConfirm";
import StoreGoesWith from "@/components/sparetime/more/StoreGoesWith";
import StoreReleases from "@/components/sparetime/more/StoreReleases";
import { useUninstall } from "@/components/sparetime/more/useUninstall";
import { appVerb } from "@/lib/app-catalog";
import { builderNote, closedNote } from "@/lib/availability";
import { CATEGORIES } from "@/lib/machine";
import { releaseDate } from "@/lib/app-releases";
import { hasSavedData } from "@/lib/saved-data";

/**
 * One app's page in the App Store: what it is, a simple picture of its inside,
 * how to use it, what goes well with it, and one button to open it.
 */
export default function StoreAppPage({ program, installed, notice, backLabel, onBack, onShow, onStart, onUninstall, onDeleteData }) {
  const actionRef = useRef(null);
  const nameRef = useRef(null);
  const closed = closedNote(program.id);
  const focusAction = () => (actionRef.current ?? nameRef.current)?.focus();
  const [saved, setSaved] = useState(false);
  const [erasing, setErasing] = useState(false);
  const { ask, confirm } = useUninstall(program, (removed) => {
    // Uninstall disappears with the app, so keep keyboard focus beside it.
    focusAction();
    onUninstall(removed);
  });

  useEffect(() => {
    setSaved(hasSavedData(program.id));
    setErasing(false);
  }, [program.id, installed]);

  const erase = () => {
    setErasing(false);
    focusAction();
    if (onDeleteData(program)) setSaved(false);
  };

  return (
    <article aria-labelledby="store-app-name" className="space-y-6">
      <button type="button" onClick={onBack} className="st-hand st-button st-button-quiet -ml-2">
        <span aria-hidden="true">&larr;</span> {backLabel}
      </button>

      <header className="flex flex-wrap items-center gap-4">
        <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[var(--st-radius-lg)] border border-[var(--st-line)] bg-[var(--st-field)]">
          <ProgramGlyph program={program} size={72} />
        </span>
        <div className="min-w-[12rem] flex-1">
          <h3 ref={nameRef} id="store-app-name" tabIndex={-1} className="font-display text-[1.6rem] leading-tight outline-none">{program.name}</h3>
          <p className="mt-1 text-[15px] text-[var(--st-ink-soft)]">{program.blurb}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {closed ? null : <button
            ref={actionRef}
            type="button"
            id={`action-${program.id}`}
            onClick={() => onStart(program, `action-${program.id}`)}
            className="st-hand st-button st-button-primary min-w-[6.5rem]"
          >
            {appVerb(program)}
          </button>}
          {installed && !confirm ? (
            <button type="button" id={`uninstall-${program.id}`} onClick={ask} className="st-hand st-button">Uninstall</button>
          ) : null}
        </div>
      </header>

      {confirm ? <StoreConfirm {...confirm} /> : null}

      {closed ? (
        <p className="rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3 text-[15px]">{closed.text}</p>
      ) : null}

      {notice && !confirm ? (
        <p className="rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3 text-sm">{notice}</p>
      ) : null}

      {saved && !installed ? (
        erasing ? (
          <StoreConfirm
            label={`Delete what you saved in ${program.name}`}
            question={`Permanently delete everything you saved in ${program.name} on this device? This can't be undone.`}
            action="Delete permanently"
            onConfirm={erase}
            onCancel={() => setErasing(false)}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-[14rem] flex-1 text-sm text-[var(--st-ink-soft)]">This device still has what you saved in {program.name}.{closed ? "" : ` Press ${appVerb(program)} to carry on with it.`}</p>
            <button type="button" onClick={() => setErasing(true)} className="st-hand st-button">Delete saved data</button>
          </div>
        )
      ) : null}

      {/* Laid out like Today's pick: the picture on one side, the words on the other. */}
      <div className="grid items-start gap-5 window-wide:grid-cols-2">
        <img
          src={program.inside}
          alt={`A drawing of ${program.name} open in Sparetime`}
          width={640}
          height={480}
          draggable={false}
          className="block h-auto w-full rounded-[var(--st-radius-lg)] border border-[var(--st-line)]"
        />
        <section aria-labelledby="store-app-about" className="space-y-2">
          <h4 id="store-app-about" className="st-title">About</h4>
          {program.details.map((text) => <p key={text} className="max-w-[42rem] text-[15px]">{text}</p>)}
        </section>
      </div>

      <div className="grid items-start gap-x-5 gap-y-6 border-t border-[var(--st-line)] pt-4 window-wide:grid-cols-2">
        <section aria-labelledby="store-app-how" className="space-y-2">
          <h4 id="store-app-how" className="st-title">{program.category === "play" ? "How to play" : "How to use it"}</h4>
          <ol className="max-w-[42rem] list-decimal space-y-1.5 pl-5 text-[15px]">
            {program.steps.map((step) => <li key={step} className="pl-1">{step}</li>)}
          </ol>
        </section>
        <StoreGoesWith program={program} onShow={onShow} />
      </div>

      <StoreReleases key={program.id} releases={program.releases} />

      <dl className="grid gap-x-6 gap-y-3 border-t border-[var(--st-line)] pt-4 text-sm sm:grid-cols-3">
        {[
          ["Category", CATEGORIES[program.category].label],
          ["Version", program.latest.version],
          ["Last updated", releaseDate(program.latest.date)],
          ["Availability", builderNote(program.id) ?? closed?.label ?? program.note],
          ["Saved on this device", program.saves ?? "Nothing"],
          ["In your programs", installed ? "Yes" : "Not yet"],
        ].map(([term, value]) => (
          <div key={term}>
            <dt className="text-[var(--st-ink-soft)]">{term}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
