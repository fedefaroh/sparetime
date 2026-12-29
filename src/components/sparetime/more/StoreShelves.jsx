import { useLayoutEffect, useMemo, useRef } from "react";
import Cut from "@/components/sparetime/home/Cut";
import WholePicture from "@/components/sparetime/home/WholePicture";
import { shelves } from "@/lib/joinery";
import { sheetOf } from "@/lib/sheet";
import { SHELF_LIP } from "@/lib/store-room";
import { HOUR } from "@/lib/wood";

/**
 * Every app, standing on the shop's shelves: its own whole picture, and its name cut into the edge below, with a tick once
 * it's on this device. Pressing one puts it on the counter; pressing it twice opens its page.
 */
export default function StoreShelves({ programs, chosen, isInstalled, plan, place, part, empty, scroll, label, onPick, onAbout }) {
  const ref = useRef(null);
  const { shelf, columns, row, box, scale } = plan;
  const boards = useMemo(() => sheetOf(shelves(shelf.w, columns, row, SHELF_LIP, HOUR[part])), [shelf.w, columns, row, part]);

  useLayoutEffect(() => {
    if (scroll.current === null) document.getElementById(`entry-${chosen}`)?.scrollIntoView({ block: "start" });
    else ref.current.scrollTop = scroll.current;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={ref}
      onScroll={(event) => { scroll.current = event.currentTarget.scrollTop; }}
      className="st-boards"
      style={{
        ...place(shelf), backgroundImage: boards, backgroundSize: `${shelf.w * scale}px ${row * 3 * scale}px`,
        "--row": `${row * scale}px`, "--col": `${100 / columns}%`, "--lip": `${SHELF_LIP * scale}px`, "--pic-w": `${box.w * scale}px`, "--pic-h": `${box.h * scale}px`,
      }}
    >
      {programs.length ? (
        <ul aria-label={label}>
          {programs.map((program) => (
            <li key={program.id}>
              <button
                type="button"
                id={`entry-${program.id}`}
                aria-label={`${program.name}. ${program.blurb}${isInstalled(program.id) ? " On this device." : ""}`}
                aria-pressed={program.id === chosen}
                onClick={() => onPick(program.id)}
                onDoubleClick={() => onAbout(program.id)}
                className="st-hand st-shop-app"
              >
                <span className="st-shop-picture"><WholePicture program={program} width={box.w} /></span>
                <span className="st-place-name">
                  {isInstalled(program.id) ? <i aria-hidden="true" className="st-tick" /> : null}
                  <Cut room={(shelf.w * scale) / columns - (isInstalled(program.id) ? 8 + 15 * (scale / 2) : 8)}>{program.name.replace(/^(Sparetime|The) /, "")}</Cut>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : empty}
    </div>
  );
}
