import { useEffect, useRef, useState } from "react";
import StoreConfirm from "@/components/sparetime/more/StoreConfirm";
import StoreGet from "@/components/sparetime/more/StoreGet";
import StoreGoesWith from "@/components/sparetime/more/StoreGoesWith";
import { useUninstall } from "@/components/sparetime/more/useUninstall";
import { builderNote, closedNote } from "@/lib/availability";
import { releaseDate } from "@/lib/app-releases";
import { hasSavedData } from "@/lib/saved-data";

/**
 * One app's page in the App Store: its cover, what it is, a simple picture
 * of its inside, how to use it, what goes well with it, and one button that downloads it and then opens it.
 */
export default function StoreAppPage({ program, installed, getting, notice, backLabel, onBack, onShow, onDownload, onOpen, onDelete, onDeleteData }) {
  const actionRef = useRef(null);
  const nameRef = useRef(null);
  const closed = closedNote(program.id);
  const focusAction = () => (actionRef.current ?? nameRef.current)?.focus();
  const [saved, setSaved] = useState(false);
  const [erasing, setErasing] = useState(false);
  const { ask, confirm } = useUninstall(program, (removed) => {
    // Delete disappears with the app, so keep keyboard focus beside it.
    focusAction();
    onDelete(removed);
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

      <header className="st-store-top">
        <span className="st-store-picture"><img src={program.cover} alt="" width={640} height={480} draggable={false} /></span>
        <div className="flex min-w-0 flex-col items-start gap-4">
          <div>
            <h3 ref={nameRef} id="store-app-name" tabIndex={-1} className="font-display text-[2rem] leading-tight outline-none">{program.name}</h3>
            <p className="mt-2 text-[16px]">{program.blurb}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StoreGet program={program} installed={installed} getting={getting} onDownload={onDownload} onOpen={onOpen} primary buttonRef={actionRef} />
            {installed && !confirm ? <button type="button" id={`delete-${program.id}`} onClick={ask} className="st-hand st-button">Delete</button> : null}
          </div>
          <p className="text-sm text-[var(--st-ink-soft)]">{builderNote(program.id) ?? closed?.label ?? program.note}. Version {program.latest.version}, {releaseDate(program.latest.date)}.</p>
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
            <p className="min-w-[14rem] flex-1 text-sm text-[var(--st-ink-soft)]">This device still has what you saved in {program.name}.{closed ? "" : ` Download it again to carry on.`}</p>
            <button type="button" onClick={() => setErasing(true)} className="st-hand st-button">Delete saved data</button>
          </div>
        )
      ) : null}

      <div className="grid items-start gap-x-8 gap-y-6 border-t border-[var(--st-line)] pt-6 window-wide:grid-cols-2">
        <section aria-labelledby="store-app-about" className="space-y-3">
          <h4 id="store-app-about" className="font-display text-[1.375rem] leading-tight">About</h4>
          {program.details.slice(0, 2).map((text) => <p key={text} className="text-[15px]">{text}</p>)}
          {program.details.length > 2 ? (
            <details key={program.id}>
              <summary className="st-hand flex min-h-[var(--st-touch)] w-fit items-center text-[15px] font-semibold underline underline-offset-4">Read the rest</summary>
              <div className="space-y-3">{program.details.slice(2).map((text) => <p key={text} className="text-[15px]">{text}</p>)}</div>
            </details>
          ) : null}
          <p className="text-[15px] text-[var(--st-ink-soft)]">{program.saves ? `Keeps on this device: ${program.saves[0].toLowerCase()}${program.saves.slice(1)}.` : "Keeps nothing on this device."}</p>
        </section>
        <img src={program.inside} alt={`A drawing of ${program.name} open in Sparetime`} width={640} height={480} draggable={false} className="block h-auto w-full rounded-[var(--st-radius-lg)] border border-[var(--st-line)]" />
        <section aria-labelledby="store-app-how" className="space-y-3">
          <h4 id="store-app-how" className="font-display text-[1.375rem] leading-tight">{program.category === "play" ? "How to play" : "How to use it"}</h4>
          <ol className="list-decimal space-y-2 pl-5 text-[15px]">
            {program.steps.map((step) => <li key={step} className="pl-1">{step}</li>)}
          </ol>
        </section>
        <StoreGoesWith program={program} onShow={onShow} />
      </div>
    </article>
  );
}
