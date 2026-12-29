import { useRef } from "react";
import { useOneWidth } from "@/hooks/useOneWidth";

/** The six things on the shelf. Each opens its part of Settings, and says how it's set when it's pointed at. */
export default function SettingsShelf({ sections, open, now, plan, place, onOpen, onHint }) {
  const ref = useRef(null);
  useOneWidth(ref, plan);

  return (
    <nav ref={ref} aria-label="Settings sections">
      {sections.map(({ id, label }, i) => (
        <button
          key={id}
          id={`settings-${id}`}
          type="button"
          aria-label={`${label}. ${now[id]}`}
          aria-current={open === id ? "true" : undefined}
          onClick={() => onOpen(id)}
          onPointerEnter={() => onHint(now[id])}
          onPointerLeave={() => onHint(null)}
          onFocus={() => onHint(now[id])}
          onBlur={() => onHint(null)}
          className="st-hand st-setting"
          style={place(plan.places[i])}
        >
          <span><span className="st-cut">{id === "sound" ? "Sound" : label}</span></span>
        </button>
      ))}
    </nav>
  );
}
