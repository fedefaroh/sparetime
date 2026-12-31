import { useCallback, useRef, useState } from "react";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import { MOST_STRIPS, titleOf } from "@/lib/music-box-saved";
import { LID } from "@/lib/music-box-tunes";
import { PLACES } from "@/lib/music-room";
import { drawStrip } from "@/lib/music-works";

const FAR = 7, CLEAN = [4, 3].map((beats) => ({ beats, bars: 8, holes: [] })), PER = PLACES - CLEAN.length;
const inBeats = ({ beats }) => (beats === 3 ? "threes" : "fours");

function Roll({ box: { w, h }, scale, strip, clean }) {
  const draw = useCallback((p) => drawStrip(p, w, h, strip, clean), [w, h, strip, clean]);
  return <Drawn w={w} h={h} scale={scale} draw={draw} />;
}

/** The tray in front: the strips from the lid, or clean paper and your own. One's put in the box by pressing it, or carrying it there. */
export default function Tray({ plan, place, strips, inBox, own, page, onOwn, onPage, onLoad, onNew }) {
  const { tabs, tray, scene, deck } = plan.box, { scale } = plan, roomy = tray.cells[0].w * scale >= 140, rootRef = useRef(null), dragged = useRef(false), [carried, setCarried] = useState(null);
  const full = strips.length >= MOST_STRIPS, pages = Math.max(1, Math.ceil(strips.length / PER)), at = Math.min(page, pages - 1), shown = strips.slice(at * PER, at * PER + PER);
  const things = own ? [...CLEAN.map((strip) => ({ key: `new-${strip.beats}`, strip, clean: true, off: full, name: full ? "No room" : `New, in ${inBeats(strip)}`, label: full ? `The drawer holds ${MOST_STRIPS}. Throw one away to make room.` : `A new strip, in ${inBeats(strip)}`, use: () => !full && onNew(strip.beats) })), ...shown.map((strip) => ({ key: strip.id, strip, name: titleOf(strip), label: `${titleOf(strip)}. ${strip.bars} bars, in ${inBeats(strip)}.`, use: () => onLoad(strip) }))]
    : LID.map((strip) => ({ key: strip.id, strip, name: roomy ? strip.name : strip.name.split(", as ")[0], label: `${strip.name}. ${strip.by}.`, use: () => onLoad(strip) }));
  const carry = (event, thing) => {
    dragged.current = false;
    if (event.button !== 0 || thing.off) return;
    const { pointerId, clientX: x0, clientY: y0 } = event, root = rootRef.current;
    const where = (e) => { const box = root.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top]; };
    const follow = (e) => {
      if (e.pointerId !== pointerId || (!dragged.current && Math.hypot(e.clientX - x0, e.clientY - y0) < FAR)) return;
      const [x, y] = where(e);
      if (!dragged.current) { dragged.current = true; setCarried({ key: thing.key, strip: thing.strip, clean: thing.clean, x, y }); }
      const flying = root.querySelector(".st-roll-carried");
      if (flying) flying.style.translate = `${x}px ${y}px`;
    };
    const drop = (e) => {
      if (e.pointerId !== pointerId) return;
      for (const [name, act] of [["pointermove", follow], ["pointerup", drop], ["pointercancel", drop]]) window.removeEventListener(name, act);
      if (!dragged.current) return;
      setCarried(null);
      const [x, y] = where(e).map((n) => n / scale), over = (box) => x >= box.x && x <= box.x + box.w && y >= box.y - 4 && y <= box.y + box.h + 4;
      if (e.type === "pointerup" && (over(scene) || over(deck))) thing.use();
    };
    for (const [name, act] of [["pointermove", follow], ["pointerup", drop], ["pointercancel", drop]]) window.addEventListener(name, act);
  };
  return (
    <div ref={rootRef}>
      <div className="st-bench-keys" data-fill role="group" aria-label="Which strips" style={place(tabs)}>
        <button type="button" aria-pressed={!own} onClick={() => onOwn(false)} className="st-hand st-button">In the lid</button>
        <button type="button" aria-pressed={own} onClick={() => onOwn(true)} className="st-hand st-button">Your strips</button>
        {own && pages > 1 ? <button type="button" data-more="" aria-label={`More strips. This is tray ${at + 1} of ${pages}.`} onClick={() => onPage((at + 1) % pages)} className="st-hand st-button">{`${at + 1} of ${pages} ›`}</button> : null}
      </div>
      <div role="group" aria-label={own ? "Your strips" : "In the lid"}>
        {things.map((thing, i) => {
          const cell = tray.cells[i], gone = inBox === thing.key || carried?.key === thing.key;
          return (
            <button key={thing.key} type="button" aria-label={thing.label} aria-pressed={thing.clean ? undefined : inBox === thing.key} aria-disabled={thing.off || undefined} data-gone={gone || undefined} onPointerDown={(event) => carry(event, thing)} onClick={() => { if (!dragged.current) thing.use(); }} className="st-hand st-rolled" style={place(cell)}>
              <Roll box={cell.art} scale={scale} strip={thing.strip} clean={thing.clean} />
              <b style={{ height: cell.tag.h * scale }}><span>{thing.name}</span></b>
            </button>
          );
        })}
      </div>
      {carried ? <div className="st-roll-carried" aria-hidden="true" style={{ translate: `${carried.x}px ${carried.y}px` }}><Roll box={tray.cells[0].art} scale={scale} strip={carried.strip} clean={carried.clean} /></div> : null}
    </div>
  );
}
