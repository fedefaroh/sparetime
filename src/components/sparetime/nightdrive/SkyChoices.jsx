import Choice from "@/components/sparetime/game/Choice";
import { SHOWN } from "@/lib/night-drive-saved";
import { GRAVITIES, GRIPS, TIMES, TRAFFIC, WEATHERS } from "@/lib/night-drive-sky";

const names = (list) => list.map((each) => (Array.isArray(each) ? each.slice(0, 2) : [each.id, each.name]));
const about = (list, id) => list.find((each) => each.id === id).about;

/** The time and the weather. `onChange` is given what changed: { time } or { weather }. `children` are anything else about them. */
export function SkyChoices({ time, weather, onChange, children = null }) {
  return (
    <div className="st-night-group flex flex-wrap gap-x-8 gap-y-3">
      <Choice label="Time" options={names(TIMES)} value={time} onChange={(id) => onChange({ time: id })} />
      <Choice label="Weather" options={names(WEATHERS)} value={weather} onChange={(id) => onChange({ weather: id })} />
      <p aria-live="polite" className="basis-full text-[15px] text-[var(--st-ink-soft)]">{about(TIMES, time)}. {about(WEATHERS, weather)}.</p>
      {children}
    </div>
  );
}

/** Whether the night goes on as you drive. */
export function PassingChoice({ rules, onChange }) {
  return (
    <>
      <Choice label="As you drive" options={[[false, "The time stays"], [true, "It goes by slowly"]]} value={rules.passing} onChange={(passing) => onChange({ passing })} />
      {rules.passing ? <p className="order-last basis-full text-[15px] text-[var(--st-ink-soft)]">Dusk to first light is about twelve minutes of driving. Then it stays light.</p> : null}
    </>
  );
}

/** How much is written on the screen while you're out in Just Drive. */
export const ShownChoice = ({ shown, onChange }) => <Choice label="On the screen" options={SHOWN} value={shown} onChange={(id) => onChange({ shown: id })} />;

/** Just Drive's own rules, with whether the night goes on among them unless `passing` is false. `onChange` is given the one that changed. */
export function RuleChoices({ rules, passing = true, onChange }) {
  return (
    <>
      <Choice label="Other cars" options={names(TRAFFIC)} value={rules.traffic} onChange={(traffic) => onChange({ traffic })} />
      <Choice label="Grip" options={names(GRIPS)} value={rules.grip} onChange={(grip) => onChange({ grip })} />
      <Choice label="Gravity" options={names(GRAVITIES)} value={rules.gravity} onChange={(gravity) => onChange({ gravity })} />
      {passing ? <PassingChoice rules={rules} onChange={onChange} /> : null}
    </>
  );
}
