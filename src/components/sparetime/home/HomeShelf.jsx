import { useLayoutEffect, useRef, useState } from "react";
import Cut from "@/components/sparetime/home/Cut";
import ProgramIcon from "@/components/sparetime/ProgramIcon";
import { useHomeShelf } from "@/hooks/useHomeShelf";
import { DIFFERENT, LIP, ROW } from "@/lib/home-room";
import { shelfOf } from "@/lib/program-groups";

// Somebody lives here. One thing to a place, in whatever room the last program leaves, and only to look at.
const THINGS = ["books", "cat", null, "pile", "jar", null, "more-books", "lantern", null, "picture", null, null];
const SYSTEM = { "more-programs": "More to bring home", settings: "Sound, light and you" };
let scrolled = 0; // how far down the shelves were left

/**
 * Home's programs, standing on the shelves of the cabinet: all of them, or one group at a time, in the person's order.
 * The App Store and Settings have a drawer each. Opening a program gives way to the Program Library beside it.
 */
export default function HomeShelf({ plan, place, boards, programs, reduceMotion, onOpen, onHint }) {
  const [chosen, choose] = useHomeShelf();
  const { shelves, shown, standing, system } = shelfOf(programs, chosen);
  const box = useRef(null);
  const [end, setEnd] = useState(false);
  const { scale, columns, shelf } = plan;
  const rows = Math.max(Math.ceil(standing.length / columns), Math.ceil(shelf.h / ROW));
  const spare = standing.length ? rows * columns - standing.length : 0;
  const further = !plan.small && rows * ROW > shelf.h + 4;

  const look = () => {
    const { scrollTop, clientHeight, scrollHeight } = box.current;
    scrolled = scrollTop;
    setEnd(scrollTop + clientHeight >= scrollHeight - 8);
  };
  useLayoutEffect(() => {
    box.current.scrollTop = scrolled;
    look();
  }, [rows, shown, shelf.h, scale]);
  const show = (id) => {
    scrolled = 0;
    choose(id);
  };

  return (
    <nav aria-label="Programs" className="st-room-layer">
      <div className="st-rail" style={place(plan.tabs)}>
        <div role="group" aria-label="Shelves" className="st-rail-tabs">
          {shelves.length > 1 ? [{ id: "all", label: "All" }, ...shelves].map(({ id, label }) => (
            <button key={id} type="button" id={`group-${id}`} aria-pressed={id === shown} onClick={() => show(id)} className="st-hand"><Cut>{label}</Cut></button>
          )) : null}
        </div>
        {further ? (
          <button
            type="button"
            aria-label={end ? "Back to the top shelf" : "More shelves below"}
            onClick={() => box.current.scrollTo({ top: end ? 0 : box.current.scrollTop + box.current.clientHeight, behavior: reduceMotion ? "auto" : "smooth" })}
            className="st-hand st-rail-more"
            data-end={end ? "true" : undefined}
          >
            <span className="st-cut">{end ? "Top" : "More"}<i aria-hidden="true" /></span>
          </button>
        ) : null}
      </div>
      <div
        ref={box}
        onScroll={look}
        className="st-boards"
        style={{ ...place(shelf), backgroundImage: boards, backgroundSize: `${shelf.w * scale}px ${ROW * DIFFERENT * scale}px`, "--row": `${ROW * scale}px`, "--col": `${100 / columns}%`, "--lip": `${LIP * scale}px` }}
      >
        {standing.length ? (
          <ul>
            {standing.map((program) => (
              <li key={program.id}>
                <ProgramIcon program={program} className="st-place" onOpen={onOpen} onHint={onHint}>
                  <span className="st-place-name"><Cut room={(shelf.w * scale) / columns - 8} short={program.name.replace(/^(Sparetime|The) /, "")}>{program.name.replace(/^Sparetime /, "")}</Cut></span>
                </ProgramIcon>
              </li>
            ))}
            {Array.from({ length: spare }, (_, i) => THINGS[i % THINGS.length]).map((thing, i) => <li key={i} aria-hidden="true" className="st-left">{thing ? <i data-thing={thing} /> : null}</li>)}
          </ul>
        ) : <p className="st-boards-clear"><Cut>The shelf is clear.</Cut></p>}
      </div>
      {["more-programs", "settings"].map((id, i) => {
        const program = system.find((one) => one.id === id);
        return program ? (
          <div key={id} style={place(plan.drawers[i])} className="st-room-drawer">
            <ProgramIcon program={program} className="st-drawer-front" onOpen={onOpen} onHint={onHint}>
              <span className="st-drawer-name"><Cut>{program.name}</Cut></span>
              <span aria-hidden="true" className="st-drawer-note"><Cut>{SYSTEM[id]}</Cut></span>
            </ProgramIcon>
          </div>
        ) : null;
      })}
    </nav>
  );
}
