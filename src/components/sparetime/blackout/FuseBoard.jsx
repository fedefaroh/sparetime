import Cabinet from "@/components/sparetime/blackout/Cabinet";
import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import { useYard } from "@/components/sparetime/sportsground/useYard";

/** One switch on the board. Its lever's down until you point at it, or until it's the one that's `on`. */
export function Fuse({ label, on, main, mainRef, onClick, disabled = false, ...rest }) {
  return <button ref={mainRef} type="button" onClick={onClick} disabled={disabled} className={`st-hand st-fuse ${main ? "st-fuse-main" : ""}`} data-on={on ? "true" : undefined} data-pad-start={main ? "" : undefined} {...rest}><span>{label}</span></button>;
}
/** A row of switches where one is up. `options` is a list of [id, label], and `quiet` keeps its name for whoever can't see it. */
export function FuseRow({ label, options, value, quiet = false, onChange }) {
  return (
    <div role="group" aria-label={label} className="st-fuse-row">
      {quiet ? null : <p>{label}</p>}
      <div>{options.map(([id, name]) => <Fuse key={String(id)} label={name} on={id === value} aria-pressed={id === value} onClick={() => onChange(id)} />)}</div>
    </div>
  );
}
/** A number with a switch either side of it. */
export function FuseCount({ label, value, least, most, onLess, onMore }) {
  return (
    <div role="group" aria-label={label} className="st-fuse-row st-fuse-count">
      <p>{label}</p>
      <div><Fuse label="−" aria-label="Fewer" onClick={onLess} disabled={value <= least} /><output>{value}</output><Fuse label="+" aria-label="More" onClick={onMore} disabled={value >= most} /></div>
    </div>
  );
}
/** What the browser wouldn't do, if it won't save. */
export function Unkept() {
  const { unkept } = useYard();
  return unkept ? <p role="status">This browser isn’t letting Sparetime save, so this won’t be here next time.</p> : null;
}

/**
 * The fuse board along the bottom: what it's about in the window, and switches for what you can do. `actions` are { label, onClick, disabled }, the
 * first of them the one you most likely want. `over` is when it's laid over a stopped night. `beside` goes between the two.
 */
export default function FuseBoard({ title, actions, over = false, beside = null, children }) {
  const { mainRef, keyProps } = useFreshKeys(title);
  const n = actions.length;
  return (
    <section aria-label={title} {...keyProps} role={over ? "alertdialog" : undefined} className={over ? "st-fuseboard-over" : "st-fuseboard-foot"}>
      <Cabinet className="st-fuseboard" data-many={n}>
        <div className="st-well st-fuseboard-words">
          <h2>{title}</h2>
          {children}
          <Unkept />
        </div>
        {beside}
        <div className="st-fuseboard-keys" style={{ "--n": n < 5 ? n : 3 }}>
          {actions.map(({ label, onClick, disabled }, i) => <Fuse key={label} label={label} main={i === 0} mainRef={i === 0 ? mainRef : undefined} onClick={onClick} disabled={disabled} />)}
        </div>
      </Cabinet>
    </section>
  );
}
