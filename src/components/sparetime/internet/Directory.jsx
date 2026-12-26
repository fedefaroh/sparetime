import { PageLink } from "@/components/sparetime/internet/Link";
import SitePicture from "@/components/sparetime/internet/SitePicture";
import { HOME, PAGES, SITES, SUBJECTS } from "@/lib/internet-pages";

function Mine({ title, note, ids, web }) {
  if (!ids.length) return null;
  return (
    <section aria-label={title} className="st-site-box">
      <h4 className="font-semibold">{title}</h4>
      {note ? <p className="text-sm text-[var(--st-ink-soft)]">{note}</p> : null}
      <ul>
        {ids.map((id) => (
          <li key={id}><PageLink id={id} web={web} className="st-tap-row inline-flex items-center" /> <span className="text-sm text-[var(--st-ink-soft)]">{PAGES[id].site.name}</span></li>
        ))}
      </ul>
    </section>
  );
}

/** Where Internet begins: every site there is, by subject, and the pages kept here. */
export default function Directory({ now, web, kept, headingRef, onSomewhere }) {
  const found = web.been.filter((id) => PAGES[id].unlisted && !kept.includes(id));
  return (
    <div className="st-site" data-look="directory">
      <header className="st-site-head">
        <SitePicture id="directory" now={now} />
      </header>
      <div className="st-site-body">
        <div>
          <h3 ref={headingRef} tabIndex={-1} className="font-display text-[1.75rem] leading-tight outline-none">{HOME.title}</h3>
          <p className="mt-1">Every place on the Internet, as far as anyone here knows.</p>
        </div>
        <Mine title="Kept pages" ids={kept} web={web} />
        <div className="grid gap-x-8 gap-y-6 window-wide:grid-cols-2">
          {SUBJECTS.map(({ name, site, pages }) => (
            <section key={site} aria-label={name}>
              <h4 className="st-site-heading">{name}</h4>
              <p className="mt-2"><PageLink id={site} web={web} className="text-[17px] font-semibold">{SITES[site].name}</PageLink></p>
              <p className="text-sm text-[var(--st-ink-soft)]">{SITES[site].line}</p>
              <ul className="mt-1">{pages.map((id) => <li key={id}><PageLink id={id} web={web} className="st-tap-row inline-flex items-center">{PAGES[id].title}</PageLink></li>)}</ul>
            </section>
          ))}
          <section aria-label="Nowhere in particular">
            <h4 className="st-site-heading">Nowhere in particular</h4>
            <p className="mt-2">If you don’t know what you’re looking for, that’s fine.</p>
            <button type="button" onClick={onSomewhere} className="st-hand st-button mt-3">Take me somewhere</button>
          </section>
        </div>
        <Mine title="Not in the directory" note="You found these yourself." ids={found} web={web} />
        <p className="border-t border-[var(--st-line)] pt-4"><PageLink id="about" web={web} className="st-tap-row inline-flex items-center" /></p>
      </div>
    </div>
  );
}
