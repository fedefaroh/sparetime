import { useRef, useState, useSyncExternalStore } from "react";
import Player from "@/components/sparetime/music-box/Player";
import Strips from "@/components/sparetime/music-box/Strips";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { MUSIC_BOX_KEY, addStrip, findStrip, keepStrip, parseBox, throwAway } from "@/lib/music-box-saved";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {};

/**
 * Music Box: paper strips to punch, and a crank to play them with. The strip's rules are in
 * music-box.js, the tunes in music-box-tunes.js, and useComb.js keeps sound and paper together.
 * The server can't know what is saved, so the window fills in on the device.
 */
export default function MusicBoxProgram() {
  const closeProgram = useCloseProgram();
  const bodyRef = useRef(null);
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return (
    <ProgramWindow title="Music Box" bodyRef={bodyRef} onClose={closeProgram} desktopWidth="60rem">
      {onDevice ? <MusicBox bodyRef={bodyRef} /> : <div />}
    </ProgramWindow>
  );
}

function MusicBox({ bodyRef }) {
  const [box, setBox] = useState(() => parseBox(readStoredString(MUSIC_BOX_KEY)));
  const [open, setOpen] = useState(null);
  const [saved, setSaved] = useState(true);
  const keep = (next) => {
    setBox(next);
    setSaved(writeStoredString(MUSIC_BOX_KEY, JSON.stringify(next)));
  };
  const go = (id) => {
    setOpen(id);
    bodyRef.current?.scrollTo({ top: 0 });
  };
  const add = (options) => {
    const added = addStrip(box, options);
    if (!added) return go(null);
    keep(added.box);
    return go(added.id);
  };
  const strip = findStrip(box, open);
  return (
    <div className="st-music-box mx-auto w-full max-w-[52rem] space-y-4">
      {saved ? null : <p role="status" className="text-[15px]">This device isn’t saving, so this lasts only until you leave.</p>}
      {strip ? (
        <Player
          key={strip.id}
          strip={strip}
          pace={box.pace}
          joined={box.joined}
          onStrip={(next) => keep(keepStrip(box, next))}
          onPace={(pace) => keep({ ...box, pace })}
          onJoined={(joined) => keep({ ...box, joined })}
          onCopy={() => add({ from: strip })}
          onThrow={() => {
            keep(throwAway(box, strip.id));
            go(null);
          }}
          onBack={() => go(null)}
        />
      ) : <Strips strips={box.strips} onOpen={go} onNew={(beats) => add({ beats })} />}
    </div>
  );
}
