import { HOLLOWS, SHAPES, pathOf, smudgePath } from "@/lib/night-post-draw";
import { piecesOf } from "@/lib/night-post";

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

function Stamp({ from, seed }) {
  const art = ["M4 12h8v1h-8zM7 3h2v9h-2zM5 9h6v1h-6z", "M4 5h3v5h-3zM9 5h3v5h-3zM7 6h2v6h-2z", "M3 10h10v2h-10zM7 3h1v7h-1zM8 4h3v4h-3z", "M6 3h4v1h-4zM5 4h6v5h-6zM7 9h2v4h-2z"][seed % 4];
  return (
    <div aria-hidden="true" className="absolute right-[4%] top-[7%] flex items-start">
      <svg viewBox="0 0 64 40" className="-mr-3 w-[7rem]" shapeRendering="geometricPrecision">
        <circle cx="22" cy="20" r="17" fill="none" stroke="#6b6b6b" strokeWidth="1.5" />
        <path d="M39 13q4-3 8 0t8 0t8 0M39 20q4-3 8 0t8 0t8 0M39 27q4-3 8 0t8 0t8 0" fill="none" stroke="#6b6b6b" strokeWidth="1.5" />
        <text x="22" y="23" textAnchor="middle" fontSize={from.length > 9 ? 5.4 : 6.6} fontWeight="700" fill="#4a4a4a">{from}</text>
      </svg>
      <svg viewBox="0 0 16 18" className="w-10" shapeRendering="crispEdges">
        <path d="M0 0h16v18h-16z" fill="#171717" /><path d="M1 1h14v16h-14z" fill="#f3f3f3" /><path d="M2 2h12v14h-12z" fill="#7a7a7a" /><path d={art} fill="#f3f3f3" />
      </svg>
    </div>
  );
}

/** One letter, seen from the front, from the back, or held against the lamp. */
export default function Envelope({ letter, number, side }) {
  const { name, line, house, from, back, lamp, typed } = letter;
  return (
    <div key={`${number}-${side}`} className="st-envelope" data-side={side}>
      {side === "front" ? (
        <>
          <span className="sr-only">{`Posted: ${from}. Addressed to:`}</span>
          <Stamp from={from} seed={number} />
          <div className={`st-envelope-address st-hand-ink ${typed ? "is-typed" : ""}`}>
            <Line line={name ?? line} seed={number * 7} />
            {house ? <Line line={house} seed={number * 13} /> : null}
          </div>
        </>
      ) : null}
      {side === "back" ? (
        <>
          <svg aria-hidden="true" viewBox="0 0 80 46" preserveAspectRatio="none" className="st-envelope-flap"><path d="M0 0L40 13L80 0M0 46L27 24M80 46L53 24" fill="none" stroke="#c4c4c4" strokeWidth="1" vectorEffect="non-scaling-stroke" /></svg>
          <p className={`st-envelope-back st-hand-ink ${typed ? "is-typed" : ""}`}><span className="bg-[#f3f3f3] px-1">{back}</span></p>
        </>
      ) : null}
      {side === "lamp" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-[6%] text-center">
          <svg aria-hidden="true" viewBox="0 0 28 16" className="h-[58%]" shapeRendering="crispEdges"><path d={pathOf(SHAPES[lamp[0]])} fill="#8a8a8a" /><path d={pathOf(HOLLOWS[lamp[0]])} fill="#e4e4e4" /></svg>
          <p className="text-[15px] font-semibold leading-snug">{lamp[1]}</p>
        </div>
      ) : null}
    </div>
  );
}
