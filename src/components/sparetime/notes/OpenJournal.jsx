import { useEffect, useMemo, useRef } from "react";
import Piece from "@/components/sparetime/notes/Piece";
import { drawOpen, drawRuling, openPlan } from "@/lib/journal-art";
import { pageName } from "@/lib/journals";
import { pieceUrl } from "@/lib/piece";

const day = (at) => new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", ...(new Date(at).getFullYear() === new Date().getFullYear() ? null : { year: "numeric" }) });
const moment = (at) => new Date(at).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function Contents({ name, journal, pages, current, style, onNew, onOpen, onChange, onExport }) {
  return (
    <section aria-label={`What’s in ${name}`} className="st-notes-page" style={style}>
      <h2>{name}</h2>
      <div className="st-notes-inks">
        <button type="button" onClick={onNew} className="st-hand st-notes-ink">New page</button>
        {journal ? <button type="button" onClick={onChange} aria-label="Change the cover" className="st-hand st-notes-ink">Cover</button> : null}
        {pages.length ? <button type="button" onClick={onExport} className="st-hand st-notes-ink">Export</button> : null}
      </div>
      {pages.length ? (
        <ul className="st-notes-pages">
          {pages.map((page) => (
            <li key={page.id}>
              <button type="button" onClick={() => onOpen(page.id)} aria-current={page.id === current?.id ? "true" : undefined} className="st-hand">
                <span>{pageName(page)}</span>
                <small>{day(page.updatedAt)}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : <p>{journal ? "Nothing written yet." : "Pages that aren’t in a journal are kept here."}</p>}
    </section>
  );
}

function Writing({ page, journals, saveStatus, fresh, style, onWrite, onMove, onExport, onDelete }) {
  const titleRef = useRef(null);
  useEffect(() => {
    if (fresh) titleRef.current.focus({ preventScroll: true });
  }, [fresh]);
  return (
    <section aria-label="The page" className="st-notes-page" style={style}>
      <input ref={titleRef} type="text" value={page.title} onChange={(event) => onWrite({ title: event.target.value })} placeholder="Title" aria-label="Title" maxLength={200} className="st-notes-page-title cursor-text" />
      <textarea value={page.body} onChange={(event) => onWrite({ body: event.target.value })} placeholder="Write here…" aria-label="What’s on the page" className="st-notes-page-words cursor-text" />
      {saveStatus === "failed" ? <p role="alert" className="st-fine pt-2">This couldn’t be saved on this device. It stays here only while Sparetime is open, so press Export to keep a copy.</p> : <p role="status" className="st-fine pt-1">{moment(page.updatedAt)}{saveStatus === "saved" ? ", saved" : ""}</p>}
      <div className="st-notes-page-foot">
        <label className="flex min-w-0 items-center gap-1">
          In
          <select value={page.journal ?? ""} onChange={(event) => onMove(event.target.value || null)} aria-label="Kept in" className="st-hand">
            {journals.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            <option value="">Loose pages</option>
          </select>
        </label>
        <div className="st-notes-inks">
          <button type="button" onClick={onExport} className="st-hand st-notes-ink">Export</button>
          <button type="button" onClick={onDelete} className="st-hand st-notes-ink">Delete</button>
        </div>
      </div>
    </section>
  );
}

/** A journal lying open: what's in it on the left and a page on the right, or one at a time where there's room for one. */
export default function OpenJournal({ plan, place, paper, journal, journals, name, pages, current, onePage, fresh, saveStatus, actions }) {
  const { open, two, scale } = plan;
  const cover = journal?.cover ?? null;
  const piece = useMemo(() => drawOpen(open.w, open.h, { cover, two, paper }), [open.w, open.h, cover, two, paper]);
  const ruling = useMemo(() => pieceUrl(drawRuling(journal?.paper ?? "plain")), [journal?.paper]);
  const at = openPlan(open.w, open.h, two).map(({ x, y, w, h }) => ({ left: x * scale, top: y * scale, width: w * scale, height: h * scale }));
  return (
    <div className="st-notes-open" style={{ ...place(open), "--ruling": ruling }}>
      <Piece piece={piece} />
      {two || !onePage ? <Contents name={name} journal={journal} pages={pages} current={two ? current : null} style={at[0]} onNew={actions.add} onOpen={actions.open} onChange={actions.change} onExport={actions.exportAll} /> : null}
      {two && !current ? <button type="button" onClick={actions.add} className="st-hand st-notes-page st-notes-page-blank" style={at[1]}>Press here to write</button> : null}
      {current && (two || onePage) ? (
        <Writing key={current.id} page={current} journals={journals} saveStatus={saveStatus} fresh={fresh} style={at.at(-1)} onWrite={actions.write} onMove={actions.move} onExport={actions.export} onDelete={actions.remove} />
      ) : null}
    </div>
  );
}
