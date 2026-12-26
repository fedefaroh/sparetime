import { useEffect, useRef, useState } from "react";
import { NOTE_LENGTH } from "@/lib/bulletin";
import { REASONS } from "@/lib/bulletin-rules";

const TITLE = { pin: "Report this pin", answer: "Report this answer", page: "Report this page" };

/** Saying what's wrong, with a way to stop seeing them too. */
function ReportForm({ kind, id, name, care, handle, onDone, onCancel }) {
  const [reason, setReason] = useState(null);
  const [note, setNote] = useState("");
  const [blockToo, setBlockToo] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (event) => {
    event.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      const result = await care.onReport({ kind, id, reason, note });
      if (result.problem) setProblem(result.problem);
      else {
        onDone(blockToo ? `Thank you. It’s been passed on, and you won’t see ${name} any more.` : "Thank you. It’s been passed on to whoever runs Sparetime.");
        if (blockToo) await care.onBlock(handle, true);
        return;
      }
    } catch {
      setProblem("That didn’t go through. Try again in a moment.");
    }
    setBusy(false);
  };
  return (
    <form onSubmit={send} className="space-y-3">
      <fieldset className="space-y-1">
        <legend className="mb-1 text-[16px] font-semibold">{TITLE[kind]}</legend>
        {REASONS.map((one) => (
          <label key={one.id} className="st-hand flex min-h-[2.5rem] items-center gap-3 text-[15px]">
            <input type="radio" name={`reason-${kind}-${id}`} checked={reason === one.id} onChange={() => setReason(one.id)} className="h-5 w-5 shrink-0 accent-[var(--st-ink)]" />
            {one.label}
          </label>
        ))}
      </fieldset>
      {reason === "danger" ? <p role="alert" className="rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-3 text-[15px] leading-snug">If someone is in danger right now, call your local emergency number first. This is read by a person, but not at every hour.</p> : null}
      <div className="space-y-1.5">
        <label htmlFor={`note-${kind}-${id}`} className="block text-[15px]">Anything to add? You don’t have to.</label>
        <textarea id={`note-${kind}-${id}`} rows={2} maxLength={NOTE_LENGTH} value={note} onChange={(event) => setNote(event.target.value)} className="block w-full border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 py-2 text-[16px]" />
      </div>
      <label className="st-hand flex min-h-[2.5rem] items-center gap-3 text-[15px]">
        <input type="checkbox" checked={blockToo} onChange={(event) => setBlockToo(event.target.checked)} className="h-5 w-5 shrink-0 accent-[var(--st-ink)]" />
        Block {name} too
      </label>
      <p className="text-sm leading-snug text-[var(--st-ink-soft)]">They’re never told who reported them.</p>
      <p role="alert" className="text-[15px] empty:hidden">{problem}</p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy || !reason} className="st-hand st-button st-button-primary">{busy ? "Sending…" : "Report it"}</button>
        <button type="button" disabled={busy} onClick={onCancel} className="st-hand st-button">Never mind</button>
      </div>
    </form>
  );
}

/**
 * What can be done about a pin, an answer or a page that isn't yours: report it, block or hide
 * whoever it belongs to, and for the owner, take it down. `care` holds the ways to do each.
 */
export default function Care({ kind, id, person, care, onClose }) {
  const [step, setStep] = useState("menu"); // "menu" | "report" | "block" | "down" | "done"
  const [said, setSaid] = useState("");
  const [problem, setProblem] = useState("");
  const boxRef = useRef(null);
  const name = person.name || `@${person.handle}`;
  useEffect(() => boxRef.current?.focus({ preventScroll: true }), [step]);

  const attempt = async (action) => {
    setProblem("");
    try {
      const result = await action();
      if (result?.problem) setProblem(result.problem);
    } catch {
      setProblem("That didn’t go through. Try again in a moment.");
    }
  };
  const sure = (question, detail, yes, action) => (
    <div className="space-y-3">
      <p className="text-[16px] font-semibold">{question}</p>
      <p className="text-[15px] leading-snug">{detail}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => attempt(action)} className="st-hand st-button">{yes}</button>
        <button type="button" onClick={onClose} className="st-hand st-button">Never mind</button>
      </div>
    </div>
  );
  return (
    <div
      ref={boxRef}
      role="group"
      aria-label={`More about ${name}`}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
      className="space-y-3 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] p-4 text-[var(--st-ink)] focus:outline-none"
    >
      {step === "menu" ? (
        <div className="flex flex-wrap gap-2">
          {care.alone || person.resident ? null : <button type="button" onClick={() => setStep("report")} className="st-hand st-button">Report</button>}
          <button type="button" onClick={() => setStep("block")} className="st-hand st-button">{person.resident ? "Hide" : "Block"} {name}</button>
          {care.owner && !person.resident ? <button type="button" onClick={() => setStep("down")} className="st-hand st-button">{kind === "page" ? "Clear this page" : "Take it down"}</button> : null}
          <button type="button" onClick={onClose} className="st-hand st-button st-button-quiet self-center">Close</button>
        </div>
      ) : null}
      {step === "report" ? <ReportForm kind={kind} id={id} name={name} handle={person.handle} care={care} onCancel={onClose} onDone={(line) => { setSaid(line); setStep("done"); }} /> : null}
      {step === "block" ? (
        person.resident
          ? sure(`Hide ${name}?`, "Their pins and answers go away for you. You can bring them back any time, from “Blocked and hidden” at the bottom of Bulletin.", "Hide", () => care.onBlock(person.handle, true))
          : sure(`Block ${name}?`, "You won’t see each other anywhere on Bulletin, and neither of you follows the other any more. They aren’t told. You can undo it any time.", "Block", () => care.onBlock(person.handle, true))
      ) : null}
      {step === "down" ? sure(kind === "page" ? `Clear ${name}’s page?` : "Take this down?", kind === "page" ? "Their name, about, signature and away message are emptied. They keep their handle and picture." : "Nobody else will see it. Whoever wrote it will see that it was taken down.", kind === "page" ? "Clear it" : "Take it down", async () => { const result = await care.onSettle({ kind, id, down: true }); if (!result.problem) onClose(); return result; }) : null}
      {step === "done" ? <div className="flex flex-wrap items-center justify-between gap-3"><p role="status" className="text-[15px] leading-snug">{said}</p><button type="button" onClick={onClose} className="st-hand st-button st-button-quiet">Close</button></div> : null}
      <p role="alert" className="text-[15px] empty:hidden">{problem}</p>
    </div>
  );
}
