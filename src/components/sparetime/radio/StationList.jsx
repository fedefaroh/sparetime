import { STATIONS } from "@/lib/radio-stations";

/** Every station by name, with what it is good for. */
export default function StationList({ currentId, onChoose }) {
  return (
    <ul aria-label="Stations" className="grid grid-cols-2 gap-2">
      {STATIONS.map((station) => (
        <li key={station.id}>
          <button
            type="button"
            aria-pressed={station.id === currentId}
            onClick={() => onChoose(station.id)}
            className={`st-hand st-button h-full w-full flex-col items-start gap-0.5 whitespace-normal px-3 py-2 text-left ${station.id === currentId ? "st-on" : ""}`}
          >
            <span className="text-[15px] font-semibold leading-tight">{station.name}</span>
            <span className="text-sm font-normal leading-snug">{station.use}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
