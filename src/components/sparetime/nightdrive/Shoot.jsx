import { useCallback, useState } from "react";
import { Pick, Tile } from "@/components/sparetime/nightdrive/PartTiles";
import { drawShot } from "@/lib/night-drive-develop";
import { FIRST_SHOT, FRAMES, LIGHTS, PLACES, REACHES, placeOf } from "@/lib/night-drive-shoot";
import { TIMES, WEATHERS } from "@/lib/night-drive-sky";

const ROWS = [["place", "Place"], ["light", "Light"], ["sky", "Sky"], ["camera", "Camera"]];
const SLIDERS = [["up", "Height"], ["near", "Closeness"], ["aside", "Left or right"]];

/** Buttons side by side, one chosen. `options` is a list of [id, label]. */
export function Switch({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="st-night-switch st-night-many">
      {options.map(([id, words]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`st-hand st-button ${value === id ? "st-on" : ""}`}>{words}</button>)}
    </div>
  );
}

/** Your car somewhere, in this light and at this time. It's always clear, since at this size snow is all you'd see. Slow to draw, so they take turns. */
function PlacePicture({ car, place, light, time, after }) {
  const draw = useCallback((p) => drawShot(p, car, { ...FIRST_SHOT, place, light, time, near: 0.95 }, { still: true }), [car, place, light, time]);
  return <Tile draw={draw} after={after} />;
}

/** Setting up a photograph: where, in what light, under what sky, and where the camera is. `shot` is how it is now, and `count` how many are kept. */
export default function Shoot({ car, shot, count, busy, onChange, onPhotographs, onTake }) {
  const [row, setRow] = useState("place");
  const { light, time, weather } = shot;
  return (
    <>
      <div className="st-night-line">
        <Switch label="The shoot" options={ROWS} value={row} onChange={setRow} />
        <div className="st-night-steps">
          <button type="button" disabled={!count} onClick={onPhotographs} className="st-hand st-button">Photographs{count ? `, ${count}` : ""}</button>
          <button type="button" aria-disabled={busy} onClick={onTake} className="st-hand st-button st-button-primary">Take it</button>
        </div>
      </div>
      {row === "place" ? (
        <div role="group" aria-label="Place" className="st-night-tiles st-night-places" style={{ "--n": PLACES.length }}>
          {PLACES.map(({ id, name }, i) => <Pick key={id} on={shot.place === id} onClick={() => onChange({ place: id })} picture={<PlacePicture car={car} place={id} light={light} time={time} after={i + 1} />}>{name}</Pick>)}
        </div>
      ) : null}
      {row === "light" ? (
        <div role="group" aria-label="Light" className="st-night-lights">
          {LIGHTS.map(([id, name, about]) => (
            <button key={id} type="button" aria-pressed={light === id} onClick={() => onChange({ light: id })} className={`st-hand rounded-[var(--st-radius)] border px-3.5 py-2 text-left text-[15px] ${light === id ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}>
              <span className="block font-semibold">{name}</span>
              <span className="block text-[var(--st-ink-soft)]">{about}</span>
            </button>
          ))}
        </div>
      ) : null}
      {row === "sky" ? placeOf(shot.place).paper ? <p className="py-3 text-[15px] text-[var(--st-ink-soft)]">There’s no sky on paper. Choose the Garage or a road for that.</p> : (
        <div className="st-night-line">
          <Switch label="Time" options={TIMES.map(({ id, name }) => [id, name])} value={time} onChange={(next) => onChange({ time: next })} />
          <Switch label="Weather" options={WEATHERS.map(({ id, name }) => [id, name])} value={weather} onChange={(next) => onChange({ weather: next })} />
        </div>
      ) : null}
      {row === "camera" ? (
        <div className="st-night-line">
          {SLIDERS.map(([part, words]) => {
            const [min, max, step] = REACHES[part];
            return (
              <label key={part} className="st-night-slide">
                {words}
                <input type="range" min={min} max={max} step={step} value={shot[part]} onChange={(event) => onChange({ [part]: Number(event.target.value) })} />
              </label>
            );
          })}
          <Switch label="Shape" options={FRAMES} value={shot.frame} onChange={(frame) => onChange({ frame })} />
        </div>
      ) : null}
    </>
  );
}
