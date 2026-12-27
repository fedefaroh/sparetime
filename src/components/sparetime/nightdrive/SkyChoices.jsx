import Choice from "@/components/sparetime/game/Choice";
import ViewButton from "@/components/sparetime/nightdrive/View";
import { SHOWN } from "@/lib/night-drive-saved";
import { GRAVITIES, GRIPS, TIMES, TRAFFIC, WEATHERS } from "@/lib/night-drive-sky";

const names = (list) => list.map(([id, name]) => [id, name]);
const about = (list, id) => list.find((each) => each.id === id).about;

/** The time and the weather in words, for while you're out. `onChange` is given what changed: { time } or { weather }. */
export function SkyChoices({ time, weather, onChange }) {
  return (
    <div className="space-y-4">
      <Choice label="Time" options={TIMES.map(({ id, name }) => [id, name])} value={time} onChange={(id) => onChange({ time: id })} />
      <Choice label="Weather" options={WEATHERS.map(({ id, name }) => [id, name])} value={weather} onChange={(id) => onChange({ weather: id })} />
    </div>
  );
}

/** The same with pictures of the road you've chosen, for before you set off. */
export function SkyGrid({ road, car, time, weather, onChange }) {
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Time" className="space-y-2">
        <p className="text-[15px] font-semibold">Time</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TIMES.map(({ id, name }) => <ViewButton key={id} view={{ road, car, time: id, weather }} name={name} pressed={id === time} onClick={() => onChange({ time: id })} />)}
        </div>
      </div>
      <div role="group" aria-label="Weather" className="space-y-2">
        <p className="text-[15px] font-semibold">Weather</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {WEATHERS.map(({ id, name }) => <ViewButton key={id} view={{ road, car, time, weather: id }} name={name} pressed={id === weather} onClick={() => onChange({ weather: id })} />)}
        </div>
      </div>
      <p aria-live="polite" className="text-[15px] text-[var(--st-ink-soft)]">{about(TIMES, time)}. {about(WEATHERS, weather)}.</p>
    </div>
  );
}

/** How much is written on the screen while you're out in Just Drive. */
export const ShownChoice = ({ shown, onChange }) => <Choice label="On the screen" options={SHOWN} value={shown} onChange={(id) => onChange({ shown: id })} />;

/** Just Drive's own rules. `onChange` is given the one that changed. */
export function RuleChoices({ rules, onChange }) {
  return (
    <div className="space-y-4">
      <Choice label="Other cars" options={names(TRAFFIC)} value={rules.traffic} onChange={(traffic) => onChange({ traffic })} />
      <Choice label="Grip" options={names(GRIPS)} value={rules.grip} onChange={(grip) => onChange({ grip })} />
      <Choice label="Gravity" options={names(GRAVITIES)} value={rules.gravity} onChange={(gravity) => onChange({ gravity })} />
      <Choice label="The time" options={[[false, "Stays where it is"], [true, "Goes by slowly"]]} value={rules.passing} onChange={(passing) => onChange({ passing })} />
      {rules.passing ? <p className="text-[15px] text-[var(--st-ink-soft)]">Dusk to first light is about twelve minutes of driving. Then it stays light.</p> : null}
    </div>
  );
}
