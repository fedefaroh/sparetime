import { useMemo } from "react";
import Label from "@/components/sparetime/notes/Label";
import Piece from "@/components/sparetime/notes/Piece";
import { basketLabel, coverPlan, drawBasket, drawJournal, drawLoose, looseLabel } from "@/lib/journal-art";

const count = (pages) => (pages === 1 ? "1 page" : `${pages} pages`);
const NEW = { cover: "kraft", thing: "none" };

function Thing({ name, says, piece, label, plan, onClick }) {
  const { book, scale } = plan;
  return (
    <li>
      <button type="button" aria-label={says ? `${name}, ${says}` : name} onClick={onClick} className="st-hand st-notes-journal" style={{ width: book.w * scale, height: book.h * scale }}>
        <Piece piece={piece} />
        <Label at={label} scale={scale}>{name}</Label>
      </button>
    </li>
  );
}

function Journal({ journal, pages, last, plan, onOpen }) {
  const { w, h } = plan.book;
  const { cover, thing, drawing } = journal;
  const piece = useMemo(() => drawJournal(w, h, { cover, thing, drawing }, { ribbon: last }), [w, h, cover, thing, drawing, last]);
  return <Thing name={journal.name} says={count(pages)} piece={piece} label={coverPlan(w, h, thing).label} plan={plan} onClick={() => onOpen(journal.id)} />;
}

/** The desk: a new journal to make, the ones that are here, the loose pages, and the basket while there's something in it. */
export default function Desk({ plan, journals, pagesIn, lastId, thrown, onMake, onOpen, onBasket }) {
  const { w, h } = plan.book;
  const fresh = useMemo(() => drawJournal(w, h, NEW), [w, h]);
  const loose = useMemo(() => drawLoose(w, h), [w, h]);
  const basket = useMemo(() => drawBasket(w, h), [w, h]);
  return (
    <ul className="st-notes-desk-things" style={{ gridTemplateColumns: `repeat(${plan.columns}, ${w * plan.scale}px)` }}>
      <Thing name="New journal" piece={fresh} label={coverPlan(w, h, "none").label} plan={plan} onClick={onMake} />
      {journals.map((journal) => <Journal key={journal.id} journal={journal} pages={pagesIn(journal.id)} last={journal.id === lastId} plan={plan} onOpen={onOpen} />)}
      <Thing name="Loose pages" says={count(pagesIn(null))} piece={loose} label={looseLabel(w)} plan={plan} onClick={() => onOpen(null)} />
      {thrown ? <Thing name="Recently Deleted" says={count(thrown)} piece={basket} label={basketLabel(w, h)} plan={plan} onClick={onBasket} /> : null}
    </ul>
  );
}
