import { useRef, useState, useSyncExternalStore } from "react";
import House from "@/components/sparetime/lamplight/House";
import Valley from "@/components/sparetime/lamplight/Valley";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { PLACES, findHouse } from "@/lib/lamplight-houses";
import { LAMPLIGHT_KEY, parseValley } from "@/lib/lamplight-saved";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {};

/**
 * Lamplight: the valley with its power out, and thirty houses to light by thinking. The rules and
 * the hints are in lamplight.js, and the houses in lamplight-houses.js. The server can't know
 * what is saved, so the window fills in on the device.
 */
export default function LamplightProgram() {
  const closeProgram = useCloseProgram();
  const bodyRef = useRef(null);
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return (
    <ProgramWindow title="Lamplight" bodyRef={bodyRef} onClose={closeProgram} desktopWidth="56rem">
      {onDevice ? <Lamplight bodyRef={bodyRef} /> : <div />}
    </ProgramWindow>
  );
}

function Lamplight({ bodyRef }) {
  const [valley, setValley] = useState(() => parseValley(readStoredString(LAMPLIGHT_KEY)));
  const [open, setOpen] = useState(null);
  const [saved, setSaved] = useState(true);
  const keep = (next) => {
    setValley(next);
    setSaved(writeStoredString(LAMPLIGHT_KEY, JSON.stringify(next)));
  };
  const go = (id) => {
    setOpen(id);
    bodyRef.current?.scrollTo({ top: 0 });
  };
  const house = findHouse(open);
  return (
    <div className="st-lamplight mx-auto w-full max-w-[48rem] space-y-4">
      {saved ? null : <p role="status" className="text-[15px]">This device isn’t saving, so this lasts only until you leave.</p>}
      {house ? <House key={house.id} house={house} place={PLACES.find(({ id }) => id === house.place)} valley={valley} onKeep={keep} onOpen={go} onBack={() => go(null)} /> : <Valley valley={valley} onOpen={go} />}
    </div>
  );
}
