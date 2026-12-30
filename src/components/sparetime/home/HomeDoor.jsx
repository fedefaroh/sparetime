import { useLayoutEffect, useRef } from "react";
import ClockDock from "@/components/sparetime/ClockDock";
import Cut from "@/components/sparetime/home/Cut";
import { useLettering } from "@/hooks/useLettering";

const shorter = (name) => name.replace(/^(Sparetime|The) /, "");

/** The greeting, as large as its panel lets it be. A long name takes a smaller cut, then goes, before any word is lost; then the line after it does. */
function Hello({ hello, plain, children }) {
  const boxRef = useRef(null);
  const wordsRef = useRef(null);
  const lettering = useLettering();
  useLayoutEffect(() => {
    const [box, words] = [boxRef.current, wordsRef.current];
    const fits = () => box.scrollHeight <= box.clientHeight + 1 && words.scrollWidth <= box.clientWidth + 1;
    const fit = () => {
      box.removeAttribute("data-brief");
      for (const text of new Set([hello, plain])) {
        words.textContent = text;
        for (const size of [1.35, 1.18, 1, 0.86, 0.74]) {
          words.style.setProperty("--fit", size);
          if (fits()) return;
        }
      }
      box.setAttribute("data-brief", "true");
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, [hello, plain, lettering, children]);
  return (
    <div ref={boxRef} className="st-hello">
      <h2><span ref={wordsRef} className="st-cut" /></h2>
      {children}
    </div>
  );
}

/**
 * The cabinet's door: what home says to you, and a key to go on with whatever you last had open. With nothing to go back
 * to it offers somewhere to begin. A running timer, or something that's gone wrong, takes the place of the greeting's second line.
 */
export default function HomeDoor({ plan, place, face, hello, trouble, where, start, onOpen, onOpenClock, onHint }) {
  const { program, line } = where ?? { program: start, line: "" };
  const act = where ? "Continue" : "Start with";

  return (
    <section aria-label={hello.hello} className="st-room-layer">
      <div style={place(plan.hello)}>
        <Hello hello={hello.hello} plain={hello.plain}>
          {trouble ? <p role="status"><span className="st-cut">{trouble}</span></p> : <ClockDock onOpen={onOpenClock} rest={<p><span className="st-cut">{hello.line}</span></p>} />}
        </Hello>
      </div>
      {plan.where && line ? <p className="st-door-line" style={place(plan.where)}><Cut room={plan.where.w * plan.scale}>{line}</Cut></p> : null}
      <button
        type="button"
        aria-label={`${act} ${program.name}${line ? `. ${line}` : ""}`}
        onClick={() => onOpen(program)}
        onPointerEnter={() => onHint(program)}
        onFocus={() => onHint(program)}
        className="st-hand st-door-key"
        style={place(plan.key)}
      >
        <i aria-hidden="true" style={{ backgroundImage: face }} />
        <span className="st-door-act"><Cut>{act}</Cut></span>
        <span className="st-door-name"><Cut room={(plan.key.w - 10) * plan.scale} short={shorter(program.name)}>{program.name}</Cut></span>
      </button>
    </section>
  );
}
