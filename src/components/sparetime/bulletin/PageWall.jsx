import { useCallback, useContext, useMemo, useState } from "react";
import Drawn, { Hour } from "@/components/sparetime/bulletin/Drawn";
import Leaf from "@/components/sparetime/bulletin/Leaf";
import Picture, { sideOf } from "@/components/sparetime/bulletin/Picture";
import Piece from "@/components/sparetime/notes/Piece";
import { RoomScale } from "@/components/sparetime/room/RoomScale";
import { useSize } from "@/hooks/use-size";
import { FACTS } from "@/lib/bulletin";
import { PORTRAIT } from "@/lib/bulletin-portraits";
import { FRAME, SHELF, drawFrame, drawKeepsake, drawLights, drawPlate, drawShelf } from "@/lib/bulletin-wall";
import { pauseRadio, playRadio, selectStation, useRadio } from "@/lib/playback";
import { findStation } from "@/lib/radio-stations";

const RADIO = drawKeepsake("radio");
const EACH = 44; // drawn pixels a thing on the shelf wants to itself

/** Their picture, in the frame they chose for it, hung on the wall. */
function Hanging({ picture, frame, light }) {
  const scale = useContext(RoomScale) ?? 2;
  const piece = useMemo(() => drawFrame(frame, light === "lamp"), [frame, light]);
  const side = sideOf(picture), whole = side * Math.max(1, Math.floor(PORTRAIT / side));
  return (
    <div className="st-hanging" data-frame={frame} style={{ width: piece.width * scale, height: piece.height * scale }}>
      <span className="st-hanging-picture" style={{ left: FRAME.side * scale, top: FRAME.top * scale, width: PORTRAIT * scale, height: PORTRAIT * scale, padding: ((PORTRAIT - whole) / 2) * scale }}><Picture id={picture} alive fine /></span>
      <Piece piece={piece} />
    </div>
  );
}
function Plate({ kind, children, className }) {
  return <div data-plate={kind} className={`st-plate ${className}`}><Drawn draw={useCallback((w, h) => drawPlate(w, h, kind), [kind])} />{children}</div>;
}

/** The radio on their shelf. It waits to be played, and never starts by itself. */
function ShelfRadio({ station }) {
  const radio = useRadio();
  const on = radio.playing && radio.stationId === station.id;
  const press = () => {
    if (on) return pauseRadio();
    selectStation(station.id);
    playRadio();
  };
  return <button type="button" aria-label={`${on ? "Stop" : "Play"} ${station.name}`} onClick={press} data-on={on || undefined} className="st-hand st-keeps-radio"><Piece piece={RADIO} /><span><i>{station.name}</i><b>{on ? "Stop" : "Play"}</b></span></button>;
}

function Shelf({ keeps, station, counts, onList }) {
  const part = useContext(Hour), scale = useContext(RoomScale) ?? 2;
  const [box, setBox] = useState(null);
  const size = useSize(useMemo(() => ({ current: box }), [box]));
  const fits = Math.max(1, Math.floor(((size?.width ?? 700) / scale - (station ? 62 : 0)) / EACH));
  const upper = keeps.length > fits ? keeps.slice(0, Math.max(keeps.length - fits, Math.floor(keeps.length / 2))) : [], lower = keeps.slice(upper.length);
  const rows = `${upper.join()}|${lower.join()}`;
  const clear = station ? 62 : 0; // the radio stands at the end
  const [top, bottom] = useMemo(() => rows.split("|").map((row, i) => (w) => drawShelf(w, row ? row.split(",") : [], part, i ? clear : 0)), [rows, part, clear]);
  return (
    <div ref={setBox} className="st-keeps" role="group" aria-label="Shelf">
      {upper.length ? <div className="st-keeps-row" style={{ height: (SHELF.things + SHELF.lip + SHELF.under) * scale }}><Drawn draw={top} /></div> : null}
      <div className="st-keeps-row" style={{ height: (SHELF.things + SHELF.lip + SHELF.under) * scale }}>
        <Drawn draw={bottom} />
        {counts ? (
          <ul className="st-keeps-lip" style={{ top: SHELF.things * scale, height: SHELF.lip * scale }}>
            <li><b>{counts.pins}</b> {counts.pins === 1 ? "pin" : "pins"}</li>
            {["following", "followers"].map((list) => <li key={list}><button type="button" onClick={() => onList(list)} className="st-hand"><b>{counts[list]}</b> {list === "following" ? "following" : counts[list] === 1 ? "follower" : "followers"}</button></li>)}
          </ul>
        ) : null}
        {station ? <ShelfRadio station={station} /> : null}
      </div>
    </div>
  );
}

/** Someone's wall: their picture in its frame, their name on a plate, a few things about them, and the shelf. `only` shows one part of it. */
export default function PageWall({ profile, counts, onList, only, children }) {
  const part = useContext(Hour);
  const { name, handle, about, away, signature, picture, station, resident, frame, plate, light, hold, keeps, facts } = profile;
  const strung = useCallback((w) => drawLights(w, light, part), [light, part]);
  const big = name || `@${handle}`, shows = (one) => !only || only.includes(one);
  return (
    <section aria-label="Profile" className="st-ownwall">
      {light === "string" || light === "stars" ? <div className="st-ownwall-lights"><Drawn draw={strung} /></div> : null}
      {shows("top") || shows("words") ? (
        <div className="st-ownwall-top" data-facts={(shows("words") && facts.length > 0) || undefined}>
          {shows("top") ? <Hanging picture={picture} frame={frame} light={light} /> : null}
          <div className="st-ownwall-who">
            <Plate kind={plate} className="st-ownwall-name">
              <h3 style={{ "--long": Math.max(9, [...big].length) }}>{big}</h3>
              {name ? <p>@{handle}{resident ? " · Resident" : ""}</p> : null}
            </Plate>
            {away ? <Plate kind="slate" className="st-ownwall-away"><p><b>Away.</b> {away}</p></Plate> : null}
            {shows("words") && (about || signature) ? (
              <Leaf of={`${handle} about`} hold={hold} className="st-ownwall-about">
                {about ? <p>{about}</p> : null}
                {signature ? <p className="st-post-signature">{signature}</p> : null}
              </Leaf>
            ) : null}
            {children ? <div className="st-ownwall-does">{children}</div> : null}
          </div>
          {shows("words") && facts.length ? (
            <Leaf as="dl" of={`${handle} facts`} paper="lined" hold={hold} className="st-ownwall-facts">
              {facts.map(({ about: id, text }) => <div key={id}><dt>{FACTS.find((one) => one.id === id).name}</dt><dd>{text}</dd></div>)}
            </Leaf>
          ) : null}
        </div>
      ) : null}
      {shows("shelf") ? <Shelf keeps={keeps} station={findStation(station)} counts={counts} onList={onList} /> : null}
    </section>
  );
}
