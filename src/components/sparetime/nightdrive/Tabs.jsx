/** What there is to change, one tab at a time: [[id, label]]. The panel is `night-panel`. */
export default function Tabs({ tabs, value, onChange, label: name }) {
  return (
    <div role="tablist" aria-label={name} className="st-night-tabs">
      {tabs.map(([id, label]) => <button key={id} type="button" role="tab" id={`night-tab-${id}`} aria-selected={value === id} aria-controls="night-panel" onClick={() => onChange(id)} className="st-hand">{label}</button>)}
    </div>
  );
}
