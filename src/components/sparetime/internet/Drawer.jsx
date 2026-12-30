import { useCallback, useContext, useEffect, useRef } from "react";
import Drawn, { Hour } from "@/components/sparetime/bulletin/Drawn";
import { PageLink } from "@/components/sparetime/internet/Link";
import { drawPage } from "@/lib/calendar-room";
import { PAGES } from "@/lib/internet-pages";

/** What's in the drawer: the pages someone kept, and the ones they found that aren't in the directory. */
export default function Drawer({ kept, web, style, onLetGo, onClose }) {
  const part = useContext(Hour);
  const page = useCallback((w, h) => drawPage(w, h, part), [part]);
  const titleRef = useRef(null);
  useEffect(() => titleRef.current.focus({ preventScroll: true }), []);
  const found = web.been.filter((id) => PAGES[id].unlisted && !kept.includes(id));
  return (
    <section aria-label="Kept pages" className="st-vera-paper st-line-sheet" style={style}>
      <Drawn draw={page} />
      <header>
        <h2 ref={titleRef} tabIndex={-1}>Kept pages</h2>
        <button type="button" onClick={onClose} className="st-hand st-wall-word">Close</button>
      </header>
      <div className="st-line-slips">
        {kept.length ? (
          <ul>
            {kept.map((id) => (
              <li key={id}>
                <span><PageLink id={id} web={web} /><small>{PAGES[id].site.name}</small></span>
                <button type="button" aria-label={`Take out ${PAGES[id].title}`} onClick={() => { titleRef.current.focus({ preventScroll: true }); onLetGo(id); }} className="st-hand st-wall-word">Take out</button>
              </li>
            ))}
          </ul>
        ) : <p>Nothing yet. Press Keep on any page, and it’s put in here.</p>}
        {found.length ? (
          <>
            <h3>Not in the directory</h3>
            <ul>{found.map((id) => <li key={id}><span><PageLink id={id} web={web} /><small>You found this yourself</small></span></li>)}</ul>
          </>
        ) : null}
      </div>
    </section>
  );
}
