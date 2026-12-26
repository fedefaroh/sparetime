import Blocks from "@/components/sparetime/internet/Blocks";
import { PageLink } from "@/components/sparetime/internet/Link";
import SitePicture from "@/components/sparetime/internet/SitePicture";
import ShareToBulletin from "@/components/sparetime/ShareToBulletin";
import { isProgramLaunchable } from "@/lib/availability";
import { LISTED, PAGES } from "@/lib/internet-pages";

/** One page of a site, under the site's own sign and list of pages. */
export default function SitePage({ page, now, web, headingRef, fresh, onAction, place }) {
  const { site, action } = page;
  const front = page.id === site.id;
  return (
    <article className="st-site" data-look={site.look}>
      {site.nav.length ? (
        <header className="st-site-head">
          {front ? <SitePicture id={site.id} now={now} /> : null}
          <p className="st-site-name">{front ? site.name : <PageLink id={site.id} web={web}>{site.name}</PageLink>}</p>
          {front ? <p className="st-site-line">{site.line}</p> : null}
          <nav aria-label={`${site.name} pages`} className="st-site-nav">
            {site.nav.map((id) => <PageLink key={id} id={id} web={web} aria-current={id === page.id ? "page" : undefined}>{PAGES[id].nav}</PageLink>)}
          </nav>
        </header>
      ) : null}
      <div className={`st-site-body ${fresh ? "st-article-in" : ""}`}>
        {page.kicker ? <p className="text-sm text-[var(--st-ink-soft)]">{page.kicker}</p> : null}
        <h3 ref={headingRef} tabIndex={-1} className="font-display text-[1.5rem] leading-tight outline-none">{page.title}</h3>
        <Blocks body={page.body} now={now} web={web} />
        {action && isProgramLaunchable(action.program) ? (
          <div className="border-t border-[var(--st-line)] pt-4">
            <button type="button" onClick={() => onAction(action.program)} className="st-hand st-button">{action.label}</button>
            <p className="mt-1.5 text-sm text-[var(--st-ink-soft)]">{action.note}</p>
          </div>
        ) : null}
        {page.related ? (
          <nav aria-label="See also" className="border-t border-[var(--st-line)] pt-4">
            <p className="text-sm text-[var(--st-ink-soft)]">See also</p>
            <ul>{page.related.map((id) => <li key={id}><PageLink id={id} web={web} className="st-tap-row inline-flex items-center" /></li>)}</ul>
          </nav>
        ) : null}
        {LISTED.includes(page.id) && page.id !== "about" ? <ShareToBulletin from="internet" share={{ kind: "article", id: page.id, title: "", text: "" }} restore={place()} /> : null}
      </div>
    </article>
  );
}
