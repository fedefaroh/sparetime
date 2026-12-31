import { useCallback, useEffect, useRef } from "react";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import { sillSound } from "@/lib/game-sounds";
import { holeOf } from "@/lib/night-post-people";
import { drawPressed } from "@/lib/sill-things";
import { pagesOf, thanksFor } from "@/lib/windowsill";
import { PLANTS } from "@/lib/windowsill-plants";

const onDay = (at) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** The book, open at one plant: what's been pressed on one side, and on the other when, and who has been given one. */
export default function PressedBook({ plan, place, sill, page, onPage, onClose }) {
  const { book, scale } = plan, pages = pagesOf(sill), rootRef = useRef(null), from = useRef(0);
  const index = Math.max(0, page ? PLANTS.findIndex(({ id }) => id === page) : pages.findIndex(({ times }) => times)), { plant, first, times } = pages[index];
  // Somebody given the same thing twice is written down once, the last time.
  const given = [...new Map(sill.given.filter(({ kind }) => kind === plant.id).map((gift) => [gift.to, gift])).values()].reverse();
  const { w, h } = book.sprig, draw = useCallback((p) => drawPressed(p, w, h, plant.id, !times), [w, h, plant.id, times]);
  useEffect(() => { rootRef.current.querySelector("[data-next]").focus({ preventScroll: true }); }, []);
  const go = (step) => { from.current = step; sillSound("turn"); onPage(PLANTS[(index + step + PLANTS.length) % PLANTS.length].id); };
  const keys = (event) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (step) { event.preventDefault(); go(step); } };
  const { leaf, seam } = book, one = seam < leaf.x + 9;
  return (
    <div ref={rootRef} onKeyDown={keys}>
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => go(-1)} className="st-hand" style={place({ x: leaf.x, y: leaf.y, w: one ? leaf.w >> 1 : seam - leaf.x, h: leaf.h })} />
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => go(1)} className="st-hand" style={place({ x: one ? leaf.x + (leaf.w >> 1) : seam, y: leaf.y, w: one ? leaf.w >> 1 : leaf.x + leaf.w - seam, h: leaf.h })} />
      <div key={plant.id} className="st-book-turn" data-from={from.current || undefined}>
        <div className="st-book-sprig" style={place(book.sprig)}><Drawn w={w} h={h} scale={scale} draw={draw} /></div>
        <section aria-label={plant.name} aria-live="polite" className="st-book-words" style={place(book.words)}>
          <h2 className="st-hand-ink">{times ? plant.page : plant.name}</h2>
          <p>{times ? `First pressed on ${onDay(first)}.${times > 1 ? ` ${times} so far.` : ""}` : "An empty page. Pick from a full-grown one and it goes in here."}</p>
          {plan.wide ? <><h3>{times ? "How it grew" : "What to expect"}</h3><p>{times ? plant.stages.map(([, words]) => words).join(" ") : plant.line} {`${plant.days} days from seed, and one watering lasts ${plant.holds}.`}</p></> : null}
          <h3>Given away</h3>
          {given.length ? <ul>{given.map((gift) => <li key={gift.to}><b>{`${holeOf(gift.to).who}, ${onDay(gift.at)}`}</b><span>{thanksFor(gift)}</span></li>)}</ul> : <p>Nobody has one yet.</p>}
        </section>
        {plan.wide ? <p className="st-hand-ink st-book-number" style={place({ x: book.words.x, y: book.words.y + book.words.h - 16, w: book.words.w, h: 16 })}>{`${index + 1} of ${PLANTS.length}`}</p> : null}
      </div>
      <div className="st-bench-keys" data-fill style={place(book.keys)}>
        <button type="button" aria-label="The page before" onClick={() => go(-1)} className="st-hand st-button">Before</button>
        <button type="button" onClick={onClose} className="st-hand st-button">Shut the book</button>
        <button type="button" data-next="" data-ready="" aria-label="The next page" onClick={() => go(1)} className="st-hand st-button">Next</button>
      </div>
    </div>
  );
}
