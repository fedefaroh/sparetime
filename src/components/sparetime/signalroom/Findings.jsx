import { useState } from "react";

const CHOICE = "st-hand st-button w-full justify-start whitespace-normal py-2 text-left";

/** One finding and the two pieces of evidence that show it, judged together by the server. */
export default function Findings({ unlocked, findings, evidence, verdict, busy, onEnter, onChange }) {
  const [finding, setFinding] = useState(null);
  const [proof, setProof] = useState([]);
  if (!unlocked) {
    return <p className="text-[15px] text-[var(--st-ink-soft)]">Go through all the evidence on this page to enter a finding.</p>;
  }
  const choose = (id) => {
    setFinding(id);
    onChange();
  };
  // A third choice takes the place of the oldest.
  const pick = (id) => {
    setProof((now) => (now.includes(id) ? now.filter((one) => one !== id) : [...now, id].slice(-2)));
    onChange();
  };
  return (
    <section aria-label="Your finding" className="space-y-4 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4">
      <div role="group" aria-labelledby="finding-title" className="space-y-2">
        <h4 id="finding-title" className="text-sm font-semibold">Your finding</h4>
        {findings.map(({ id, label }) => (
          <button key={id} type="button" disabled={busy} aria-pressed={finding === id} onClick={() => choose(id)} className={`${CHOICE} ${finding === id ? "st-on" : ""}`}>
            {label}
          </button>
        ))}
      </div>
      <div role="group" aria-labelledby="proof-title" className="space-y-2">
        <h4 id="proof-title" className="text-sm font-semibold">Which two show it?</h4>
        <div className="flex flex-wrap gap-2">
          {evidence.map(({ id, name }) => (
            <button key={id} type="button" disabled={busy} aria-pressed={proof.includes(id)} onClick={() => pick(id)} className={`st-hand st-button text-sm ${proof.includes(id) ? "st-on" : ""}`}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <button type="button" disabled={busy || !finding || proof.length !== 2} onClick={() => onEnter(finding, proof)} className="st-hand st-button st-button-primary w-full">
        Enter it in the log
      </button>
      <p role="status" className="text-[15px] leading-relaxed">{verdict?.feedback}</p>
    </section>
  );
}
