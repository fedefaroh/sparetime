import Choice from "@/components/sparetime/game/Choice";
import { GRAVITIES, GRIPS, TIMES, TRAFFIC, WEATHERS } from "@/lib/night-drive-sky";

const names = (list) => list.map(([id, name]) => [id, name]);
const about = (list, id) => list.find((each) => each.id === id).about;

/** The time and the weather. `onChange` is given what changed: { time } or { weather }. */
export function SkyChoices({ time, weather, onChange, brief = false }) {
  return (
    <div className="space-y-4">
      <Choice label="Time" options={TIMES.map(({ id, name }) => [id, name])} value={time} onChange={(id) => onChange({ time: id })} />
      <Choice label="Weather" options={WEATHERS.map(({ id, name }) => [id, name])} value={weather} onChange={(id) => onChange({ weather: id })} />
      {brief ? null : <p aria-live="polite" className="text-[15px] text-[var(--st-ink-soft)]">{about(TIMES, time)}. {about(WEATHERS, weather)}.</p>}
    </div>
  );
}

/** Just Drive's own rules. `onChange` is given the one that changed. */
export function RuleChoices({ rules, onChange }) {
  return (
    <div className="space-y-4">
      <Choice label="Other cars" options={names(TRAFFIC)} value={rules.traffic} onChange={(traffic) => onChange({ traffic })} />
      <Choice label="Grip" options={names(GRIPS)} value={rules.grip} onChange={(grip) => onChange({ grip })} />
      <Choice label="Gravity" options={names(GRAVITIES)} value={rules.gravity} onChange={(gravity) => onChange({ gravity })} />
      <Choice label="The time" options={[[false, "Stays where it is"], [true, "Goes by"]]} value={rules.passing} onChange={(passing) => onChange({ passing })} />
    </div>
  );
}
