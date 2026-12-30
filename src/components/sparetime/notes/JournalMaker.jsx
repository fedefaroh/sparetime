import { useEffect, useMemo, useRef, useState } from "react";
import Piece from "@/components/sparetime/notes/Piece";
import { coverPlan, drawJournal, drawPaper, drawPiece, drawThing } from "@/lib/journal-art";
import { COVERS, JOURNAL_NAME, NEW_JOURNAL, PAPERS, THINGS, isDrawing } from "@/lib/journals";
import { DRAWING_KEY } from "@/lib/pixel-draw-store";

const PIECES = {
  cover: COVERS.map((one) => ({ ...one, piece: drawPiece(38, one.id) })),
  thing: THINGS.map((one) => ({ ...one, piece: drawThing(one.id) })),
  paper: PAPERS.map((one) => ({ ...one, piece: drawPaper(38, one.id) })),
};

function readDrawing() {
  try {
    const cells = window.localStorage.getItem(DRAWING_KEY);
    return isDrawing(cells) ? cells : null;
  } catch {
    return null;
  }
}

function Pieces({ title, name, options, value, scale, onChange }) {
  return (
    <fieldset>
      <legend>{title}</legend>
      <div className="st-notes-pieces" style={{ "--piece": `${42 * scale}px` }}>
        {options.map((one) => (
          <label key={one.id} title={one.name} className="st-hand">
            <input type="radio" name={name} value={one.id} checked={value === one.id} onChange={() => onChange(one.id)} className="sr-only" />
            <Piece piece={one.piece} />
            <span>{one.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** What happens to a journal's pages is asked before it goes. */
function TakeApart({ pages, onRemove }) {
  const [asking, setAsking] = useState(false);
  const keepRef = useRef(null);
  useEffect(() => {
    if (asking) keepRef.current.focus();
  }, [asking]);
  if (!asking) return <button type="button" onClick={() => setAsking(true)} className="st-hand st-button">Delete this journal</button>;
  return (
    <div role="alertdialog" aria-label="Delete this journal" className="st-asking space-y-3">
      <p>{pages ? `${pages === 1 ? "There’s 1 page" : `There are ${pages} pages`} in it. Keep what’s written?` : "It’s empty. Its cover can’t be brought back."}</p>
      <div className="flex flex-wrap gap-2">
        <button ref={keepRef} type="button" onClick={() => setAsking(false)} className="st-hand st-button">Keep the journal</button>
        {pages ? <button type="button" onClick={() => onRemove(false)} className="st-hand st-button">Keep the pages loose</button> : null}
        <button type="button" onClick={() => onRemove(true)} className="st-hand st-button">{pages ? "Delete the pages too" : "Delete it"}</button>
      </div>
    </div>
  );
}

/** Makes a journal, or changes one: its name is written on the label itself, and the cover changes as things are chosen. */
export default function JournalMaker({ plan, place, journal, pages, onDone, onRemove }) {
  const [look, setLook] = useState(journal ?? NEW_JOURNAL);
  const [drawing] = useState(() => journal?.drawing ?? readDrawing());
  const nameRef = useRef(null);
  const { book, key, choices } = plan.maker;
  const { cover, thing, name, paper } = look;
  const change = (part) => (value) => setLook((was) => ({ ...was, [part]: value }));
  const piece = useMemo(() => drawJournal(book.w, book.h, { cover, thing, drawing }), [book.w, book.h, cover, thing, drawing]);
  const things = useMemo(() => (drawing ? [...PIECES.thing, { id: "drawing", name: "Your drawing", piece: drawThing("drawing", drawing) }] : PIECES.thing), [drawing]);
  const { label } = coverPlan(book.w, book.h, thing);
  const { scale } = plan;
  // As large as the name allows on the label.
  const letters = Math.min(label.h * 0.36, (label.w - 8) / Math.max(7, [...name].length * 0.74)) * scale;

  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) nameRef.current.focus({ preventScroll: true });
  }, []);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onDone({ name, cover, thing, paper, drawing: thing === "drawing" ? drawing : undefined });
      }}
    >
      <div style={place(book)}>
        <Piece piece={piece} />
        <div className="st-notes-label" style={{ left: (label.x + 1) * scale, top: (label.y + 3) * scale, width: (label.w - 2) * scale, height: (label.h - 6) * scale, "--label": `${Math.round(letters)}px` }}>
          <input ref={nameRef} type="text" value={name} maxLength={JOURNAL_NAME} onChange={(event) => change("name")(event.target.value)} placeholder="Name it" aria-label="Journal’s name" autoComplete="off" autoCapitalize="sentences" spellCheck={false} className="cursor-text" />
        </div>
      </div>
      <button type="submit" className="st-hand st-button" style={{ ...place(key), minHeight: 0, paddingInline: 0 }}>{journal ? "Done" : "Make it"}</button>
      <div className="st-notes-maker" style={place(choices)}>
        <Pieces title="Cover" name="journal-cover" options={PIECES.cover} value={cover} scale={scale} onChange={change("cover")} />
        <Pieces title="On the cover" name="journal-thing" options={things} value={thing} scale={scale} onChange={change("thing")} />
        <Pieces title="Paper" name="journal-paper" options={PIECES.paper} value={paper} scale={scale} onChange={change("paper")} />
        {journal ? <TakeApart pages={pages} onRemove={onRemove} /> : null}
      </div>
    </form>
  );
}
