import { useEffect, useRef } from "react";
import { useDrawnSize } from "@/components/sparetime/room/RoomScale";
import { drawDrive, sceneOf } from "@/lib/night-drive-draw";
import { Light } from "@/lib/night-drive-light";
import { findRoad } from "@/lib/night-drive-roads";
import { airOf } from "@/lib/night-drive-sky";

const USUAL = [176, 99];
const ACROSS = [376, 99]; // one that's two wide

/** A small still picture of a place to drive: a road (its id, with "-back" for the other way) `at` so many metres, or at its best view. `across` makes it twice as wide. */
export function View({ road, at = null, time, weather, car, across = false }) {
  const ref = useRef(null);
  const [width, height] = useDrawnSize(ref, across ? ACROSS : USUAL);
  useEffect(() => {
    const picture = new Light(width, height);
    const { drive, camera } = sceneOf(road, car, at ?? findRoad(road).view, airOf(time, weather));
    drawDrive(picture, { ...drive, ticks: 200 }, camera, { still: true, shown: "nothing" });
    picture.show(ref.current.getContext("2d"));
  }, [road, at, time, weather, car, width, height]);
  return <canvas ref={ref} width={width} height={height} aria-hidden="true" className="block w-full border-b border-[var(--st-line)] bg-[#0d0d0d]" style={{ imageRendering: "pixelated" }} />;
}

/** One to choose, with its picture. `view` is what View takes; `lines` go under the name. */
export default function ViewButton({ view, name, lines = [], pressed, onClick }) {
  const { across } = view;
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`st-hand st-night-card flex min-w-0 flex-col overflow-hidden rounded-[var(--st-radius-lg)] border text-left ${across ? "col-span-2" : ""} ${pressed ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}
    >
      <View {...view} />
      <span className="block px-2.5 py-1.5">
        <span className="block text-[15px] font-semibold leading-snug">{name}</span>
        {lines.filter(Boolean).map((line) => <span key={line} className="block text-sm font-normal tabular-nums text-[var(--st-ink-soft)]">{line}</span>)}
      </span>
    </button>
  );
}
