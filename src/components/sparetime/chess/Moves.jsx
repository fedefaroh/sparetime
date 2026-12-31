import { useEffect, useRef } from "react";

const STEPS = [["Start", () => 0], ["Back", (at) => at - 1], ["Next", (at) => at + 1], ["Latest", (_, last) => last]];

/** The moves so far on their paper, and the keys that go back and forward through them. Choosing one shows the board as it was after it. */
export default function Moves({ plan, place, names, at, onView }) {
  const listRef = useRef(null), last = names.length, wide = plan.shape === "wide";

  // Keep the shown move in sight, without scrolling anything else.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const shown = list.querySelector('[aria-current="true"]')?.closest("li");
    if (!shown) list.scrollTop = 0;
    else if (shown.offsetTop < list.scrollTop) list.scrollTop = shown.offsetTop;
    else if (shown.offsetTop + shown.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = shown.offsetTop + shown.offsetHeight - list.clientHeight;
  }, [at, last]);

  const step = ([name, go], words = name) => {
    const next = go(at, last), off = next === at || next < 0 || next > last;
    return <button type="button" aria-label={words === name ? undefined : name === "Back" ? "Back one move" : "Forward one move"} aria-disabled={off || undefined} data-step={words === name ? undefined : ""} onClick={() => (off ? null : onView(next))} className="st-hand st-button">{words}</button>;
  };
  if (!wide) {
    const row = Math.floor((at - 1) / 2) * 2, shown = at ? `${row / 2 + 1}. ${names[row]}${row + 1 < at ? ` ${names[row + 1]}` : ""}` : last ? "The start" : "No moves yet", box = plan.moves, key = 30;
    return (
      <>
        <div className="st-bench-keys" data-fill style={place({ ...box, w: key })}>{step(STEPS[1], "‹")}</div>
        <p className="st-hearth-strip" style={place({ ...box, x: box.x + key, w: box.w - key * 2 })}>{shown}</p>
        <div className="st-bench-keys" data-fill style={place({ ...box, x: box.x + box.w - key, w: key })}>{step(STEPS[2], "›")}</div>
      </>
    );
  }
  const move = (index) => (index < last ? <button type="button" aria-current={at === index + 1 ? "true" : undefined} aria-label={`Move ${Math.floor(index / 2) + 1}, ${index % 2 ? "Black" : "White"}, ${names[index]}`} onClick={() => onView(index + 1)} className="st-hand">{names[index]}</button> : <span />);
  return (
    <>
      <ol ref={listRef} aria-label="Moves" className="st-hearth-moves" style={place(plan.moves)}>
        {last ? Array.from({ length: Math.ceil(last / 2) }, (_, row) => <li key={row}><span aria-hidden="true">{row + 1}.</span>{move(row * 2)}{move(row * 2 + 1)}</li>) : <li><em>White goes first</em></li>}
      </ol>
      <div role="group" aria-label="Look back through the game">
        {STEPS.map((one, i) => <div key={one[0]} className="st-bench-keys" data-fill style={place(plan.steps[i])}>{step(one)}</div>)}
      </div>
    </>
  );
}
