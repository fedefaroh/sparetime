import { Board, WoodKey } from "@/components/sparetime/plot/Wood";
import { HARD } from "@/lib/plot-beasts";
import { SPEEDS } from "@/lib/plot-saved";

const Part = ({ title, says, children }) => (
  <section>
    <h3>{title}</h3>
    {says ? <p>{says}</p> : null}
    <div className="st-plot-keys-row">{children}</div>
  </section>
);
/** Everything about how it goes, and the way out. `waits` and `screen` are { label, onClick }. */
export default function Settings({ mode, hard, onHard, speed, onSpeed, waits, screen, touching, onAgain, onGate, onBack }) {
  const keys = (list) => list.map(({ label, onClick }) => <WoodKey key={label} onClick={onClick}>{label}</WoodKey>);
  return (
    <Board name="Settings" says="It’s stopped, and it’s kept as you left it." onBack={onBack}>
      <div className="st-plot-settings">
        {waits.length ? <Part title="Time">{keys(waits)}</Part> : null}
        {mode === "survive" ? (
          <Part title="Monsters" says={["Nothing comes for you, and the Stoneman stays asleep unless you wake him.", "A few at a time, and they don’t hit as hard.", "As many as there are, at full strength."][hard]}>
            {HARD.map((one, i) => <WoodKey key={one.name} on={i === hard} aria-pressed={i === hard} onClick={() => onHard(i)}>{one.name}</WoodKey>)}
          </Part>
        ) : null}
        {touching ? null : (
          <Part title="Mouse and screen">
            <label className="st-plot-speed">
              Mouse speed
              <input type="range" min={Math.log2(SPEEDS.least)} max={Math.log2(SPEEDS.most)} step="any" value={Math.log2(speed)} onChange={(event) => onSpeed(2 ** Number(event.target.value))} aria-valuetext={`${Math.round(speed * 100)}%`} />
            </label>
            {keys(screen)}
          </Part>
        )}
        <Part title="This land" says="It saves by itself, every few seconds and whenever you stop.">
          <WoodKey onClick={onGate}>Back to the gate</WoodKey>
          <WoodKey onClick={onAgain}>Start again</WoodKey>
        </Part>
      </div>
    </Board>
  );
}
