/** One setting to turn on or off: a peg that slides in a slot, and the whole row is its label. */
export default function Choice({ label, detail, ...input }) {
  return (
    <label className="st-hand st-switch">
      <input type="checkbox" role="switch" className="sr-only" {...input} />
      <i aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <b>{label}</b>
        {detail ? <span className="st-fine block">{detail}</span> : null}
      </span>
    </label>
  );
}
