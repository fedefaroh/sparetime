import { useCallback, useEffect, useState } from "react";
import Instrument from "@/components/sparetime/clock/Instrument";
import Cut from "@/components/sparetime/home/Cut";
import { HUNG, drawHung, drawPeg } from "@/lib/making-pieces";

const STEP = HUNG.w + 4;

/** Finished work, pegged up to dry: newest first, as many as go on the line, and a word at its end for the rest. `cellsOf` gives a piece's 32 by 32 cells. */
export default function PegLine({ plan, place, pieces, cellsOf, noun, onTake }) {
  const [page, setPage] = useState(0);
  const each = Math.max(2, Math.floor((plan.line.w + 4) / STEP)), room = each * plan.lines, holds = pieces.length > room ? room - 1 : room;
  const pages = Math.max(1, Math.ceil(pieces.length / holds)), at = Math.min(page, pages - 1), shown = pieces.slice(at * holds, (at + 1) * holds);
  const first = pieces[0];
  useEffect(() => setPage(0), [first]); // what's just been pegged up is seen
  const spot = (i) => place({ x: plan.line.x + (i % each) * STEP, y: plan.line.y + Math.floor(i / each) * (HUNG.h + 2), w: HUNG.w, h: HUNG.h });
  return (
    <ul aria-label={`On the line: ${pieces.length} ${pieces.length === 1 ? noun : `${noun}s`}`}>
      {shown.map((piece, i) => <li key={piece}><Hung piece={piece} cellsOf={cellsOf} scale={plan.scale} style={spot(i)} label={`Take down ${noun} ${at * holds + i + 1} of ${pieces.length}`} onTake={() => onTake(piece)} /></li>)}
      {pieces.length ? null : Array.from({ length: Math.min(3, each) }, (_, i) => <li key={i} aria-hidden="true" style={{ ...spot(i), pointerEvents: "none" }}><Instrument draw={drawPeg} scale={plan.scale} /></li>)}
      {pages > 1 ? <li><button type="button" onClick={() => setPage((at + 1) % pages)} aria-label={`More on the line, ${at + 1} of ${pages}`} className="st-hand st-peg-more" style={spot(room - 1)}><Cut>More</Cut></button></li> : null}
    </ul>
  );
}
function Hung({ piece, cellsOf, scale, style, label, onTake }) {
  const draw = useCallback(() => drawHung(cellsOf(piece)), [piece, cellsOf]);
  return <button type="button" aria-label={label} onClick={onTake} className="st-hand st-peg" style={style}><Instrument draw={draw} scale={scale} /></button>;
}
