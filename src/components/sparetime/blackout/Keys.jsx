import { KEYS, NO_MOUSE, THUMBS } from "@/lib/blackout-words";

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

/** Every key there is, under the picture while nobody's playing. */
export default function Keys({ touching }) {
  return (
    <div className="st-blackout-keys">
      {touching ? <Rows title="On a phone" rows={THUMBS} /> : <Rows title="Mouse and keys" rows={KEYS} />}
      <div className="grid content-start gap-5">
        {touching ? null : <Rows title="Without a mouse" rows={NO_MOUSE} />}
        <section>
          <h3 className="mb-2 font-semibold">Worth knowing</h3>
          <ul>
            <li>Aim beside a corner and you lean out. Get down behind something, aim, and you come up just far enough to see over.</li>
            <li>There are two more guns lying about. You carry two at a time.</li>
            <li>In the dark they lose you. Your torch and your shots tell them where you are.</li>
            <li>If you’re hit, get behind something for a few seconds and you’ll be all right.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
