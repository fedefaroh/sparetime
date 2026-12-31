import { useRef } from "react";
import { useOneWidth } from "@/hooks/useOneWidth";

/** The seven things on the shelf. Each opens its part of Settings. */
export default function SettingsShelf({ sections, open, now, plan, place, onOpen }) {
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
          className="st-hand st-setting"
          style={place(plan.places[i])}
        >
          <span><span className="st-cut">{id === "sound" ? "Sound" : label}</span></span>
        </button>
      ))}
    </nav>
  );
}
