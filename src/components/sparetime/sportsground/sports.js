import { courseMoment, courseSound, courtMoment, courtSound, diamondMoment, diamondSound, fieldMoment, fieldSound, pitchMoment, pitchSound, trackMoment, trackSound } from "@/lib/game-sounds";
import { SQUADS as DIAMOND_SQUADS, yours } from "@/lib/sports-ground-baseball";
import { SQUADS as COURT_SQUADS, jumping } from "@/lib/sports-ground-basketball";
import * as course from "@/lib/sports-ground-course";
import * as court from "@/lib/sports-ground-court";
import * as diamond from "@/lib/sports-ground-diamond";
import * as field from "@/lib/sports-ground-field";
import { PLAYS, SQUADS as FIELD_SQUADS, call, callsFor, choosing, jumping as reaching } from "@/lib/sports-ground-football";
import { SQUADS as GOLF_SQUADS, putting } from "@/lib/sports-ground-golf";
import * as pitch from "@/lib/sports-ground-match";
import * as oval from "@/lib/sports-ground-oval";
import { KITS } from "@/lib/sports-ground-people";
import { SQUADS as PITCH_SQUADS } from "@/lib/sports-ground-soccer";
import { SQUADS as TRACK_SQUADS, doing as running } from "@/lib/sports-ground-track";

const both = ([ours, theirs]) => `${ours} – ${theirs}`;
const RUN = ["Arrows", "Run"];
const playName = (id) => PLAYS[id]?.name ?? "Kick";
const toGo = ({ ball, pin }) => Math.hypot(ball.x - pin.x, ball.z - pin.z);
const RELAY = "relay";
const handovers = ({ hand }) => {
  const how = hand.reduce((sum, one) => sum + one, 0) / Math.max(1, hand.length);
  return how > 0.78 ? "Lovely handovers." : how > 0.55 ? "Good handovers." : "The handovers could be later along the chalk.";
};
const some = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const SPRINT = "until the ring round your feet is empty";

/**
 * What the window shows for each sport that's a match. The keys, the panels, the scoreboard, practice and saving are the
 * same for all of them, except that football chooses a play first (`slate`). `turn(match)` says when it's for you to play. `doing(match)` is
 * what A, S, Space and the arrows do now, where that isn't passing, shooting, sprinting and running. `card(match)` is what's said over the picture between races, for keys and for thumbs. A row of `keys` with no key is a heading. `draw` is how it looks, with `prepare` for anything slow enough to do beforehand, `sound` what a step of it sounds like, and `tally(match)` what's said at the end.
 */
export const MATCH_SPORTS = {
  soccer: {
    name: "Soccer", foe: "Hill Farms", start: "Kick off", squads: PITCH_SQUADS,
    kit: (team, i) => (i === 0 ? KITS.keeper : team ? KITS.farms : KITS.harbour),
    draw: { HIGH: pitch.HIGH, createScene: pitch.createScene, look: pitch.look, match: pitch.drawMatch, board: pitch.drawBoard, photo: pitch.drawPhoto, again: pitch.drawReplayMark },
    label: "The soccer match. The arrow keys run, Space sprints, A passes or switches player, S shoots or steals, and P pauses.",
    keys: [RUN, ["Space", "Sprint, until your ring is empty"], ["A", "With the ball, pass. Without it, switch player"], ["S", "With the ball, hold and let go to shoot. Without it, steal"], ["P", "Pause"]],
    thumbs: [["Left thumb", "Run"], ["Sprint", `Run flat out, ${SPRINT}`], ["Pass", "Pass to whoever has the arrow"], ["Shoot", "Hold for power, then let go. Point up or down for a corner"], ["Switch", "When they have it, become another player"], ["Steal", "When you’re close to the ball, take it"]],
    without: () => "Steal",
    scored: (what, { score }) => `Goal to ${what === "goal" ? "Harbour" : "Hill Farms"}. ${both(score)}.`,
    sound: (heard) => pitchSound(pitchMoment(heard)),
    tally: ({ shots, steals }) => `Shots ${both(shots)}. Steals ${both(steals)}.`,
  },
  basketball: {
    name: "Basketball", foe: "Town", start: "Start", squads: COURT_SQUADS,
    kit: (team) => court.kitOf(team),
    draw: { HIGH: court.HIGH, createScene: court.createScene, look: court.look, match: court.drawCourt, board: court.drawBoard, photo: court.drawPhoto },
    label: "The basketball game. The arrow keys run, Space sprints, A passes or switches player, S jumps and shoots, or steals and blocks, and P pauses.",
    keys: [RUN, ["Space", "Sprint, until your ring is empty"], ["A", "With the ball, pass. Without it, switch player"], ["S", "Hold to jump, let go at the top to shoot. Without the ball, steal or block"], ["P", "Pause"]],
    thumbs: [["Left thumb", "Run"], ["Sprint", `Run flat out, ${SPRINT}`], ["Pass", "Pass to whoever has the arrow"], ["Shoot", "Hold to jump. Let go at the very top"], ["Switch", "Without the ball, become another player"], ["Steal", "Up close, take the ball. It says Jump when there’s a shot to block"]],
    without: (match) => (jumping(match) ? "Jump" : "Steal"),
    next: "basket",
    scored: (what, { score, points }) => `${points} to ${what === "basket" ? "Harbour" : "Town"}. ${both(score)}.`,
    sound: (heard) => courtSound(courtMoment(heard)),
    tally: (match) => `Shots in: ${match.in[0]} of ${match.shots[0]}, and Town ${match.in[1]} of ${match.shots[1]}. Rebounds ${both(match.boards)}. Blocks ${both(match.blocks)}.`,
  },
  football: {
    name: "Football", foe: "The Airfield", start: "Start", squads: FIELD_SQUADS,
    kit: (team) => field.kitOf(team),
    draw: { HIGH: field.HIGH, createScene: field.createScene, look: field.look, match: field.drawField, board: field.drawBoard, photo: field.drawPhoto },
    label: "The football game. Left and right choose a play and S snaps it. Then the arrow keys run, Space sprints, A throws or switches player, S sidesteps, tackles, jumps or kicks, and P pauses.",
    keys: [["Arrows", "Run, or choose a play"], ["Space", "Sprint, until your ring is empty"], ["A", "Throw. When they have it, switch player"], ["S", "Sidestep. When they have it, tackle or jump"], ["P", "Pause"]],
    thumbs: [["Left thumb", "Run"], ["Sprint", `Run flat out, ${SPRINT}`], ["Throw", "Throw to whoever has the arrow"], ["Sidestep", "Just before they grab you"], ["Switch", "When they have it, become another player"], ["Tackle", "Up close. It says Jump when there’s a throw to stop"]],
    doing: (match) => {
      const { ball, me, state, side, target } = match;
      if (state === "aim" && side === 0) return ["–", "Kick"];
      if (choosing(match)) return ["–", "Snap"];
      if (ball.owner === me || ball.flight?.to === me) return [target ? "Throw" : "–", "Sidestep"];
      return ["Switch", reaching(match) ? "Jump" : "Tackle"];
    },
    turn: (match) => (choosing(match) && !match.called ? `${playName(match.pick)}. Your ball, try ${match.down} of 4, ${Math.max(1, Math.ceil(Math.abs(match.mark - match.line)))} yards to go. Choose from ${callsFor(match).map(playName).join(", ")}.` : ""),
    slate: { plays: callsFor, call },
    next: "score",
    scored: (what, { score, points }) => `${points} to ${what === "score" ? "Harbour" : "the Airfield"}. ${both(score)}.`,
    sound: (heard) => fieldSound(fieldMoment(heard)),
    tally: (match) => `Yards ${both(match.yards.map(Math.round))}. Throws caught: ${match.caught[0]} of ${match.thrown[0]}, and theirs ${match.caught[1]} of ${match.thrown[1]}. Stolen ${both(match.taken)}.`,
  },
  golf: {
    name: "Golf", foe: "The Forest", start: "Start", squads: GOLF_SQUADS, whistle: "That’s it", arrows: "Aim",
    kit: (team) => course.kitOf(team),
    draw: { HIGH: course.HIGH, createScene: course.createScene, look: course.look, match: course.drawGolf, board: course.drawBoard, photo: course.drawPhoto },
    label: "The golf course. The arrow keys aim. Hold S and let go to swing. A changes who’s hitting, holding Space looks ahead to the flag or hurries the others along, and P pauses.",
    keys: [["Arrows", "Aim"], ["S", "Hold it, and the light runs out along the grass. Let go to send the ball there"], ["A", "Change who’s hitting, or step back"], ["Space", "Look ahead, or hurry them along"], ["P", "Pause"]],
    thumbs: [["Left thumb", "Aim"], ["Swing", "Hold it, and the light runs out along the grass. Let go to send the ball there"], ["Finlay", "Change who’s hitting. It says whoever’s next"], ["Look ahead", "Hold it to see the flag"], ["Hurry", "While they’re playing"]],
    doing: (match) => {
      const { state, side, charge, who, people, hole, ball, drill } = match;
      if (state !== "aim" || side) return ["–", "–", drill ? "–" : "Hurry"];
      const flag = toGo(match) < 24 ? "–" : "Look ahead";
      return charge === null ? [people[0].find((one) => one !== who).name, putting(hole, ball) ? "Putt" : "Swing", flag] : ["Step back", "Let go", flag];
    },
    turn: ({ state, side, who, ...match }) => (state === "aim" && side === 0 ? `Your turn. ${who.name}, ${Math.round(toGo(match))} yards to go.` : ""),
    scored: (what, { score, golden, at, hole }) => (what === "hole" ? `Hole ${at + 1}, ${hole.name}. ${hole.says}` : `${{ won: "Harbour win the hole", lost: "The Forest win the hole", halved: "The hole’s halved" }[what]}. ${both(score)}.${golden ? " Level, so the next hole won settles it." : ""}`),
    sound: (heard) => courseSound(courseMoment(heard)),
    tally: ({ card, tally }) => `${card.map(({ name, won }, i) => `${i > 5 ? `One more, ${name}` : name}, ${won === null ? "halved" : won ? "theirs" : "yours"}`).join(". ")}. Longest shot ${Math.round(tally.long)} yards. Balls lost ${both(tally.lost)}.`,
  },
  track: {
    name: "Track", foe: "The Mast", start: "Start", replay: "Run again", squads: TRACK_SQUADS, whistle: "That’s it",
    kit: (team) => oval.kitOf(team),
    draw: { HIGH: oval.HIGH, createScene: oval.createScene, look: oval.look, match: oval.drawTrack, board: oval.drawBoard, photo: oval.drawPhoto },
    label: "The running track. You run by yourself. Hold Space to run harder, the arrow keys move you across the lanes, S jumps a hurdle or leans at the line, A hands over the baton, and P pauses.",
    keys: [["Space", "Hold it to run harder. It uses up your breath, which comes back when you let go"], ["Arrows", "Change lane, or tuck in behind somebody to save your breath"], ["S", "Jump a hurdle, or lean at the line"], ["A", "Hand over the baton when you’re level"], ["P", "Pause"]],
    thumbs: [["Run harder", "Hold it. It uses up your breath, which comes back when you let go"], ["Left thumb", "Change lane, or tuck in behind somebody"], ["Jump", "Over a hurdle. It says Lean at the line"], ["Hand over", "Pass the baton when you’re level"]],
    doing: (match) => {
      const [fast, pass, shoot] = running(match);
      return [pass, shoot, fast, match.race.id === "hurdles" ? "–" : "Lane"];
    },
    card: (match) => {
      const { state, race, me, score, card } = match;
      if (state === "after") {
        const { home } = card.at(-1);
        return [`${race.id === RELAY ? `${home[0].team ? "The Mast" : "Harbour"} win the relay, for 5.` : `${home.map(({ name }, i) => `${i + 1} ${name}`).join(", ")}.`}\nHarbour ${score[0]}, the Mast ${score[1]}.`];
      }
      if (state !== "ready") return null;
      const other = running(match)[1];
      const who = (change) => (race.id === RELAY ? "You run all four legs, one after another." : `You’re ${me.who.name}. ${change}`);
      return [`${race.name}. ${race.says}\n${who(`Press A to run as ${other} instead.`)}\nPress S when you’re ready.`, `${race.name}. ${race.says}\n${who(`Press ${other} to change.`)}\nPress Ready when you are.`];
    },
    scored: (what) => (what === "go" ? "Go." : ""),
    sound: (heard) => trackSound(trackMoment(heard)),
    tally: ({ card, tally }) => `${card.map(({ race, home: [first] }) => `${race.name}: ${race.id === RELAY ? (first.team ? "the Mast" : "Harbour") : first.name}, ${first.time.toFixed(1)} seconds`).join(". ")}. ${tally.clean} of ${tally.hurdles} hurdles cleanly over. ${handovers(tally)}`,
  },
  baseball: {
    name: "Baseball", foe: "Hill Farms", start: "Start", squads: DIAMOND_SQUADS, whistle: "That’s the game", arrows: "Aim",
    kit: (team) => diamond.kitOf(team),
    draw: { HIGH: diamond.HIGH, createScene: diamond.createScene, look: diamond.look, match: diamond.drawGame, photo: diamond.drawPhoto, prepare: diamond.prepare },
    label: "The baseball game. When you bat, S swings and the arrow keys choose where it goes. When you pitch, the arrow keys aim, S throws fast and A throws slow. In the field, the arrow keys run and choose a base, and S throws. P pauses.",
    keys: [[null, "At bat"], ["S", "Swing, as the ball gets to you"], ["Arrows", "Hold one to aim your swing"], ["A", "Send runners on, or steal"], [null, "In the field"], ["Arrows", "Aim the pitch, run, choose a base"], ["S", "Fast pitch, dive, throw"], ["A", "Slow pitch, change player"]],
    thumbs: [[null, "At bat"], ["Swing", "As the ball gets to you"], ["Left thumb", "Held as you swing: up for high, down for along the ground, or which side"], ["Go on", "Send your runners on. It says Steal before the pitch"], [null, "In the field"], ["Left thumb", "Aim the pitch, run to the ball, choose a base"], ["Fast", "And Slow beside it. Then the same two dive, throw and change player"]],
    doing: (match) => {
      const { state, ball, runners, turning, steal } = match;
      if (turning) return ["–", "Carry on", "–", "–"];
      const live = state === "live";
      if (yours(match)) return live ? ["Go on", "Go back", "–", "–"] : [runners.length && !steal ? "Steal" : "–", "Swing", "Next", "Where to"];
      if (!live || !ball) return ["Slow", "Fast", "Next", "Aim"];
      return ball.owner ? ["Run there", "Throw", "–", "Base"] : ["Switch", "Dive", "Sprint", "Run"];
    },
    turn: ({ turning, state, note, score, inning, ...match }) => {
      if (turning) return `${yours(match) ? "Your turn to bat" : "Your turn to field"}. Inning ${inning}. ${both(score)}. ${inning > 3 ? "Somebody starts on second. " : ""}It waits until you’re ready.`;
      return state === "dead" && note ? `${note}${note.endsWith("!") ? "" : "."} ${both(score)}.` : "";
    },
    scored: () => "",
    sound: (heard) => diamondSound(diamondMoment(heard)),
    tally: ({ hits, homers }) => `Harbour had ${some(hits[0], "hit", "hits")}, and Hill Farms ${some(hits[1], "hit", "hits")}.${homers[0] ? ` ${some(homers[0], "ball is", "balls are")} still in the long grass.` : ""}`,
  },
};
