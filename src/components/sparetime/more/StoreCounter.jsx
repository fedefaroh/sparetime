import { useLayoutEffect, useRef } from "react";
import Cut from "@/components/sparetime/home/Cut";
import WholePicture from "@/components/sparetime/home/WholePicture";
import StoreGet from "@/components/sparetime/more/StoreGet";
import { useUninstall } from "@/components/sparetime/more/useUninstall";
import { useLettering } from "@/hooks/useLettering";
import { closedNote } from "@/lib/availability";

/**
 * The counter, with one app on it: its whole picture, its name, a line about it or whatever just happened to it, and its
 * keys. The one that matters downloads it and then opens it; the others tell more about it, and delete it once it's here.
 */
export default function StoreCounter({ program, installed, getting, news, telling, plan, place, onAbout, onDownload, onOpen, onDelete }) {
  const { ask, confirm } = useUninstall(program, (gone) => {
    onDelete(gone);
    requestAnimationFrame(() => document.getElementById("store-get")?.focus({ preventScroll: true }));
  });
  const closed = closedNote(program.id);
  const here = installed && !confirm;
  const width = plan.keys.w * plan.scale;
  const { roomy } = plan;
  const small = !roomy && width - (here ? 108 : 54) >= 48;

  return (
    <section aria-label="On the counter" className="st-counter">
      <button type="button" id="store-look" aria-label={`About ${program.name}`} onClick={() => onAbout(true)} className="st-hand st-shop-look" style={place(plan.look)}>
        <WholePicture program={program} width={plan.look.w} />
      </button>
      <h2 className="st-shop-name" style={place(plan.name)}>
        <Cut key={program.id} room={plan.name.w * plan.scale - 2} short={program.name.replace(/^(Sparetime|The) /, "")}>{program.name}</Cut>
      </h2>
      <Line style={place(plan.line)}>{confirm ? confirm.question : news ?? program.blurb}</Line>
      {confirm ? (
        <div
          key="question" // of its own, so its answer takes the focus
          role="alertdialog"
          aria-label={confirm.label}
          aria-describedby="store-line"
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            confirm.onCancel();
          }}
          className="st-shop-keys"
          style={place(plan.keys)}
        >
          <button type="button" onClick={confirm.onConfirm} className="st-hand st-button st-get">{confirm.action}</button>
          <button type="button" autoFocus onClick={confirm.onCancel} className="st-hand st-button st-get">Keep it</button>
        </div>
      ) : (
        <div key="keys" className="st-shop-keys" style={place(plan.keys)}>
          {closed ? <span className="st-get-closed">{closed.label}</span> : <StoreGet program={program} installed={installed} getting={getting} onDownload={onDownload} onOpen={onOpen} />}
          {roomy || small ? (
            <button type="button" id="store-about" aria-label={telling ? "Back to the shelves" : `About ${program.name}`} onClick={() => onAbout(!telling)} className={`st-hand st-button ${roomy ? "" : "st-slim"}`}>
              {roomy ? (telling ? "Shelves" : "About") : telling ? <i aria-hidden="true" className="st-mark-back" /> : "?"}
            </button>
          ) : null}
          {here ? (
            <button type="button" id={`delete-${program.id}`} aria-label={`Delete ${program.name}`} title="Delete" onClick={ask} className="st-hand st-button st-slim">
              <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M4 1h4v1h3v1H1V2h3zM2 4h8v7H2zM4 5v5h1V5zM7 5v5h1V5z" fillRule="evenodd" /></svg>
            </button>
          ) : null}
        </div>
      )}
    </section>
  );
}

/** A sentence that takes slightly smaller type rather than lose its end. */
function Line({ children: text, style }) {
  const ref = useRef(null);
  const lettering = useLettering();
  const { width, height } = style;
  useLayoutEffect(() => {
    const line = ref.current;
    line.style.fontSize = "";
    for (let size = 15; size > 11 && line.scrollHeight > line.clientHeight + 1; size -= 0.5) line.style.fontSize = `calc(var(--u) * ${size}px)`;
  }, [text, width, height, lettering]);
  return <p ref={ref} id="store-line" role="status" className="st-shop-line" style={style}>{text}</p>;
}
