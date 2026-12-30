import { STATIONS } from "@/lib/radio-stations";

/** The stations printed on the glass, each over or under its own mark. Touching a name goes there. `every` is how far apart two marks are and `from` where the first is, in CSS pixels. */
export function StationNames({ under = false, currentId, from, every, onChoose, style }) {
  return (
    <ul aria-label={under ? "More stations" : "Stations"} className="st-set-names" data-under={under || undefined} style={style}>
      {STATIONS.map((station, i) => (i % 2 === (under ? 1 : 0) ? (
        <li key={station.id} style={{ left: from + every * i, width: every * 2 }}>
          <button type="button" aria-pressed={station.id === currentId} onClick={() => onChoose(i)} className="st-hand">{station.name}</button>
        </li>
      ) : null))}
    </ul>
  );
}

/** The same ten as keys in the set's front, where the glass is too narrow to print them on. */
export function StationKeys({ currentId, onChoose, style }) {
  return (
    <ul aria-label="Stations" className="st-bench-keys st-set-keys" style={style}>
      {STATIONS.map((station, i) => (
        <li key={station.id}><button type="button" aria-pressed={station.id === currentId} onClick={() => onChoose(i)} className="st-hand st-button">{station.name}</button></li>
      ))}
    </ul>
  );
}
