import Cut from "@/components/sparetime/home/Cut";
import WholePicture from "@/components/sparetime/home/WholePicture";
import { greeting } from "@/lib/person";

const shorter = (name) => name.replace(/^(Sparetime|The) /, "");

/**
 * The cabinet's door: where you were, its picture behind an opening in the wood, and a key to go on. With nothing to
 * go back to it offers somewhere to begin. The greeting is above the picture where there's room for it.
 */
export default function HomeDoor({ plan, place, face, part, name, where, start, onOpen, onHint }) {
  const { program, line } = where ?? { program: start, line: start.category === "system" ? "Find a program." : "A place to start." };
  const act = where ? "Continue" : "Open";
  const hello = greeting(part, name);
  const { greet, scale } = plan;

  return (
    <section aria-label={where ? "Where you were" : "Somewhere to start"} className="st-room-layer">
      <p className={greet ? "st-door-line" : "sr-only"} style={greet ? place(greet) : undefined}>
        {greet ? <Cut room={greet.w * scale} short={greeting(part, "")}>{hello}</Cut> : hello}
      </p>
      <div className="st-door-look" style={place(plan.look)}><WholePicture program={program} width={plan.look.w} /></div>
      <h2 className="st-door-name" style={place(plan.name)}><Cut room={plan.name.w * scale - 2} short={shorter(program.name)}>{program.name}</Cut></h2>
      <p className="st-door-line" style={place(plan.where)}><Cut>{line}</Cut></p>
      <button
        type="button"
        aria-label={`${act} ${program.name}`}
        onClick={() => onOpen(program)}
        onPointerEnter={() => onHint(program)}
        onPointerLeave={() => onHint(null)}
        onFocus={() => onHint(program)}
        onBlur={() => onHint(null)}
        className="st-hand st-door-key"
        style={place(plan.key)}
      >
        <i aria-hidden="true" style={{ backgroundImage: face }} />
        <Cut>{act}</Cut>
      </button>
    </section>
  );
}
