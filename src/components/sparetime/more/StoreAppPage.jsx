import { useRef } from "react";
import ProgramGlyph from "@/components/sparetime/ProgramGlyph";
import { CATEGORIES } from "@/lib/machine";

/** One app's page in the App Store: what it is, a picture of it, and Install, Open or Remove. */
export default function StoreAppPage({ program, installed, notice, backLabel, onBack, onInstall, onOpen, onRemove }) {
  const actionRef = useRef(null);
  const remove = () => {
    // Remove disappears with the app, so keep keyboard focus beside it.
    actionRef.current?.focus();
    onRemove(program);
  };

  return (
    <article aria-labelledby="store-app-name" className="space-y-6">
      <button type="button" onClick={onBack} className="st-hand st-button st-button-quiet -ml-2">
        <span aria-hidden="true">&larr;</span> {backLabel}
      </button>

      <header className="flex flex-wrap items-center gap-4">
        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[var(--st-radius-lg)] border border-[var(--st-line)] bg-[var(--st-field)]">
          <ProgramGlyph program={program} size={48} />
        </span>
        <div className="min-w-[12rem] flex-1">
          <h3 id="store-app-name" tabIndex={-1} className="font-display text-[1.6rem] leading-tight outline-none">{program.name}</h3>
          <p className="mt-1 text-[15px] text-[var(--st-ink-soft)]">{program.blurb}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            ref={actionRef}
            type="button"
            id={`action-${program.id}`}
            onClick={() => (installed ? onOpen(program.id, `action-${program.id}`) : onInstall(program))}
            className="st-hand st-button st-button-primary min-w-[6.5rem]"
          >
            {installed ? "Open" : "Install"}
          </button>
          {installed ? (
            <button type="button" onClick={remove} className="st-hand st-button">Remove</button>
          ) : null}
        </div>
      </header>

      {notice ? (
        <p className="rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3 text-sm">{notice}</p>
      ) : null}

      <section aria-labelledby="store-app-about" className="space-y-2">
        <h4 id="store-app-about" className="st-title">About</h4>
        {program.details.map((text) => <p key={text} className="max-w-[42rem] text-[15px]">{text}</p>)}
      </section>

      <img
        src={program.screenshot}
        alt={`${program.name} open in Sparetime`}
        width={1072}
        height={670}
        draggable={false}
        className="block h-auto w-full rounded-[var(--st-radius-lg)] border border-[var(--st-line)]"
      />

      <dl className="grid gap-x-6 gap-y-3 border-t border-[var(--st-line)] pt-4 text-sm sm:grid-cols-3">
        {[
          ["Category", CATEGORIES[program.category].label],
          ["Availability", program.note],
          ["On this computer", installed ? "Installed" : "Not installed"],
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
