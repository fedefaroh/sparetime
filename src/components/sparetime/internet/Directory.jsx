import { useState } from "react";
import { PageLink } from "@/components/sparetime/internet/Link";
import SitePicture from "@/components/sparetime/internet/SitePicture";
import { foundOn, spotsOn } from "@/lib/internet-draw";
import { HOME, PAGES, SITES, SUBJECTS } from "@/lib/internet-pages";

const ON_MAP = { alder: "Alder Street", tern: "Tern Street", wren: "O. Finch" };
const FOUND = { night: "Night desk", "third-channel": "Third Channel", "back-room": "Back room" };

/** Where Internet begins: a map with every site standing where it is, and under it what each one has. Places the directory leaves out are put on the map by whoever finds them. */
export default function Directory({ now, web, headingRef, size, onSomewhere }) {
  const map = { ...size, h: Math.max(104, Math.round(size.h * 1.5)) }, spots = spotsOn(map.w, map.h), secret = foundOn(map.w, map.h);
  const [hot, setHot] = useState(null);
  const found = Object.keys(FOUND).filter((id) => web.been.includes(id)).join();
  const [ids, setIds] = useState([]);
  if (ids.join() !== found) setIds(found ? found.split(",") : []);
  const point = (id) => ({ onPointerEnter: () => setHot(id), onPointerLeave: () => setHot(null), onFocus: () => setHot(id), onBlur: () => setHot(null), onClick: () => web.go(id) });
  return (
    <div className="st-site" data-look="directory">
      <SitePicture id="directory" now={now} size={map} hot={hot} found={ids}>
        {Object.entries(ON_MAP).map(([id, name]) => (
          <button key={id} type="button" aria-label={SITES[id].name} {...point(id)} className="st-hand st-map-place" style={{ left: spots[id].x * map.scale, top: (spots[id].y - 26) * map.scale, height: 58 * map.scale }}><span>{name}</span></button>
        ))}
        {ids.map((id) => (
          <button key={id} type="button" aria-label={`${PAGES[id].title}, which you found`} {...point(id)} className="st-hand st-map-place" data-found style={{ left: secret[id].x * map.scale, top: (secret[id].y - 21) * map.scale, height: 32 * map.scale }}><span>{FOUND[id]}</span></button>
        ))}
      </SitePicture>
      <div className="st-site-body">
        <div>
          <h3 ref={headingRef} tabIndex={-1} className="st-site-title">{HOME.title}</h3>
          <p>Every place on the Internet, as far as anyone here knows.</p>
        </div>
        <div className="st-site-subjects">
          {SUBJECTS.map(({ name, site, pages }) => (
            <section key={site} aria-label={name}>
              <h4 className="st-site-heading">{name}</h4>
              <p><PageLink id={site} web={web} className="st-site-first">{SITES[site].name}</PageLink></p>
              <ul>{pages.map((id) => <li key={id}><PageLink id={id} web={web} className="st-site-tap">{PAGES[id].title}</PageLink></li>)}</ul>
            </section>
          ))}
          <section aria-label="Nowhere in particular">
            <h4 className="st-site-heading">Nowhere in particular</h4>
            <p>If you don’t know what you’re looking for, that’s fine.</p>
            <button type="button" onClick={onSomewhere} className="st-hand st-site-key">Take me somewhere</button>
            <p><PageLink id="about" web={web} className="st-site-tap" /></p>
          </section>
        </div>
      </div>
    </div>
  );
}
