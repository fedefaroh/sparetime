import ProgramIcon from "@/components/sparetime/ProgramIcon";
import { useHomeShelf } from "@/hooks/useHomeShelf";
import { shelfOf } from "@/lib/program-groups";

// Somebody lives here. They take whatever room the last program leaves, as many as fit, and are only to look at.
const THINGS = ["nothing", "books", "cat", "jar", "pile", "picture", "lantern", "more-books"];

/**
 * Home's programs, standing on the shelves of the cabinet under the window: all of them, or one group at a
 * time, in the person's order. The App Store and Settings are always at hand below.
 * Opening a program gives way to the Program Library beside it.
 */
export default function HomeShelf({ programs, onOpen, onHint }) {
  const [chosen, choose] = useHomeShelf();
  const { shelves, shown, standing, system } = shelfOf(programs, chosen);
  const icon = (program) => <ProgramIcon key={program.id} program={program} onOpen={onOpen} onHint={onHint} />;

  return (
    <nav aria-label="Programs" className="st-machine-library st-shelf">
      {standing.length ? (
        <ul className="st-shelf-row">
          {standing.map((program) => <li key={program.id}>{icon(program)}</li>)}
          <li aria-hidden="true" className="st-shelf-things">{THINGS.map((thing) => <i key={thing} data-thing={thing} />)}</li>
        </ul>
      ) : (
        <p className="st-shelf-row st-shelf-empty">The shelf is clear. There are programs in the App Store.</p>
      )}
      <div className="st-shelf-foot">
        <div role="group" aria-label="Shelves" className="st-shelf-tabs">
          {shelves.length > 1 ? [{ id: "all", label: "All" }, ...shelves].map(({ id, label }) => (
            <button key={id} type="button" id={`group-${id}`} aria-pressed={id === shown} onClick={() => choose(id)} className="st-hand st-button st-button-display">
              {label}
            </button>
          )) : null}
        </div>
        <div className="st-shelf-system">{system.map(icon)}</div>
      </div>
    </nav>
  );
}
