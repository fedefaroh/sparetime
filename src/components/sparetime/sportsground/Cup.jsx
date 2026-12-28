import { useMemo, useState } from "react";
import Clubhouse from "@/components/sparetime/sportsground/Clubhouse";
import Levels from "@/components/sparetime/sportsground/Levels";
import Match from "@/components/sparetime/sportsground/Match";
import Shootout from "@/components/sparetime/sportsground/Shootout";
import { NIGHTS, TEAMS, createWeek, finish, leaders, nightOf, putAway, settle, startWeek, waitingFor } from "@/lib/sports-ground-cup";
import { after, before, drawn, end, tied, up } from "@/lib/sports-ground-cup-words";
import { keptGame } from "@/lib/sports-ground-game";
import { eveningOf } from "@/lib/sports-ground-match";

const CUP = "cup"; // what an unfinished match in it is kept as
const CAPTAINS = { farms: "Peg", town: "Otto", airfield: "Bea", forest: "Edie", mast: "Dot" };
const HARBOUR = ["Ines", "Eli", "Joan", "Finlay", "Wen"];
const EMPTY = createWeek();
const NOBODY = [];
const newEvening = () => eveningOf(Math.random());

/** What there is to see and hear in the clubhouse now. `just` is whether tonight's has only just finished. */
function sceneOf({ week, turn, holder }, just, weather) {
  if (!week) return { title: "The Cup", lines: NOBODY, people: ["Eli", "Ines", "Finlay"], holder, weather, night: 0 };
  const n = week.evenings.length;
  if (just) {
    const { won, score, weather: tonight } = week.evenings[n - 1];
    return { title: `${won ? "Won" : "Lost"}, ${score.join(" – ")}${score[0] === score[1] ? ", on penalties" : ""}`, lines: after(week), holder, weather: tonight, night: n - 1, fresh: true };
  }
  const waiting = waitingFor(week);
  if (waiting === "evening") return { title: `Evening ${n + 1} of 5`, lines: before(week, turn, holder), holder, weather, night: n };
  if (waiting === "penalties") return { title: `Level, ${week.held.score.join(" – ")}`, lines: drawn(week), people: ["Finlay", "Joan"], holder, weather: week.held.weather, night: n };
  if (waiting === "decider") return { title: "Level at the top", lines: tied(week), people: ["Finlay", "Ines", "Joan"], holder, weather, night: 4 };
  const { winner } = week;
  return { title: winner === "harbour" ? "It’s ours" : `${up(TEAMS[winner].the)} have the mug`, lines: end(week), people: [...HARBOUR, ...Object.values(CAPTAINS)], carrying: winner === "harbour" ? "Joan" : CAPTAINS[winner], holder: null, weather, night: 4 };
}

/** A match you'd gone out to and not finished, if it's still tonight's. */
const underWay = (week) => {
  const game = keptGame(CUP);
  return game && week && waitingFor(week) === "evening" && nightOf(week).sport === game.sport ? game : null;
};

/** The Cup: a week in the clubhouse, and out from there to play each evening. `onChange(change)` changes what's saved, and `onResult(sport, level, score)` counts a match with the rest. */
export default function Cup({ cup, sports, onChange, onResult, onLeave }) {
  const { week, level } = cup;
  const night = week?.evenings.length ?? 0;
  // Where you are: "in" the clubhouse, "just" back in from tonight's, or out at a "match", its "penalties", or the "decider" for the mug.
  const [at, setAt] = useState(() => (underWay(week) ? { to: "match", night } : { to: "in" }));
  const [weather, setWeather] = useState(newEvening);
  const change = (make) => onChange((now) => (now.week ? { ...now, week: make(now.week) } : now));
  /** Back in: to what's just happened, if it has. `left` is a match still going on outside. */
  const comeIn = () => setAt({ to: night > at.night ? "just" : "in", left: Boolean(underWay(week)) });
  const scene = useMemo(() => sceneOf(cup, at.to === "just", weather), [cup, at.to, weather]);

  if (at.to === "match") {
    const { sport } = NIGHTS[at.night];
    return (
      <Match
        sport={sport}
        sports={sports}
        cup={{ keep: CUP, level, evening: weather, name: `Evening ${at.night + 1} of 5`, next: week?.held ? { label: "Take the penalties", onClick: () => setAt({ to: "penalties", night: at.night, sides: ["harbour", NIGHTS[at.night].foe] }) } : { label: "Back to the clubhouse", onClick: comeIn } }}
        onResult={(how, score, tonight) => {
          onResult(sport, how, score);
          change((now) => (now.evenings.length === at.night ? finish(now, score, tonight) : now));
        }}
        onLeave={comeIn}
      />
    );
  }
  if (at.to === "penalties") return <Shootout sides={at.sides} level={level} onLeave={comeIn} onWon={(winner) => change((now) => (now.held ? finish(now, now.held.score, now.held.weather, winner === "harbour") : now))} />;
  if (at.to === "decider") return <Shootout mug sides={at.sides} level={level} onLeave={() => setAt({ to: "in" })} onWon={(winner) => change((now) => settle(now, winner))} />;

  const waiting = week ? waitingFor(week) : null;
  const goOn = () => {
    setWeather(newEvening());
    setAt({ to: "in" });
  };
  const next = () => {
    if (!week) return { label: "Start the week", onClick: () => onChange(startWeek) };
    if (at.to === "just") return { label: waiting === "evening" ? "Next evening" : "Go on", onClick: goOn };
    const game = nightOf(week)?.name.toLowerCase();
    if (waiting === "evening") return { label: at.left ? `Carry on with the ${game}` : `Go out and play ${game}`, onClick: () => setAt({ to: "match", night }) };
    if (waiting === "penalties") return { label: "Take the penalties", onClick: () => setAt({ to: "penalties", night, sides: ["harbour", nightOf(week).foe] }) };
    if (waiting === "decider") return { label: "Go out and take them", onClick: () => setAt({ to: "decider", sides: leaders(week) }) };
    return { label: week.winner === "harbour" ? "Put it on the shelf" : "Wash the cups", onClick: () => { onChange((now) => (now.week?.winner ? putAway(now) : now)); goOn(); } };
  };
  const choosing = at.to === "in" && (!week || waiting === "evening") && !at.left;
  return (
    <Clubhouse key={`${cup.turn} ${night} ${at.to} ${waiting}`} scene={scene} week={week ?? EMPTY} past={cup.past} actions={[next()]} onLeave={onLeave}>
      {week ? null : <p className="max-w-[62ch] text-[17px]">Five evenings, six teams and one mug. Whoever wins the most evenings has it on their shelf until next time. An evening can wait as long as you like.</p>}
      {choosing ? <Levels who="The others" level={level} onLevel={(how) => onChange((now) => ({ ...now, level: how }))} /> : null}
    </Clubhouse>
  );
}
