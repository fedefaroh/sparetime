import { useEffect, useRef, useState } from "react";
import { isProgramLaunchable } from "@/lib/availability";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

function Block({ item }) {
  if (typeof item === "string") return <p>{item}</p>;
  if (item.type === "quote") {
    return (
      <blockquote className="border-l-2 border-[var(--st-border-strong)] pl-4">
        <p className="font-display text-[1.125rem] leading-snug">“{item.text}”</p>
        <footer className="mt-1 text-xs text-[var(--st-ink-soft)]">{item.cite}</footer>
      </blockquote>
    );
  }
  return (
    <figure className="border border-dashed border-[var(--st-border-strong)] bg-[var(--st-paper)] px-4 py-3">
      <figcaption className="text-xs uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">{item.label}</figcaption>
      <p className="mt-2 font-display text-[1.125rem] tracking-[0.12em]">{item.text}</p>
    </figure>
  );
}

export default function ArticlePage({ page, pageId, seen, backLabel, onBack, onGo, onAction, focusHeading }) {
  const headingRef = useRef(null);
  // The text below the heading comes in from the top down, once per page.
  const [reveal] = useState(() => !seen.has(pageId));
  useEffect(() => {
    seen.add(pageId);
  }, [seen, pageId]);
  useEffect(() => {
    if (focusHeading) headingRef.current?.focus({ preventScroll: true });
  }, [focusHeading]);

  return (
    <article className="mx-auto w-full max-w-[40rem] space-y-4">
      <button type="button" onClick={onBack} className={BUTTON}>
        &larr; {backLabel}
      </button>

      <header>
        {page.tag || page.kicker ? (
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">{page.tag ?? page.kicker}</p>
        ) : null}
        <h3 ref={headingRef} tabIndex={-1} className="mt-2 font-display text-[1.375rem] leading-tight outline-none">
          {page.title}
        </h3>
      </header>

      <div className={reveal ? "st-article-in space-y-4" : "space-y-4"}>
        <div className="space-y-4 text-sm leading-relaxed">
          {page.body.map((item, index) => (
            <Block key={index} item={item} />
          ))}
        </div>

        {page.action && isProgramLaunchable(page.action.program) ? (
          <div className="border-t border-[var(--st-line)] pt-4">
            <button type="button" onClick={() => onAction(page.action.program)} className={BUTTON}>
              {page.action.label}
            </button>
            <p className="mt-1 text-xs text-[var(--st-ink-soft)]">{page.action.note}</p>
          </div>
        ) : null}

        {page.related ? (
          <nav aria-label="Related pages" className="flex flex-wrap gap-2 border-t border-[var(--st-line)] pt-4">
            {page.related.map((link) => (
              <button key={link.id} type="button" onClick={() => onGo(link.id)} className={BUTTON}>
                {link.label}
              </button>
            ))}
          </nav>
        ) : null}

        <div className="border-t border-[var(--st-line)] pt-4">
          <button type="button" onClick={onBack} className={BUTTON}>
            &larr; {backLabel}
          </button>
        </div>
      </div>
    </article>
  );
}