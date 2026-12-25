import { useEffect, useRef } from "react";
import { drawPortrait } from "@/lib/roundhouse-draw";
import { FIGHTERS } from "@/lib/roundhouse-engine";

const WIDTH = 72;
const HEIGHT = 92;

function Portrait({ id, side }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext("2d");
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    drawPortrait(ctx, id, side, WIDTH, HEIGHT);
  }, [id, side]);
  return <canvas ref={ref} width={WIDTH * 2} height={HEIGHT * 2} aria-hidden="true" className="block h-[5.75rem] w-[4.5rem]" />;
}

/** All six fighters, one chosen, with the chosen one's type and special below. */
export default function FighterPicker({ label, side, value, onChange }) {
  const chosen = FIGHTERS.find(({ id }) => id === value);
  return (
    <div role="group" aria-label={label} className="space-y-2">
      <p className="text-[15px] font-semibold">{label}</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {FIGHTERS.map(({ id, name, type }) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            aria-label={`${name}, ${type}`}
            onClick={() => onChange(id)}
            className={`st-hand flex min-w-0 flex-col items-center rounded-[var(--st-radius-lg)] border p-1.5 ${value === id ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}
          >
            <span className="flex w-full justify-center rounded-[var(--st-radius)] bg-[#b5b5b5]">
              <Portrait id={id} side={side} />
            </span>
            <span className="mt-1 text-[15px] font-semibold">{name}</span>
          </button>
        ))}
      </div>
      <p className="text-[15px]">
        <span className="font-semibold">{chosen.type}.</span> {chosen.special.name}: {chosen.special.text.charAt(0).toLowerCase() + chosen.special.text.slice(1)}
      </p>
    </div>
  );
}
