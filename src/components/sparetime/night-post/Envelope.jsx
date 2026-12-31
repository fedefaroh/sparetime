import { useCallback } from "react";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import { smudgePath } from "@/lib/night-post-draw";
import { piecesOf } from "@/lib/night-post";
import { drawEnvelope } from "@/lib/post-things";

/** An address line. A smudge shows how wide it is and nothing else; what was under it isn't in the page. */
function Line({ line, seed }) {
  return (
    <p>
      {piecesOf(line).map(({ text, length }, index) =>
        text ? (
          <span key={index} className="whitespace-pre">{text}</span>
        ) : (
          <span key={index}>
            <span className="sr-only"> smudge </span>
            <svg aria-hidden="true" className="st-smudge" viewBox={`0 0 ${length * 4} 9`} preserveAspectRatio="none" style={{ width: `${length * 0.52}em` }} shapeRendering="crispEdges">
              <path d={smudgePath(length, seed + index)} fill="#5c5c5c" />
            </svg>
          </span>
        ),
      )}
    </p>
  );
}

/** The letter in hand: its front, its back, or what the lamp shows inside it. */
export default function Envelope({ letter, number, side, box, scale }) {
  const { name, line, house, from, back, lamp, typed } = letter, shape = lamp[0];
  const draw = useCallback((p, w = box.w, h = box.h) => drawEnvelope(p, w, h, { side, seed: number, from, shape }), [box.w, box.h, side, number, from, shape]);
  return (
    <div key={`${number}-${side}`} className="st-office-letter" data-side={side}>
      <Drawn w={box.w} h={box.h} scale={scale} draw={draw} />
      {side === "front" ? (
        <>
          <span className="sr-only">{`Posted: ${from}. Addressed to:`}</span>
          <div className={`st-office-address st-hand-ink ${typed ? "is-typed" : ""}`}>
            <Line line={name ?? line} seed={number * 7} />
            {house ? <Line line={house} seed={number * 13} /> : null}
          </div>
        </>
      ) : null}
      {side === "back" ? <p className={`st-office-back st-hand-ink ${typed ? "is-typed" : ""}`}><span>{back}</span></p> : null}
      {side === "lamp" ? <p className="st-office-shape">{lamp[1]}</p> : null}
    </div>
  );
}
