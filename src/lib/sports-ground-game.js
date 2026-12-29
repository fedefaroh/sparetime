// A match as the window plays it, whichever sport it is: the match itself, what the radio says about it, goals shown
// once more, and the six lessons. No React and no drawing, so it can be played in a test.
import * as baseball from "./sports-ground-baseball.js";
import * as basketball from "./sports-ground-basketball.js";
import * as coursePractice from "./sports-ground-course-practice.js";
import { createRadio as courseRadio } from "./sports-ground-course-radio.js";
import * as courtPractice from "./sports-ground-court-practice.js";
import { createRadio as courtRadio } from "./sports-ground-court-radio.js";
import * as diamondPractice from "./sports-ground-diamond-practice.js";
import { createRadio as diamondRadio } from "./sports-ground-diamond-radio.js";
import * as fieldPractice from "./sports-ground-field-practice.js";
import { createRadio as fieldRadio } from "./sports-ground-field-radio.js";
import * as football from "./sports-ground-football.js";
import * as golf from "./sports-ground-golf.js";
import * as pitchPractice from "./sports-ground-practice.js";
import { createRadio as pitchRadio } from "./sports-ground-radio.js";
import * as soccer from "./sports-ground-soccer.js";
import * as track from "./sports-ground-track.js";
import * as trackPractice from "./sports-ground-track-practice.js";
import { createRadio as trackRadio } from "./sports-ground-track-radio.js";

const FILM = 190; // sixtieths of a second kept, for showing a goal again
const CUT = 22; // and how many come off its end, once everybody's celebrating
const PAUSE = 105; // sixtieths between one lesson and the next
const NOTHING = { x: 0, z: 0, pass: false, shoot: false, fast: false };
/** Baseball waits between one side batting and the other: it’s chalked on the slate, and nothing starts until you say so. */
function innings(match, input) {
  if (!match.turning) {
    const news = baseball.step(match, input);
    if (news === "change") {
      match.turning = true;
      match.says = [baseball.yours(match) ? "Harbour to bat" : "Farms to bat", match.inning > baseball.INNINGS ? "Somebody starts on second" : ""];
    }
    return news;
  }
  match.tick += 1; // the lamps, the cows and the neighbours carry on
  if (input.shoot && !match.pressed.shoot) Object.assign(match, { turning: false, says: null, wait: 20 });
  match.pressed = { shoot: input.shoot };
  return null;
}
/** What's different about each sport. `again` shows every goal once more; the others are straight on with it. `choose` is for picking a play, `sorry` is what's said before a lesson is set out again, `rest` how long there is to read that, and `why` what’s said first when a lesson’s set out again straight away. */
const RULES = {
  soccer: {
    ...soccer, ...pitchPractice, createRadio: pitchRadio, again: true,
    half: (lead) => `${lead === null ? "Level" : `${lead ? "The farms" : "Harbour"} in front`} at the break. Tea’s being poured in the clubhouse.`,
    end: "That’s the whistle. The lights stay on a little longer, for anybody walking home.",
    praise: ["That’s it.", "Good. Your breath comes back when you slow down.", "Lovely. Now you’re Eli.", "It’s in!", "Now you’re Wen. The empty arrow shows who’s next.", "Yours. That’s everything you need."],
  },
  basketball: {
    ...basketball, ...courtPractice, createRadio: courtRadio, again: false,
    half: (lead) => `${lead === null ? "Level" : `${lead ? "Town" : "Harbour"} in front`} at the break. Somebody’s passing a flask along the wall.`,
    end: "And that’s that. They’ll leave the ball by the wall, for anybody who wants it.",
    praise: courtPractice.PRAISE,
  },
  football: {
    ...football, ...fieldPractice, createRadio: fieldRadio, again: false,
    half: (lead) => `${lead === null ? "Level" : `${lead ? "The Airfield" : "Harbour"} in front`} at the break. Somebody’s brought soup out from the hangar.`,
    end: "And that’s that. Bea’s gone to see about the runway lights.",
    praise: fieldPractice.PRAISE,
  },
  golf: {
    ...golf, ...coursePractice, step: golf.round, createRadio: courseRadio, again: false,
    // Coming back to a swing you'd paused puts the club down, so nothing's hit by accident.
    settle: (match) => { if (match.side === 0) Object.assign(match, { charge: null, held: true }); },
    end: "And that’s that. The lanterns are coming in, one at a time.",
    praise: coursePractice.PRAISE,
  },
  track: {
    ...track, ...trackPractice, createRadio: trackRadio, again: false,
    end: "That’s everybody home. I’ll leave the lamp on.",
    praise: trackPractice.PRAISE, sorry: trackPractice.AGAIN, rest: 150,
  },
  baseball: {
    ...baseball, ...diamondPractice, step: innings, createRadio: diamondRadio, again: false,
    end: "And that’s that. The cows would like their field back.",
    praise: diamondPractice.PRAISE, why: diamondPractice.WHY, rest: 170,
  },
};
const HINTS = { short: "Not hard enough. Let go just past the white mark.", wide: "The wind took it. Aim a little the other way.", soon: "A little too soon. Let go at the very top.", late: "A little too late. Let go at the very top." };
/** What ends a step worth telling the window about. */
const NEWS = ["goal", "basket", "score", "against", "golden", "won", "lost", "halved", "hole", "change", "go", "race", "line", "half", "over"];

export const createGame = ({ sport = "soccer", level, evening, random = Math.random }) => ({
  sport, practice: false, level, evening, match: RULES[sport].createMatch({ level, random }), radio: RULES[sport].createRadio(random), said: "", heard: [], seconds: 0, film: [], replay: null, scene: null,
});
export const createPractice = (sport = "soccer") => ({ sport, practice: true, level: "gentle", evening: "clear", match: RULES[sport].lesson(0), praise: null, hint: null, waiting: 0, heard: [], replay: null, scene: null });
export const lessonsOf = (sport) => RULES[sport].LESSONS;

/** Everybody where they are now, for the film. */
function frame(match) {
  const players = match.players.map((player) => ({ ...player }));
  const same = (one) => (one ? players[match.players.indexOf(one)] : null);
  return { ...match, players, ball: { ...match.ball, owner: same(match.ball.owner), last: same(match.ball.last) }, me: null, by: same(match.by), again: true, events: null };
}
/** What to draw: the match, or a goal being shown again. */
export const shownIn = ({ match, replay }) => replay?.film[Math.floor(replay.at)] ?? match;
/** Whether the two buttons mean what they do with the ball. */
export const hasBall = ({ match: { ball, me } }) => Boolean(ball) && (ball.owner?.team === 0 || (!ball.owner && me?.wants > 0));
export const lessonNow = ({ sport, match, praise, hint, why }) => {
  const lessons = lessonsOf(sport);
  const { keys, says, phone } = lessons[match.lesson];
  const say = (words) => hint ?? (why ? `${why} ${words}` : words);
  return { keys, says: say(says), phone: say(phone), number: match.lesson + 1, of: lessons.length, praise };
};

/** Moves on, and adds the moment a ball is struck, which nothing else says. */
function listen(game, move) {
  const owner = game.match.ball?.owner;
  const news = move();
  const { ball } = game.match;
  if (owner && ball && !ball.owner && Math.hypot(ball.vx, ball.vz) > 5) game.heard = [...game.heard, { what: "kick" }];
  return news;
}

function teach(game, input) {
  const { LESSONS, lesson, practise, praise, sorry, why, rest = PAUSE } = RULES[game.sport];
  if (game.waiting) {
    game.waiting -= 1;
    practise(game.match, NOTHING);
    if (game.waiting) return null;
    const next = game.match.lesson + (game.redo ? 0 : 1);
    if (next === LESSONS.length) return "learnt";
    game.match = lesson(next);
    game.redo = false;
    game.praise = null;
    game.hint = null;
    game.why = null;
    return "lesson";
  }
  const how = listen(game, () => {
    const done = practise(game.match, input);
    game.heard = game.match.heard;
    return done;
  });
  if (how === "done") {
    game.praise = praise[game.match.lesson];
    game.waiting = rest;
    game.match.ring = null;
  }
  if (HINTS[how]) game.hint = HINTS[how];
  if (why?.[how]) {
    game.match = lesson(game.match.lesson);
    game.why = why[how];
    return "again";
  }
  if (how === "again" && sorry) { // say why, and then once more
    game.praise = sorry[game.match.lesson];
    game.waiting = PAUSE;
    game.redo = true;
  } else if (how === "again") {
    game.match = lesson(game.match.lesson);
    game.hint = null;
    return "lesson";
  }
  return null;
}

/**
 * Moves the game on by a sixtieth of a second. `game.heard` is what happened, for the sounds. Returns "goal", "basket", "score", "against",
 * "golden" (the next one wins), "won", "lost" or "halved" (a hole), "hole" (the next one), "change" (the other side bats), "go", "race" (one's been run), "line" (everybody's at the next), "half" or "over" as they happen, "cut" when the picture jumps to or from a goal shown again, "lesson" when another
 * lesson is set out, "again" when it’s the same one, "learnt" after the last, or null.
 */
export function play(game, input, { calm = false } = {}) {
  game.heard = [];
  if (game.practice) return teach(game, input);
  const { match, replay } = game;
  const { step, choose, again, half, end } = RULES[game.sport];
  if (replay) {
    replay.at += 0.5;
    if (replay.at < replay.film.length && !(replay.at > 12 && (input.pass || input.shoot))) return null;
    game.replay = null;
    match.wait = 0;
    return "cut";
  }
  game.seconds += 1 / 60;
  const news = listen(game, () => {
    choose?.(match, input);
    const now = step(match, input);
    game.heard = match.events.splice(0);
    game.said = game.radio(game.heard, game.seconds, match, game.evening) ?? game.said;
    return now;
  });
  if (again) game.film.push(frame(match));
  if (game.film.length > FILM) game.film.shift();
  if (news === "half") {
    const [ours, theirs] = match.score;
    game.said = half(ours === theirs ? null : Number(theirs > ours));
  }
  if (news === "over") game.said = end;
  if (again && match.state === "goal" && match.wait < 0.75 && match.wait > 0 && !calm) {
    game.replay = { film: game.film.slice(0, -CUT), at: 0 };
    game.film = [];
    return "cut";
  }
  return NEWS.includes(news) ? news : null;
}
/** Carrying on after a pause. */
export const comeBack = ({ sport, match }) => RULES[sport].settle?.(match);
export const playOn = (game) => {
  RULES[game.sport].secondHalf(game.match);
  game.film = [];
};

/** Begun, and not finished: worth coming back to. */
const isUnderWay = (game) => Boolean(game) && !game.practice && game.seconds > 0 && game.match.state !== "over";
// The matches you closed the window on, one for each sport and one for The Cup ("cup"), kept in memory and paused. A refresh starts afresh; results
// are saved separately.
const kept = new Map();
export function keepGame(sport, game) {
  kept.delete(sport);
  if (isUnderWay(game)) kept.set(sport, game);
}
export const keptGame = (sport) => kept.get(sport) ?? null;
/** The sport you were last in the middle of, or null. */
export const lastSport = () => [...kept.keys()].at(-1) ?? null;
export const forgetGames = () => kept.clear();
