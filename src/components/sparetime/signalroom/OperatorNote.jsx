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
        className="st-hand st-button"
      >
        Operator&apos;s note
      </button>
      {open ? (
        <p id="operator-note" className="mt-2 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] px-4 py-3 text-[15px]">
          A card is taped under the desk lamp. It reads, in pencil:{" "}
          <span className="font-display tracking-[0.08em]">LISTEN WITH THE SPEAKER OFF.</span>
        </p>
      ) : null}
    </div>
  );
}