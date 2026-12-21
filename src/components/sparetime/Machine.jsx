import PocketInfo from "@/components/sparetime/PocketInfo";
import { colorFor } from "@/lib/machine";

/**
 * The Sparetime computing environment: the Workspace (one main landmark), the
 * System Bar and the Program Library, arranged by `layout` (home, pocket, page
 * or stage; see index.css). Layout only: opening, closing and access live in
 * Desktop and the program route. While an on-screen keyboard is open the
 * environment fits the visible area and shows the Workspace alone.
 */
export default function Machine({ shellRef, layout, programId, keyboard, glitch, reduceMotion, workspace, bar, library }) {
  return (
    <div
      ref={shellRef}
      tabIndex={-1}
      data-layout={layout}
      data-keyboard={keyboard ? "true" : undefined}
      data-reduce-motion={String(reduceMotion)}
      className={`st-machine outline-none ${glitch ? "st-glitch" : ""}`}
      style={keyboard ? { top: keyboard.top, height: keyboard.height, bottom: "auto" } : undefined}
    >
      <main className="st-machine-work st-glitch-main" style={{ "--st-program-color": colorFor(programId) }}>
        {workspace}
      </main>
      {layout === "pocket" ? <PocketInfo programId={programId} /> : null}
      {bar}
      {library}
    </div>
  );
}