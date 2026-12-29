import { useRef, useState } from "react";
import Places from "@/components/sparetime/penalties/Places";
import Cup from "@/components/sparetime/sportsground/Cup";
import Ground from "@/components/sparetime/sportsground/Ground";
import Match from "@/components/sparetime/sportsground/Match";
import { MATCH_SPORTS } from "@/components/sparetime/sportsground/sports";
import Yard from "@/components/sparetime/sportsground/Yard";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { PENALTIES_KEY, nextPlace, parseRecords } from "@/lib/penalties-records";
import { cupLine } from "@/lib/sports-ground-cup";
import { lastSport } from "@/lib/sports-ground-game";
import { SPORTS_GROUND_KEY, addMatch, parseSports, setCup, setLevel, sportsText } from "@/lib/sports-ground-saved";
import { readStoredString, writeStoredString } from "@/lib/storage";

// What's got its lights on tonight. A sport is added here, and to sports-ground-hill.js, once it can be played.
const SPORTS = [
  { id: "soccer", name: "Soccer", line: "Harbour v Hill Farms, five a side." },
  { id: "basketball", name: "Basketball", line: "Harbour v Town, three a side." },
  { id: "football", name: "Football", line: "Harbour v the Airfield, five a side." },
  { id: "golf", name: "Golf", line: "Harbour v the Forest, two a side." },
  { id: "track", name: "Track", line: "Harbour v the Mast, three races." },
  { id: "baseball", name: "Baseball", line: "Harbour v Hill Farms, three innings." },
  { id: "penalties", name: "Penalties", line: "One ball, one wall, seven places." },
];
/** What the board on the rail says about each place: who's playing, where you'd got to in penalties, and how the week stands in The Cup. */
function linesNow(cup) {
  const next = nextPlace(parseRecords(readStoredString(PENALTIES_KEY)));
  const lines = Object.fromEntries(SPORTS.map(({ id, name, line }) => [id, [name, line]]));
  return { ...lines, cup: ["The Cup", cupLine(cup)], ...(next && { penalties: ["Penalties", `${next.name} is next.`] }) };
}
const readSports = () => parseSports(readStoredString(SPORTS_GROUND_KEY));

/** The Sports Ground: one floodlit ground at the edge of the valley, and the picture of it is the menu. */
export default function SportsGroundProgram() {
  const closeProgram = useCloseProgram();
  // Where you are, or the ground, and where you've just come back up from. A match you left is still where you left it.
  const [{ at, from }, setWhere] = useState(() => ({ at: lastSport() ?? "ground", from: null }));
  const [flash, setFlash] = useState(0); // somebody takes the teams' picture as you get there
  const [sports, setSports] = useState(readSports);
  const [unkept, setUnkept] = useState(false); // the browser wouldn't save the last thing
  const latest = useRef(null); // what it wouldn't save, so an evening in The Cup still leads to the next
  // Another tab may have saved since this one opened.
  const save = (change) => {
    const next = change(latest.current ?? readSports());
    const kept = writeStoredString(SPORTS_GROUND_KEY, sportsText(next));
    latest.current = kept ? null : next;
    setSports(next);
    setUnkept(!kept);
  };
  const leave = () => setWhere({ at: "ground", from: at });
  const arrive = (place) => {
    setWhere({ at: place, from: null });
    if (MATCH_SPORTS[place]) setFlash((count) => count + 1);
  };
  return (
    <Yard unkept={unkept} flash={flash}>
      {at === "ground" ? <Ground key={from} lines={linesNow(sports.cup)} from={from} onArrive={arrive} onLeave={closeProgram} /> : null}
      {at === "cup" ? <Cup cup={sports.cup} sports={sports} onChange={(change) => save((now) => setCup(now, change))} onResult={(sport, level, score) => save((now) => addMatch(now, sport, level, score))} onLeave={leave} /> : null}
      {MATCH_SPORTS[at] ? <Match key={at} sport={at} sports={sports} onLevel={(level) => save((now) => setLevel(now, at, level))} onResult={(level, score) => save((now) => addMatch(now, at, level, score))} onLeave={leave} /> : null}
      {at === "penalties" ? <Places onLeave={leave} /> : null}
    </Yard>
  );
}
