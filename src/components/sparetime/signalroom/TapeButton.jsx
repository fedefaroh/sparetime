/** Plays or stops one tape, with what is on it in words when that is switched on. */
export default function TapeButton({ desk, id, mix, label, words, primary = false }) {
  const on = desk.tape === id;
  return (
    <div className="space-y-2">
      <button type="button" onClick={() => desk.toggle(id, mix)} className={`st-hand st-button ${primary ? "st-button-primary w-full" : ""} ${on && !primary ? "st-on" : ""}`}>
        {on ? "Stop" : label}
      </button>
      {words ? <p className="text-[15px] leading-relaxed text-[var(--st-ink-soft)]">{words}</p> : null}
    </div>
  );
}
