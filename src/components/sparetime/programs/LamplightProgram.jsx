import { useCallback, useState, useSyncExternalStore } from "react";
import House from "@/components/sparetime/lamplight/House";
import Lane from "@/components/sparetime/lamplight/Lane";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { drawOutside } from "@/lib/lamp-house";
import { drawLaneRoom, drawOpenRoom, planLane, planOpen } from "@/lib/lamp-room";
import { HOUSES, PLACES, findHouse } from "@/lib/lamplight-houses";
import { LAMPLIGHT_KEY, isBegun, isLit, nextDark, parseValley } from "@/lib/lamplight-saved";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {};

/**
 * Lamplight: the valley with its power out, and thirty houses to light by thinking. You choose one in the lane, and it opens
 * like a doll's house beside the lamplighter's cart. The rules and the hints are in lamplight.js, the houses in
 * lamplight-houses.js, and the place in lamp-room.js. The server can't know what is saved, so it's drawn on the device.
 */
export default function LamplightProgram() {
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return onDevice ? <Lamplight /> : <div className="st-room-stage" />;
}

/** Where the lamplighter starts: the house begun last, or else the next one in the dark. */
const startOf = (valley) => { const last = findHouse(valley.at); return (last && isBegun(valley, last) ? last : nextDark(valley, valley.at)) ?? last ?? HOUSES[0]; };

function Lamplight() {
  const closeProgram = useCloseProgram();
  const { reduceMotion } = useSparetime();
  const [valley, setValley] = useState(() => parseValley(readStoredString(LAMPLIGHT_KEY)));
  const [saved, setSaved] = useState(true);
  const [open, setOpen] = useState(null);
  const [came, setCame] = useState(null); // the house just come out of
  const [start] = useState(() => startOf(valley));
  const [where, setWhere] = useState(start.place);
  const keep = (next) => { setValley(next); setSaved(writeStoredString(LAMPLIGHT_KEY, JSON.stringify(next))); };
  const house = findHouse(open), here = PLACES.find(({ id }) => id === (house?.place ?? where)), { id: placeId, size } = here;
  const go = (id) => { setCame(null); setOpen(id); setWhere(findHouse(id).place); };
  const leave = () => { setCame(open); setOpen(null); };
  const lights = PLACES.map(({ houses }) => houses.filter(({ id }) => isLit(valley, id)).length).join();

  const planOf = useCallback((w, h) => (open ? planOpen(w, h, { n: size }) : planLane(w, h, { ids: PLACES.find(({ id }) => id === placeId).houses.map(({ id }) => id), hotel: placeId === "hotel" })), [open, size, placeId]);
  const draw = useCallback((plan) => {
    if (!open) return drawLaneRoom(plan);
    const night = drawOutside(plan, open, lights.split(",").flatMap((count) => [count > 0, count > 3]));
    return { ...drawOpenRoom(plan, night.out), night };
  }, [open, lights]);

  return (
    <Room programId="lamplight" title="Lamplight" heading={house ? house.name : "Lamplight"} hour="lamp" planOf={planOf} draw={draw} foot={false} onStep={() => (open ? leave : null)} onClose={closeProgram}>
      {({ plan, place, room }) => (
        <div className="st-vera st-lamp" data-shape={plan.shape}>
          {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
          {house && !plan.lane ? <House key={house.id} plan={plan} place={place} room={room} house={house} valley={valley} still={reduceMotion} onKeep={keep} onOpen={go} onBack={leave} /> : null}
          {!house && plan.lane ? <Lane key={here.id} plan={plan} place={place} here={here} valley={valley} still={reduceMotion} first={came ?? null} start={start.id} onPlace={(id) => { setCame(null); setWhere(id); }} onOpen={go} /> : null}
          {saved ? null : <p role="alert" className="st-vera-unsaved">This device isn’t saving, so this lasts only until you leave.</p>}
        </div>
      )}
    </Room>
  );
}
