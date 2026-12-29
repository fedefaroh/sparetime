import { useLayoutEffect, useRef } from "react";
import { useLettering } from "@/hooks/useLettering";

const NARROWEST = 62;

/** The six things on the shelf. Each opens its part of Settings, and says how it's set when it's pointed at. */
export default function SettingsShelf({ sections, open, now, plan, place, onOpen, onHint }) {
  const ref = useRef(null);
  const lettering = useLettering();

  // One width of lettering for all six: whichever the longest needs.
  useLayoutEffect(() => {
    const names = [...ref.current.querySelectorAll(".st-cut")];
    const room = names[0].closest("button").clientWidth - 8 * plan.scale;
    for (let width = 100; width >= NARROWEST; width -= 2) {
      for (const name of names) name.style.fontStretch = `${width}%`;
      if (names.every((name) => name.getBoundingClientRect().width <= room)) break;
    }
  }, [plan, lettering]);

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
