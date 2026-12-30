import Cabinet from "@/components/sparetime/blackout/Cabinet";
import { Fuse, Unkept } from "@/components/sparetime/blackout/FuseBoard";
import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import { drawGirder } from "@/lib/roundhouse-shed";

/** The iron along the foot of the shed. Everything there is to press is a plate cast into it. */
export default function Girder({ className = "", ...rest }) {
  return <Cabinet paint={drawGirder} className={`st-girder ${className}`} {...rest} />;
}
export const Plate = Fuse;

/** What it says once a fight's stopped or over, and what you can do about it. `actions` are { label, onClick }, the likeliest first. */
export function Stopped({ title, text, actions }) {
  const { mainRef, keyProps } = useFreshKeys(title);
  return (
    <section role="alertdialog" aria-label={title} {...keyProps} className="st-ring-stopped">
      <Girder className="st-ring-board">
        <div className="st-well st-ring-words"><h2>{title}</h2>{text ? <p>{text}</p> : null}<Unkept /></div>
        <div className="st-plates">
          {actions.map(({ label, onClick }, i) => <Plate key={label} label={label} main={i === 0} mainRef={i === 0 ? mainRef : undefined} onClick={onClick} />)}
        </div>
      </Girder>
    </section>
  );
}
