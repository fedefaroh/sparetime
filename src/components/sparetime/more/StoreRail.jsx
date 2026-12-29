import { useEffect, useRef, useState } from "react";
import Cut from "@/components/sparetime/home/Cut";
import { CATEGORIES } from "@/lib/machine";

/** The rail over the shelves: the kinds of app, the person's own, and search. With no room for it in the beam, search takes the rail's place while it's in use. */
export default function StoreRail({ plan, place, query, sections, category, yours, onQuery, onCategory, onYours }) {
  const [asked, setAsked] = useState(Boolean(query));
  const finding = asked && !plan.search;
  const moved = useRef(false);
  const seek = (on) => {
    moved.current = true;
    if (!on) onQuery("");
    setAsked(on);
  };
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    document.getElementById(finding ? "store-find" : "store-seek")?.focus({ preventScroll: true });
  }, [finding]);

  const tab = (key, label, on, press) => (
    <button key={key} type="button" aria-pressed={on} onClick={(event) => { press(); event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" }); }} className="st-hand"><Cut>{label}</Cut></button>
  );
  const field = (
    <input
      id="store-find"
      type="search"
      value={query}
      maxLength={60}
      aria-label="Search apps"
      placeholder="Search"
      autoComplete="off"
      onChange={(event) => onQuery(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || (!query && !finding)) return;
        event.preventDefault();
        if (finding) seek(false);
        else onQuery("");
      }}
      className="st-find cursor-text"
    />
  );
  return (
    <>
      {plan.search ? <div style={place(plan.search)}>{field}</div> : null}
      <div className="st-rail" style={place(plan.tabs)}>
        {finding ? field : (
          <div role="group" aria-label="Show" className="st-rail-tabs">
            {tab("all", "All", !yours && !category && !query, () => onCategory(null))}
            {sections.map((id) => tab(id, CATEGORIES[id].label, !yours && !query && category === id, () => onCategory(id)))}
            {tab("yours", "Yours", yours && !query, onYours)}
          </div>
        )}
        {plan.search ? null : finding ? (
          <button type="button" onClick={() => seek(false)} className="st-hand"><Cut>Done</Cut></button>
        ) : (
          <button type="button" id="store-seek" aria-label="Search apps" onClick={() => seek(true)} className="st-hand">
            <span className="st-cut"><svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M3 1h4v1h1v1h1v4h-1v1h1v1h1v1h1v1h-2v-1h-1v-1h-1v-1H3V8H2V7H1V3h1V2h1zM3 3v4h4V3z" /></svg></span>
          </button>
        )}
      </div>
    </>
  );
}
