/** What there is to choose, each tab saying what it's set to: [[id, label, value]]. The panel is `night-panel`. */
export default function Tabs({ tabs, value, onChange, label: name = "What to choose", wide = tabs.length > 3 ? "sm:grid-cols-4" : "sm:grid-cols-3" }) {
  return (
    <div role="tablist" aria-label={name} className={`grid grid-cols-2 gap-2 ${wide}`}>
      {tabs.map(([id, label, now]) => (
        <button key={id} type="button" role="tab" id={`night-tab-${id}`} aria-selected={value === id} aria-controls="night-panel" onClick={() => onChange(id)} className={`st-hand min-h-[3.25rem] min-w-0 rounded-[var(--st-radius)] border px-3 py-1.5 text-left ${value === id ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}>
          <span className="block text-sm font-normal text-[var(--st-ink-soft)]">{label}</span>
          <span className="block truncate text-[15px] font-semibold">{now}</span>
        </button>
      ))}
    </div>
  );
}
