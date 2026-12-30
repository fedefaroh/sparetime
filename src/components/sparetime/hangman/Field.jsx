import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Cut from "@/components/sparetime/home/Cut";
import { LANDS, boardsFor, createField } from "@/lib/scarecrow-field";

const PIECES = ["", "his head", "his coat", "one arm", "both arms", "his trousers", "his hat"];
/** Said with each miss, so the picture isn't the only place it shows. */
export const pieceOf = (misses) => PIECES[misses];
const LETTER = /[a-z]/;
const OFTEN = 32, SELDOM = 90; // ms between drawings, while something's happening and while only the corn is

/** The cornfield, and the word on its fence. `last` is the letter just guessed, whose crow is still on its way. The corn parts for a hand, and a crow that's pressed flutters up. */
export default function Field({ plan, part, place, round, misses, right, status, last }) {
  const { reduceMotion } = useSparetime();
  const { scene, scale } = plan, { word } = round, over = status !== "playing";
  const fence = useMemo(() => boardsFor(scene, word), [scene, word]);
  const field = useMemo(() => createField(scene.w, scene.h, fence, part), [scene, fence, part]);
  const canvasRef = useRef(null), shown = useRef(null), redraw = useRef(() => {});

  // What's already there when it opens, or when it's made again at another size, is simply there. After that it happens.
  useLayoutEffect(() => {
    const before = shown.current, now = performance.now(), next = { word, right, misses, status };
    if (before && !reduceMotion && before.word !== word) field.follow(before, before.scene === scene ? before.field.birds(now) : [], next, now);
    else field.show(next, before?.field === field && !reduceMotion ? now : null);
    shown.current = { field, scene, ...next };
    redraw.current();
  }, [field, scene, word, right, misses, status, reduceMotion]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current, context = canvas.getContext("2d");
    if (!context) return undefined;
    [canvas.width, canvas.height] = [scene.w, scene.h];
    const image = context.createImageData(scene.w, scene.h), target = new Uint32Array(image.data.buffer);
    const paint = () => { field.paint(target, performance.now(), reduceMotion); context.putImageData(image, 0, 0); };
    redraw.current = paint;
    paint();
    if (reduceMotion) return () => { redraw.current = () => {}; };
    let at = 0, frame = requestAnimationFrame(function step(time) {
      frame = requestAnimationFrame(step);
      if (time - at < (field.busy(performance.now()) ? OFTEN : SELDOM) - 4) return;
      at = time;
      paint();
    });
    return () => { cancelAnimationFrame(frame); redraw.current = () => {}; };
  }, [field, scene, reduceMotion]);
  useEffect(() => () => field.over(null), [field]);

  const spotOf = (event) => { const box = canvasRef.current.getBoundingClientRect(); return [((event.clientX - box.left) / box.width) * scene.w, ((event.clientY - box.top) / box.height) * scene.h]; };
  const him = misses === 0 ? "an empty post" : misses === 6 ? "a finished scarecrow" : `a scarecrow, ${misses} of 6 pieces up`, crows = right.length;
  const them = !crows ? "no crows yet" : `${crows} ${crows === 1 ? "crow" : "crows"} ${{ won: "in the corn", lost: "flying away", playing: "on the fence" }[status]}`;
  const said = [...word].map((one) => (!LETTER.test(one) ? (one === " " ? "space" : one) : right.includes(one) ? one.toUpperCase() : "blank")).join(", ");
  return (
    <div className="st-field" style={place(scene)}>
      <canvas
        ref={canvasRef} role="img" aria-label={`A cornfield with ${him}, and ${them}.`} style={{ width: scene.w * scale, height: scene.h * scale }}
        onPointerMove={(event) => { const [x, y] = spotOf(event); if (!reduceMotion) field.over({ x, y }); }} onPointerLeave={() => field.over(null)}
        onPointerUp={(event) => event.pointerType !== "mouse" && field.over(null)} onPointerCancel={() => field.over(null)}
        onPointerDown={(event) => { if (!reduceMotion) field.press(...spotOf(event), performance.now()); }}
      />
      <p className="sr-only">{over ? `The word was ${word}.` : `The word so far: ${said}.`}</p>
      <div aria-hidden="true" className="st-field-word" style={{ fontSize: fence.size * scale * 0.86 }}>
        {fence.boards.map(({ letter, at, x, y, w, h }) => {
          const found = right.includes(letter), mark = !LETTER.test(letter);
          return mark || found || over ? <span key={`${word}${at}${found}`} data-mark={mark || undefined} data-missed={!mark && !found ? "" : undefined} data-fresh={(found && letter === last) || undefined} style={{ left: x * scale, top: y * scale, width: w * scale, height: h * scale, "--lands": `${LANDS}ms` }}>{mark ? letter : <Cut>{letter}</Cut>}</span> : null;
        })}
      </div>
    </div>
  );
}
