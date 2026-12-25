import { useState } from "react";
import OrderRow from "@/components/sparetime/settings/OrderRow";
import { useOrderEditor } from "@/hooks/useOrderEditor";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-hover)] disabled:border-[var(--st-line)] disabled:text-[var(--st-disabled)]";

/** Settings > Programs: the App Store, then the current order, Edit Order, Done, Cancel, Restore Default Order. */
export default function ProgramOrderSettings({ onOpenStore }) {
  const editor = useOrderEditor();
  const [confirming, setConfirming] = useState(false);
  const { list, editing } = editor;

  return (
    <>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p className="min-w-[12rem] flex-1 text-[15px] leading-snug">Add or remove programs in the App Store. What you made in them stays.</p>
      <button id="settings-store" type="button" onClick={() => onOpenStore("settings-store")} className={BTN}>Open App Store</button>
    </div>
    <section aria-labelledby="program-library-heading" className="space-y-2">
      <h4 id="program-library-heading" className="st-settings-legend">Order</h4>
      <p className="text-sm leading-snug text-[var(--st-ink-soft)]">
        {editing ? "Move programs earlier or later in their group. Nothing changes until Done." : "The order of your programs in the library."}
      </p>
      <ol aria-label="Program order" className="space-y-1">
        {list.map((program, index) => (
          <OrderRow
            key={program.id}
            program={program}
            index={index}
            canMove={(delta) => editor.canMove(program.id, delta)}
            editing={editing}
            dragging={editor.dragId === program.id}
            dragProps={editor.dragPropsFor(program.id)}
            onMove={editor.move}
          />
        ))}
      </ol>
      <p className="sr-only" aria-live="polite">{editor.announcement}</p>

      {confirming ? (
        <div role="alertdialog" aria-label="Restore default order" className="flex flex-wrap items-center gap-2 pt-1">
          <p className="min-w-0 flex-1 text-sm">Restore the default order? Your programs and their work stay as they are.</p>
          <button type="button" onClick={() => { editor.restore(); setConfirming(false); }} className={BTN}>Restore</button>
          <button type="button" onClick={() => setConfirming(false)} className={BTN}>Keep my order</button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {editing ? (
            <>
              <button type="button" onClick={editor.done} className={`${BTN} font-semibold`}>Done</button>
              <button type="button" onClick={editor.cancel} className={BTN}>Cancel</button>
            </>
          ) : (
            <button type="button" onClick={editor.start} className={BTN}>Edit order</button>
          )}
          <button type="button" disabled={editor.isDefault && !editing} onClick={() => setConfirming(true)} className={BTN}>
            Restore default order
          </button>
        </div>
      )}
    </section>
    </>
  );
}