import { useEffect, useState } from "react";
import Beast from "@/components/sparetime/plot/Beast";
import Thing from "@/components/sparetime/plot/Thing";
import { Board, WoodKey } from "@/components/sparetime/plot/Wood";
import { BEASTS } from "@/lib/plot-beasts";
import { guideOf } from "@/lib/plot-guide";

const NAMED = { ShiftLeft: "Shift", ShiftRight: "Shift", Space: "Space", Enter: "Enter", ArrowLeft: "←", ArrowUp: "↑", ArrowDown: "↓", ArrowRight: "→" };
const nameOf = (code) => NAMED[code] ?? (/^Digit[1-9]$/.test(code) ? "–" : code.replace(/^Key/, ""));

const Keys = ({ rows, down, thumbs }) => (
  <dl className="st-plot-caps">
    {rows.map(({ codes, does }) => (
      <div key={codes.join()}>
        <dt>{codes.map((code) => (code === "–" ? <span key={code}>to</span> : <kbd key={code} className={thumbs || code.length > 5 ? "st-plot-wide" : ""} data-on={down.has(code) ? "true" : undefined}>{code}</kbd>))}</dt>
        <dd>{does}</dd>
      </div>
    ))}
  </dl>
);

/** How it's played, a chapter at a time. The keys drawn in it go down when you press the real ones, so they can be tried out here. */
export default function Guide({ mode, touching, first, onBack }) {
  const chapters = guideOf(mode, touching);
  const [open, setOpen] = useState(0);
  const [down, setDown] = useState(() => new Set());
  const { name, keys, facts, beasts, more } = chapters[Math.min(open, chapters.length - 1)];
  useEffect(() => {
    const change = (one, on) => setDown((was) => {
      if (was.has(one) === on) return was;
      const next = new Set(was);
      if (on) next.add(one);
      else next.delete(one);
      return next;
    });
    const buttons = ["Click", "", "Right-click"];
    const does = {
      keydown: (event) => change(nameOf(event.code), true),
      keyup: (event) => change(nameOf(event.code), false),
      pointerdown: (event) => event.pointerType === "mouse" && change(buttons[event.button], true),
      pointerup: (event) => event.pointerType === "mouse" && change(buttons[event.button], false),
      blur: () => setDown(new Set()),
    };
    for (const [event, how] of Object.entries(does)) window.addEventListener(event, how, true);
    return () => {
      for (const [event, how] of Object.entries(does)) window.removeEventListener(event, how, true);
    };
  }, []);
  return (
    <Board name="Guide" says={first ? "Have a look round it, then start. It’s always here." : touching ? "How it’s played." : "How it’s played. Try the keys: they go down here as well."} back={first ? "Start" : undefined} onBack={onBack}>
      <div className="st-plot-guide">
        <div className="st-plot-chapters" role="group" aria-label="Chapters">
          {chapters.map((one, i) => <WoodKey key={one.name} on={i === open} aria-pressed={i === open} onClick={() => setOpen(i)}>{one.name}</WoodKey>)}
        </div>
        <section aria-label={name} className="st-plot-chapter">
          {more ? (
            <div className="st-plot-pair">
              <Keys rows={keys} down={down} />
              <div><h3>{more.title}</h3><Keys rows={more.keys} down={down} /></div>
            </div>
          ) : keys ? <Keys rows={keys} down={down} thumbs={touching} /> : null}
          {beasts ? <ul className="st-plot-facts">{beasts.map(({ id, text }) => <li key={id}><div className="st-well"><Beast id={id} /></div><div><b>{BEASTS[id].name}</b><p>{text}</p></div></li>)}</ul> : null}
          {facts ? <ul className="st-plot-facts">{facts.map(({ id, title, text }) => <li key={title}><div className="st-well"><Thing id={id} /></div><div><b>{title}</b><p>{text}</p></div></li>)}</ul> : null}
        </section>
      </div>
    </Board>
  );
}
