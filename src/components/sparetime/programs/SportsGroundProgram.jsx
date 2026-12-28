import { useState } from "react";
import Places from "@/components/sparetime/lastkick/Places";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import Ground from "@/components/sparetime/sportsground/Ground";
import Match from "@/components/sparetime/sportsground/Match";
import { MATCH_SPORTS } from "@/components/sparetime/sportsground/sports";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { lastSport } from "@/lib/sports-ground-game";
import { SPORTS_GROUND_KEY, addMatch, parseSports, setLevel, sportsText } from "@/lib/sports-ground-saved";
import { readStoredString, writeStoredString } from "@/lib/storage";

// What's got its lights on tonight. A sport is added here, and to sports-ground-map.js, once it can be played.
const SPORTS = [
  { id: "soccer", name: "Soccer", line: "Harbour v Hill Farms, five a side." },
  { id: "basketball", name: "Basketball", line: "Harbour v Town, three a side." },
  { id: "football", name: "Football", line: "Harbour v the Airfield, five a side." },
  { id: "golf", name: "Golf", line: "Harbour v the Forest, two a side." },
  { id: "track", name: "Track", line: "Harbour v the Mast, three races." },
  { id: "penalties", name: "Penalties", line: "One ball, seven places." },
];
const readSports = () => parseSports(readStoredString(SPORTS_GROUND_KEY));

/** The Sports Ground: one floodlit ground at the edge of the valley, and the picture of it is the menu. */
export default function SportsGroundProgram() {
  const closeProgram = useCloseProgram();
  const [at, setAt] = useState(() => lastSport() ?? "ground");
  const [sports, setSports] = useState(readSports);
  const [unkept, setUnkept] = useState(false); // the browser wouldn't save the last thing
  // Another tab may have saved since this one opened.
  const save = (change) => {
    const next = change(readSports());
    setSports(next);
    setUnkept(!writeStoredString(SPORTS_GROUND_KEY, sportsText(next)));
  };
  const leave = () => setAt("ground");
  return (
    <ProgramWindow title="The Sports Ground" onClose={closeProgram}>
      {unkept ? <p role="status" className="mb-3 text-[15px]">This browser isn’t letting Sparetime save, so your results may not be here next time.</p> : null}
      {at === "ground" ? <Ground sports={SPORTS} onChoose={setAt} /> : null}
      {MATCH_SPORTS[at] ? <Match key={at} sport={at} sports={sports} onLevel={(level) => save((now) => setLevel(now, at, level))} onResult={(level, score) => save((now) => addMatch(now, at, level, score))} onLeave={leave} /> : null}
      {at === "penalties" ? (
        <div className="st-sport-penalties">
          <button type="button" onClick={leave} className="st-hand st-button mb-3">The ground</button>
          <Places />
        </div>
      ) : null}
    </ProgramWindow>
  );
}
