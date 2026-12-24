import { releaseDate } from "@/lib/app-releases";

function Release({ release }) {
  return (
    <div className="space-y-1">
      <p className="text-sm text-[var(--st-ink-soft)]">
        Version {release.version} · <time dateTime={release.date}>{releaseDate(release.date)}</time>
      </p>
      {release.notes.map((note) => <p key={note} className="max-w-[42rem] text-[15px]">{note}</p>)}
    </div>
  );
}

/** What changed in an app: its latest release, with the earlier ones behind Version history. */
export default function StoreReleases({ releases }) {
  const [latest, ...earlier] = releases;
  return (
    <section aria-labelledby="store-app-news" className="space-y-2 border-t border-[var(--st-line)] pt-4">
      <h4 id="store-app-news" className="st-title">What&apos;s new</h4>
      <Release release={latest} />
      {earlier.length > 0 ? (
        <details>
          <summary className="st-hand flex min-h-[var(--st-touch)] w-fit items-center text-[15px] font-semibold underline underline-offset-4">Version history</summary>
          <div className="space-y-3">{earlier.map((release) => <Release key={release.version} release={release} />)}</div>
        </details>
      ) : null}
    </section>
  );
}
