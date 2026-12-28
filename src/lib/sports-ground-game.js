// A game of soccer as the window plays it: the match itself, what the radio says about it, the goals
// shown once more, and the six lessons. No React and no drawing, so it can be played in a test.
import { LESSONS, lesson, practise } from "./sports-ground-practice.js";
import { createRadio } from "./sports-ground-radio.js";
import { createMatch, secondHalf, step } from "./sports-ground-soccer.js";

export { LESSONS };
const FILM = 190; // sixtieths of a second kept, for showing a goal again
const CUT = 22; // and how many come off its end, once everybody's celebrating
const PAUSE = 105; // sixtieths between one lesson and the next
const PRAISE = ["That’s it.", "Good. Your breath comes back when you slow down.", "Lovely. Now you’re Eli.", "It’s in!", "Now you’re Wen. The empty arrow shows who’s next.", "Yours. That’s everything you need."];
const NOTHING = { x: 0, z: 0, pass: false, shoot: false, fast: false };

export const createGame = ({ level, evening, random = Math.random }) => ({
  practice: false, level, evening, match: createMatch({ level, random }), radio: createRadio(random), said: "", heard: [], seconds: 0, film: [], replay: null, scene: null,
});
export const createPractice = () => ({ practice: true, level: "gentle", evening: "clear", match: lesson(0), praise: null, waiting: 0, heard: [], replay: null, scene: null });

/** Everybody where they are now, for the film. */
function frame(match) {
  const players = match.players.map((player) => ({ ...player }));
  const same = (one) => (one ? players[match.players.indexOf(one)] : null);
  return { ...match, players, ball: { ...match.ball, owner: same(match.ball.owner), last: same(match.ball.last) }, me: null, by: same(match.by), again: true, events: null };
}
/** What to draw: the match, or a goal being shown again. */
export const shownIn = ({ match, replay }) => replay?.film[Math.floor(replay.at)] ?? match;
/** Whether the two buttons mean what they do with the ball. */
export const hasBall = ({ match }) => match.ball.owner?.team === 0 || (!match.ball.owner && match.me?.wants > 0);
export const lessonNow = ({ match, praise }) => ({ ...LESSONS[match.lesson], number: match.lesson + 1, praise });

/** Moves on, and adds the moment a ball is struck, which nothing else says. */
function listen(game, move) {
  const { owner } = game.match.ball;
  const news = move();
  const { ball } = game.match;
  if (owner && !ball.owner && Math.hypot(ball.vx, ball.vz) > 5) game.heard = [...game.heard, { what: "kick" }];
  return news;
}

function teach(game, input) {
  if (game.waiting) {
    game.waiting -= 1;
    practise(game.match, NOTHING);
    if (game.waiting) return null;
    if (game.match.lesson + 1 === LESSONS.length) return "learnt";
    game.match = lesson(game.match.lesson + 1);
    game.praise = null;
    return "lesson";
  }
  const how = listen(game, () => {
    const done = practise(game.match, input);
    game.heard = game.match.heard;
    return done;
  });
  if (how === "done") {
    game.praise = PRAISE[game.match.lesson];
    game.waiting = PAUSE;
    game.match.ring = null;
  }
  if (how === "again") {
    game.match = lesson(game.match.lesson);
    return "lesson";
  }
  return null;
}

/**
 * Moves the game on by a sixtieth of a second. `game.heard` is what happened, for the sounds. Returns "goal", "against",
 * "half" or "over" as they happen, "cut" when the picture jumps to or from a goal shown again, "lesson" when another
 * lesson is set out, "learnt" after the last, or null.
 */
export function play(game, input, { calm = false } = {}) {
  game.heard = [];
  if (game.practice) return teach(game, input);
  const { match, replay } = game;
  if (replay) {
    replay.at += 0.5;
    if (replay.at < replay.film.length && !(replay.at > 12 && (input.pass || input.shoot))) return null;
    game.replay = null;
    match.wait = 0;
    return "cut";
  }
  game.seconds += 1 / 60;
  const news = listen(game, () => {
    const now = step(match, input);
    game.heard = match.events.splice(0);
    game.said = game.radio(game.heard, game.seconds) ?? game.said;
    return now;
  });
  game.film.push(frame(match));
  if (game.film.length > FILM) game.film.shift();
  if (news === "half") {
    const [ours, theirs] = match.score;
    game.said = ours === theirs ? "Level at the break. Tea’s being poured in the clubhouse." : `${ours > theirs ? "Harbour" : "The farms"} in front at the break. Tea’s being poured in the clubhouse.`;
  }
  if (news === "over") game.said = "That’s the whistle. The lights stay on a little longer, for anybody walking home.";
  if (match.state === "goal" && match.wait < 0.75 && match.wait > 0 && !calm) {
    game.replay = { film: game.film.slice(0, -CUT), at: 0 };
    game.film = [];
    return "cut";
  }
  return ["goal", "against", "half", "over"].includes(news) ? news : null;
}
export const playOn = (game) => {
  secondHalf(game.match);
  game.film = [];
};

/** Begun, and not finished: worth coming back to. */
const isUnderWay = (game) => Boolean(game) && !game.practice && game.seconds > 0 && game.match.state !== "over";
// A match you closed the window on, kept in memory and paused. A refresh starts afresh; results are saved separately.
let kept = null;
export const keepGame = (game) => {
  kept = isUnderWay(game) ? game : null;
};
export const keptGame = () => kept;
