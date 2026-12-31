import { useCallback, useState, useSyncExternalStore } from "react";
import Desk from "@/components/sparetime/night-post/Desk";
import Office from "@/components/sparetime/night-post/Office";
import Round from "@/components/sparetime/night-post/Round";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { findNight, holesOf } from "@/lib/night-post";
import { NIGHT_POST_KEY, isSorted, nightOf, parsePost } from "@/lib/night-post-saved";
import { drawDesk, drawOffice, drawRoundRoom, planDesk, planOffice, planRound } from "@/lib/post-room";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {};

/**
 * Night Post: ten nights sorting smudged letters for the valley's thirty houses. You take a night's sack from the shelves, sort
 * it at the desk under the lamp, and by morning go round with it. The letters are in night-post-letters.js, the people in
 * night-post-people.js, the rules in night-post.js and the place in post-room.js. The server can't know what is saved, so
 * it's drawn on the device.
 */
export default function NightPostProgram() {
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return onDevice ? <NightPost /> : <div className="st-room-stage" />;
}

function NightPost() {
  const closeProgram = useCloseProgram();
  const { reduceMotion } = useSparetime();
  const [post, setPost] = useState(() => parsePost(readStoredString(NIGHT_POST_KEY)));
  const [open, setOpen] = useState(null);
  const [came, setCame] = useState(null); // the night just left
  const [saved, setSaved] = useState(true);
  const keep = (next) => { setPost(next); setSaved(writeStoredString(NIGHT_POST_KEY, JSON.stringify(next))); };
  const night = findNight(open), screen = !night ? "office" : isSorted(night, nightOf(post, night.id)) ? "round" : "desk", count = night?.letters.length ?? 0, holes = (night?.places.length ?? 0) * 6, snow = open === "9";
  const leave = () => { setCame(open); setOpen(null); };

  const planOf = useCallback((w, h) => (screen === "office" ? planOffice(w, h) : screen === "desk" ? planDesk(w, h, { count, holes }) : planRound(w, h, { count })), [screen, count, holes]);
  const draw = useCallback((plan) => (plan.screen === "office" ? drawOffice(plan) : plan.screen === "desk" ? drawDesk(plan, { snow, ids: holesOf(findNight(open)).map(({ id }) => id) }) : drawRoundRoom(plan)), [snow, open]);
  const shared = { night, post, onKeep: keep };

  return (
    <Room programId="night-post" title="Night Post" heading={night ? `Night ${night.id}: ${night.title}` : "Night Post"} hour="lamp" planOf={planOf} draw={draw} foot={false} onStep={() => (open ? leave : null)} onClose={closeProgram}>
      {({ plan, place }) => (
        <div className="st-vera st-office" data-shape={plan.shape} data-short={plan.shape !== "narrow" || plan.h >= 335 ? undefined : plan.h < 300 ? "most" : ""}>
          {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
          {plan.screen !== screen ? null
            : screen === "office" ? <Office plan={plan} place={place} post={post} still={reduceMotion} came={came} onOpen={setOpen} />
            : screen === "desk" ? <Desk key={night.id} {...shared} plan={plan} place={place} />
            : <Round key={night.id} {...shared} plan={plan} place={place} still={reduceMotion} onOpen={setOpen} onBack={leave} />}
          {saved ? null : <p role="alert" className="st-vera-unsaved">This device isn’t saving, so this lasts only until you leave.</p>}
        </div>
      )}
    </Room>
  );
}
