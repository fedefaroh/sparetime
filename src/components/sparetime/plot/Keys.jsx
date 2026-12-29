import { KEYS, KNOW, NO_MOUSE, THUMBS } from "@/lib/plot-words";

const Rows = ({ title, rows }) => (
  <section>
    <h3 className="mb-2 font-semibold">{title}</h3>
    <dl>
      {rows.map(([key, does]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{does}</dd>
        </div>
      ))}
    </dl>
  </section>
);

/** Every key there is, under the picture while you're not walking about. */
export default function Keys({ touching }) {
  return (
    <div className="st-plot-keys">
      {touching ? <Rows title="On a phone" rows={THUMBS} /> : <Rows title="Mouse and keys" rows={KEYS} />}
      <div className="grid content-start gap-5">
        {touching ? null : <Rows title="Without a mouse" rows={NO_MOUSE} />}
        <section>
          <h3 className="mb-2 font-semibold">Worth knowing</h3>
          <ul>{KNOW.map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
      </div>
    </div>
  );
}
