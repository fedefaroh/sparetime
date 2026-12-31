import Cabinet from "@/components/sparetime/blackout/Cabinet";
import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import { drawWood } from "@/lib/plot-wood";

/** Boards with whatever's in it cut into them: keys (`st-fuse`) and pockets (`st-well`) are drawn wherever they turn out to be. */
export default function Wood({ className = "", ...rest }) {
  return <Cabinet edge={false} paint={drawWood} className={`st-plot-wood ${className}`} {...rest} />;
}
/** A key of the same wood. `on` is one that stays down. */
export function WoodKey({ mainRef, on, className = "", children, ...rest }) {
  return <button ref={mainRef} type="button" data-on={on ? "true" : undefined} className={`st-hand st-fuse ${className}`} {...rest}><span>{children}</span></button>;
}
/** One of the places on the rail, over the whole of the picture: its name, a line about it, and the way back. */
export function Board({ name, says, back = "Back to it", onBack, className = "", children }) {
  const { mainRef, keyProps } = useFreshKeys(name);
  return (
    <section role="group" aria-label={name} {...keyProps} className={`st-plot-board ${className}`}>
      <Wood>
        <header>
          <h2>{name}</h2>
          <p role="status">{says}</p>
          <WoodKey mainRef={mainRef} onClick={onBack}>{back}</WoodKey>
        </header>
        {children}
      </Wood>
    </section>
  );
}
/** Something to be told or asked, drawn up from the bottom of the picture. `actions` are { label, onClick }, the likeliest first. */
export function Bench({ title, actions, children }) {
  const { mainRef, keyProps } = useFreshKeys(title);
  return (
    <section role="group" aria-label={title} {...keyProps} className="st-plot-bench">
      <Wood>
        <h2>{title}</h2>
        {children}
        <div className="st-plot-keys-row">
          {actions.map(({ label, onClick }, i) => <WoodKey key={label} mainRef={i === 0 ? mainRef : undefined} onClick={onClick}>{label}</WoodKey>)}
        </div>
      </Wood>
    </section>
  );
}
