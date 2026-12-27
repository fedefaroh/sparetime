import { useCallback } from "react";
import { useArt } from "@/hooks/useArt";
import { SORTING, paintSorting } from "@/lib/night-post-draw";
import { NIGHTS } from "@/lib/night-post-letters";
import { doneCount, isSorted, isStarted, nextNight, nightOf } from "@/lib/night-post-saved";
import { PLACES } from "@/lib/lamplight-houses";

const placesOf = ({ places }) => places.map((id) => PLACES.find((place) => place.id === id).name).map((name, index) => (index && !name.startsWith("Alder") ? name[0].toLowerCase() + name.slice(1) : name)).join(" and ");

/** The sorting room, and the ten nights. They're all open; the letters read best in order. */
export default function Nights({ post, onOpen }) {
  const done = doneCount(post);
  const draw = useCallback((ctx, _, time) => paintSorting(ctx, done, time), [done]);
  const ref = useArt(draw, true);
  const next = nextNight(post);
  return (
    <div className="mx-auto max-w-[48rem] space-y-6">
      <canvas ref={ref} width={SORTING.width} height={SORTING.height} aria-hidden="true" className="st-sorting" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 basis-[16rem] text-[15px]">
          {done === 0 ? "The night shift at the valley’s post office. The rain has got at the addresses. Work out who each letter is for." : done === NIGHTS.length ? "Ten nights, and every letter home. They’re all here to read again." : `${done} of ${NIGHTS.length} nights sorted.`}
        </p>
        {next ? <button type="button" onClick={() => onOpen(next.id)} className="st-hand st-button st-button-primary">{isStarted(nightOf(post, next.id)) ? `Back to night ${next.id}` : `Start night ${next.id}`}</button> : null}
      </div>
      <ol className="grid grid-cols-1 gap-2 window-wide:grid-cols-2">
        {NIGHTS.map((night) => {
          const saved = nightOf(post, night.id);
          return (
            <li key={night.id}>
              <button type="button" onClick={() => onOpen(night.id)} className="st-hand st-button flex h-full w-full items-center gap-3 text-left leading-snug" style={{ whiteSpace: "normal" }}>
                <span aria-hidden="true" className="w-6 flex-none text-center font-display text-[1.25rem]">{night.id}</span>
                <span className="min-w-0 flex-1 py-1">
                  <span className="block"><span className="sr-only">{`Night ${night.id}, `}</span>{night.title}</span>
                  <span className="block text-sm font-normal text-[var(--st-ink-soft)]">{`${placesOf(night)}. ${night.letters.length} letters.`}</span>
                </span>
                <span className="text-sm font-normal text-[var(--st-ink-soft)]">{isStarted(saved) && !isSorted(night, saved) ? "Begun" : saved.done ? "Sorted" : ""}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
