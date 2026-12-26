import { PageLink } from "@/components/sparetime/internet/Link";
import Marked from "@/components/sparetime/bulletin/Marked";
import { PAGES } from "@/lib/internet-pages";
import { isAddress, search } from "@/lib/internet-web";

function List({ results, words, web }) {
  return (
    <ul className="space-y-5">
      {results.map(({ id, line }) => (
        <li key={id}>
          <PageLink id={id} web={web} className="text-[17px] font-semibold" />
          <p className="line-clamp-2"><Marked text={line} words={words} /></p>
          <p className="break-words text-sm text-[var(--st-ink-soft)]">{PAGES[id].address}</p>
        </li>
      ))}
    </ul>
  );
}

/** What was looked for, or an address where there is nothing. Either way, somewhere to go. */
export default function Results({ asked, web, headingRef }) {
  const { found, near } = search(asked, web.been);
  const words = asked.toLowerCase().split(/\s+/).filter((word) => word.length > 2);
  const address = !found.length && isAddress(asked);
  return (
    <div className="st-site" data-look="results">
      <div className="st-site-body">
        <h3 ref={headingRef} tabIndex={-1} className="break-words font-display text-[1.5rem] leading-tight outline-none">{address ? "There’s nothing at that address" : `Looking for “${asked}”`}</h3>
        <p role="status" className="break-words">
          {found.length ? `${found.length} ${found.length === 1 ? "page has" : "pages have"} that.` : address ? `Nobody lives at ${asked}. It may have been written down wrong. These are the nearest.` : "Nothing has all of that in it. These are the nearest."}
        </p>
        <List results={found.length ? found : near} words={found.length ? words : []} web={web} />
        <p className="border-t border-[var(--st-line)] pt-4"><PageLink id="home" web={web} className="st-tap-row inline-flex items-center">Back to the directory</PageLink></p>
      </div>
    </div>
  );
}
