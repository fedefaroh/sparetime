import { useCallback, useState, useSyncExternalStore } from "react";
import Deck from "@/components/sparetime/music-box/Deck";
import Stage from "@/components/sparetime/music-box/Stage";
import Tray from "@/components/sparetime/music-box/Tray";
import Works from "@/components/sparetime/music-box/Works";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { MOST_STRIPS, MUSIC_BOX_KEY, addStrip, findStrip, isLidStrip, keepStrip, parseBox, throwAway, titleOf } from "@/lib/music-box-saved";
import { paperSound, pluckSound } from "@/lib/music-box-sounds";
import { LID } from "@/lib/music-box-tunes";
import { drawMusicRoom, planMusic } from "@/lib/music-room";
import { Turning, sceneOf } from "@/lib/music-stage";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {};

/**
 * Music Box: a little theatre that a strip of paper plays, and the paper to punch. The strip's rules are in music-box.js, the
 * tunes in music-box-tunes.js, where everything stands in music-room.js, the scenes in music-stage.js and the works in
 * music-works.js. useComb.js keeps sound and paper together. The server can't know what is saved, so it's drawn on the device.
 */
export default function MusicBoxProgram() {
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return onDevice ? <MusicBox /> : <div className="st-room-stage" />;
}

function MusicBox() {
  const closeProgram = useCloseProgram();
  const { reduceMotion } = useSparetime();
  const [box, setBox] = useState(() => parseBox(readStoredString(MUSIC_BOX_KEY)));
  const [inBox, setInBox] = useState({ id: LID[0].id, eager: false, turn: 0 });
  const [out, setOut] = useState(false); // the paper's laid out
  const [own, setOwn] = useState(false);
  const [page, setPage] = useState(0);
  const [saved, setSaved] = useState(true);
  const [turning] = useState(() => new Turning(sceneOf(LID[0])));
  const strip = findStrip(box, inBox.id) ?? LID[0], at = out ? "play" : "box";
  const keep = (next) => {
    setBox(next);
    setSaved(writeStoredString(MUSIC_BOX_KEY, JSON.stringify(next)));
  };
  /** Puts a strip in the box, and starts it if it's to be heard. */
  const load = (next, eager) => { paperSound(); turning.show(sceneOf(next)); setInBox({ id: next.id, eager, turn: inBox.turn + 1 }); };
  const lay = (yes) => { paperSound(); setOut(yes); if (inBox.eager) setInBox({ ...inBox, eager: false }); };
  const add = (options) => {
    const added = addStrip(box, options);
    if (!added) return;
    keep(added.box);
    setPage(0);
    setOwn(true);
    load({ id: added.id }, false);
    setOut(true);
  };
  const pluck = (tooth, after = 0) => { pluckSound(tooth, after); turning.ring(tooth, performance.now() / 1000, after); };
  const draw = useCallback((plan, part) => drawMusicRoom(plan, part, at), [at]);

  return (
    <Room programId="music-box" title="Music Box" heading={out ? titleOf(strip) : "Music Box"} planOf={planMusic} draw={draw} foot={false} onStep={() => (out ? () => lay(false) : null)} onClose={closeProgram}>
      {({ plan, place }) => (
        <div className="st-vera st-music-box" data-shape={plan.shape} data-short={plan.short ? "" : undefined}>
          {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
          {plan[at].scene ? <Stage key={at} plan={plan} place={place} scene={plan[at].scene} turning={turning} still={reduceMotion} onPluck={pluck} /> : null}
          {out ? (
            <Works
              key={strip.id}
              plan={plan}
              place={place}
              strip={strip}
              pace={box.pace}
              joined={box.joined}
              still={reduceMotion}
              full={box.strips.length >= MOST_STRIPS}
              turning={turning}
              onStrip={(next) => keep(keepStrip(box, next))}
              onPace={(pace) => keep({ ...box, pace })}
              onJoined={(joined) => keep({ ...box, joined })}
              onCopy={() => add({ from: strip })}
              onThrow={() => { keep(throwAway(box, strip.id)); load(LID[0], false); setOut(false); }}
            />
          ) : (
            <>
              <Deck key={inBox.turn} plan={plan} place={place} strip={strip} pace={box.pace} joined={box.joined} still={reduceMotion} eager={inBox.eager} turning={turning} onPace={(pace) => keep({ ...box, pace })} onPaper={() => lay(true)} />
              <Tray plan={plan} place={place} strips={box.strips} inBox={strip.id} own={own} page={page} onOwn={setOwn} onPage={setPage} onLoad={(next) => { if (next.holes.length || isLidStrip(next)) load(next, true); else { load(next, false); setOut(true); } }} onNew={(beats) => add({ beats })} />
            </>
          )}
          {saved ? null : <p role="alert" className="st-vera-unsaved">This device isn’t saving, so this lasts only until you leave.</p>}
        </div>
      )}
    </Room>
  );
}
