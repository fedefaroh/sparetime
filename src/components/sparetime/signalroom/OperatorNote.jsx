import { useState } from "react";

/** A small hint for anyone who arrived without reading the article. */
export default function OperatorNote() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="operator-note"
        onClick={() => setOpen((o) => !o)}
        className="st-hand inline-flex min-h-[2.75rem] items-center text-sm underline underline-offset-4"
      >
        Operator&apos;s note
      </button>
      {open ? (
        <p id="operator-note" className="border border-dashed border-[var(--st-border-strong)] bg-[var(--st-paper)] px-3 py-2 text-sm">
          A card is taped under the desk lamp. It reads, in pencil:{" "}
          <span className="font-display tracking-[0.08em]">LISTEN WITH THE SPEAKER OFF.</span>
        </p>
      ) : null}
    </div>
  );
}