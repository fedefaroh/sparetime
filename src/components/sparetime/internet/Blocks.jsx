import { Words } from "@/components/sparetime/internet/Link";
import { rowsOf } from "@/lib/internet-pages";
import { forToday, hourText, isOpenAt, onNow } from "@/lib/internet-web";

function Schedule({ block, now, web }) {
  const rows = rowsOf(block);
  const at = now ? onNow(rows, now) : -1;
  if (block.brief) {
    if (at < 0) return null;
    const [, to, name, about] = rows[at];
    return (
      <div className="st-site-box">
        <p className="text-sm text-[var(--st-ink-soft)]">On the air now, until {hourText(to).toLowerCase().replace(/([ap])m$/, (part) => part.toUpperCase())}</p>
        <p className="mt-1 text-[17px] font-semibold">{name}</p>
        <p>{about}</p>
      </div>
    );
  }
  return (
    <ul className="st-site-rows">
      {rows.map(([from, to, name, about], index) => (
        <li key={from} aria-current={index === at ? "time" : undefined}>
          <span className="st-site-term">{hourText(from)}</span>
          <span><b className="font-semibold">{name}</b>{index === at ? <span className="st-site-now">On now</span> : null}<br />{about}<span className="sr-only"> Until {hourText(to)}.</span></span>
        </li>
      ))}
    </ul>
  );
}

const KINDS = {
  heading: ({ block }) => <h4 className="st-site-heading">{block.text}</h4>,
  quote: ({ block, web }) => (
    <blockquote className="border-l-2 border-[var(--st-border-strong)] pl-4">
      <p className="text-[17px] leading-snug">“<Words text={block.text} web={web} />”</p>
      <footer className="mt-1 text-sm text-[var(--st-ink-soft)]">{block.cite}</footer>
    </blockquote>
  ),
  card: ({ block }) => (
    <figure className="border border-dashed border-[var(--st-border-strong)] px-4 py-3">
      <figcaption className="text-sm text-[var(--st-ink-soft)]">{block.label}</figcaption>
      <p className="st-site-typed mt-1.5 break-words text-[17px]">{block.text}</p>
    </figure>
  ),
  sign: ({ block }) => <p className="st-site-typed st-site-box">{block.text}</p>,
  rows: ({ block, web }) => (
    <ul className="st-site-rows">
      {block.rows.map(([term, words]) => (
        <li key={term}><span className="st-site-term"><Words text={term} web={web} /></span><span><Words text={words} web={web} /></span></li>
      ))}
    </ul>
  ),
  schedule: Schedule,
  today: ({ block, now }) =>
    now && (
      <div className={`st-site-box ${block.tag ? "st-site-tag" : ""}`}>
        <p className="text-sm text-[var(--st-ink-soft)]">{block.label}</p>
        <p className={`mt-1 text-[17px] leading-snug ${block.sign ? "st-site-typed" : ""}`}>{forToday(block.days, now)}</p>
      </div>
    ),
  hours: ({ block, now }) => {
    if (!now) return null;
    const open = isOpenAt(block, now);
    return <p className="flex items-baseline gap-2 font-semibold"><span aria-hidden="true" className="st-site-lamp" data-on={open} />{open ? block.open : block.closed}</p>;
  },
};

/** A page's words. Anything that depends on the day or the hour waits for this device's clock. */
export default function Blocks({ body, now, web }) {
  return body.map((block, index) => {
    if (typeof block === "string") return <p key={index}><Words text={block} web={web} /></p>;
    const Kind = KINDS[block.type];
    return <Kind key={index} block={block} now={now} web={web} />;
  });
}
