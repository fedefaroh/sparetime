// The sounds inside the games, each made from what is happening in it. The ones that keep
// going are in game-beds.js. Everything they say is on the screen too. No React.
import { soundTools } from "./system-sounds.js";

const { note, rustle, stroke } = soundTools("games");

const count = (board) => board.filter(Boolean).length;

/** What there is to hear in the last move: { took, castled, check, over }, or null before one. */
export function chessMoment(positions, { check, over }) {
  if (positions.length < 2) return null;
  const [before, after] = positions.slice(-2).map(({ board }) => board);
  const changed = after.filter((piece, square) => piece !== before[square]).length;
  return { took: count(after) < count(before), castled: changed === 4, check, over };
}

/** A felt-bottomed wooden piece set down on a wooden board. */
function place(after = 0, firm = 1) {
  rustle({ after, length: 0.045, pitch: 520 + Math.random() * 90, sharp: 1.6, level: 0.3 * firm, fade: 5 });
  note(176 + Math.random() * 16, { after, length: 0.09, level: 0.06 * firm });
}

export function chessSound(moment) {
  if (!moment) return;
  const { took, castled, check, over } = moment;
  if (took) { // the two pieces touch, then one stands there
    rustle({ length: 0.035, pitch: 1250 + Math.random() * 150, sharp: 4, level: 0.22 });
    note(410, { length: 0.05, level: 0.02 });
  }
  place(took ? 0.09 : 0);
  if (castled) place(0.17, 0.8);
  if (over) [196, 146.8].forEach((pitch, index) => note(pitch, { after: 0.3 + index * 0.26, length: 0.9, level: 0.05 }));
  else if (check) note(196, { after: 0.16, length: 0.45, level: 0.045 });
}
/** A piece going back where it was. */
export const chessBackSound = () => place(0, 0.6);

/** A letter in Hangman, `after` so long: a light tap as its board is filled, and a low one as a piece of him goes up. */
export const letterSound = (right, after = 0) => note(right ? 659.3 : 146.8, { after, length: right ? 0.14 : 0.2, level: right ? 0.022 : 0.05 });
/** The word is settled: up when it was found, down when it wasn't. */
export const wordSound = (found, after = 0) => (found ? [392, 523.3, 659.3] : [293.7, 220]).forEach((pitch, index) => note(pitch, { after: after + index * 0.13, length: 0.6, level: 0.03 }));

/** A die knocking on wood, or on another die. `hard` is 0 to 1. */
export function knockSound(hard) {
  rustle({ length: 0.05, pitch: 900 + Math.random() * 700, sharp: 3, level: 0.06 + hard * 0.22 });
  note(170 + Math.random() * 50, { length: 0.06, level: 0.012 + hard * 0.03 });
}

/** A card: set down on another, or drawn off the top. */
export const cardSound = () => rustle({ length: 0.035, pitch: 1900 + Math.random() * 500, sharp: 1.4, level: 0.17, fade: 4 });
export const drawSound = () => stroke({ length: 0.07, pitch: 2600, to: 1800, level: 0.09, soft: true });
/** The deck, shuffled and dealt. */
export const dealSound = () => Array.from({ length: 7 }, (_, index) => rustle({ after: index * 0.045, length: 0.03, pitch: 2100 + (index % 2) * 400, sharp: 1.4, level: 0.09, fade: 4 }));

/** A lamp in Lamplight: a small switch, and a soft low note as the light goes out along the rooms. */
export function switchSound(on) {
  rustle({ length: 0.02, pitch: on ? 2300 : 1700, sharp: 3, level: 0.12, fade: 5 });
  if (on) note(329.6, { after: 0.02, length: 0.5, level: 0.022 });
}
/** Every room of a house lit. */
export const houseSound = () => [329.6, 440, 554.4].forEach((pitch, index) => note(pitch, { after: 0.15 + index * 0.16, length: 1.3, level: 0.028 }));

/** A letter in Night Post: slid into its pigeonhole, or picked up and turned. */
export function postSound(inHole) {
  stroke({ length: 0.09, pitch: inHole ? 1500 : 2300, to: inHole ? 1000 : 2700, level: 0.1, soft: true });
  if (inHole) rustle({ after: 0.08, length: 0.03, pitch: 700, sharp: 1.2, level: 0.16, fade: 5 });
}
/** The round goes out: the rubber stamp, twice. */
export const stampSound = () => [0, 0.24].forEach((after) => rustle({ after, length: 0.05, pitch: 320, sharp: 1.2, level: 0.34, fade: 5 }));
/** Every letter delivered: morning. */
export const dawnSound = () => [293.7, 440, 587.3].forEach((pitch, index) => note(pitch, { after: 0.55 + index * 0.18, length: 1.4, level: 0.026 }));

/** A mark in pencil: two strokes for an X, one round one for an O. */
export function pencilSound(mark) {
  if (mark === "X") {
    stroke({ length: 0.13, pitch: 2300, to: 1700, level: 0.12 });
    stroke({ after: 0.19, length: 0.13, pitch: 2500, to: 1800, level: 0.12 });
  } else stroke({ length: 0.34, pitch: 1650, to: 2350, back: true, level: 0.11 });
}
/** One long firm stroke through three in a row. */
export const lineSound = () => stroke({ after: 0.5, length: 0.32, pitch: 1500, to: 2100, level: 0.15 });
/** The page wiped for another round. */
export const wipeSound = () => [0, 0.16, 0.32].forEach((after, index) => stroke({ after, length: 0.14, pitch: index % 2 ? 950 : 800, to: index % 2 ? 800 : 950, level: 0.09, soft: true }));

/** One small brass bell: once to begin a round, twice to end one, or a day at the exchange. */
export const bellSound = (strikes = 2) => [880, 2217].forEach((pitch, over) => Array.from({ length: strikes }, (_, index) => note(pitch, { after: index * 0.34, length: over ? 0.6 : 1.6, level: over ? 0.012 : 0.04 })));
/** Something soft met in the air, or a glove or a body stopping a ball. */
export function bumpSound() {
  rustle({ length: 0.06, pitch: 700, sharp: 1.2, level: 0.12, fade: 3 });
  note(220, { length: 0.12, level: 0.02 });
}

const LAMPS = [392, 440, 523.3, 587.3, 659.3, 784]; // no two of these ever clash
/** A light reached: each a step on from the last. In the middle, a second small bell rings above it. */
export function lampSound(number, bright) {
  const pitch = LAMPS[(number - 1) % LAMPS.length];
  note(pitch, { length: 0.9, level: 0.035 });
  if (bright) note(pitch * 2, { after: 0.09, length: 1.1, level: 0.016 });
}
/** Every light of a night reached. */
export const nightSound = () => [523.3, 659.3, 784].forEach((pitch, index) => note(pitch, { after: 0.35 + index * 0.2, length: 1.4, level: 0.028 }));
/** What the moth's wings and the air round it are doing: { wings, breeze }, ready for two air beds. */
export function mothAir(run) {
  const flying = run.phase === "flying";
  const breeze = flying ? run.route.breezes.find(({ x, w }) => run.x >= x && run.x <= x + w) : null;
  return {
    wings: { level: flying ? (run.held ? 0.16 : 0.05) : 0, smooth: 0.03 },
    breeze: { level: breeze ? 0.2 : 0, pitch: breeze && breeze.push > 0 ? 330 : 760 },
  };
}

/** A boot through the ball. */
export function kickSound() {
  rustle({ length: 0.07, pitch: 420, sharp: 1.2, level: 0.3, fade: 5 });
  note(150, { length: 0.12, level: 0.07 });
}
const CROWDS = ["ground", "snow"]; // under the lights there is no sound at all, as the story says
/** What the ball meets at the end of a kick: { post, net, stop, crowd }. A miss into the air is silent. */
export const kickMoment = ({ label, goal }, place) => ({
  post: label === "Off the post" || label === "In off the post",
  net: goal,
  stop: label === "Saved" || label === "Blocked",
  crowd: goal && CROWDS.includes(place),
});
export function ballSound({ post, net, stop, crowd }) {
  if (post) [620, 1490].forEach((pitch, over) => note(pitch, { length: over ? 0.18 : 0.4, level: over ? 0.014 : 0.04 }));
  if (net) stroke({ after: post ? 0.08 : 0, length: 0.24, pitch: 1500, to: 800, level: 0.14, soft: true });
  if (stop) bumpSound();
  if (crowd) stroke({ after: 0.12, length: 1.3, pitch: 620, to: 900, back: true, level: 0.1, soft: true });
}

/** In the clubhouse: chalk on the board, a picture onto its nail, and an enamel mug put down. */
export function clubhouseSound(moment) {
  if (moment === "chalk") stroke({ length: 0.1, pitch: 2700, to: 2100, level: 0.05 });
  else if (moment === "picture") rustle({ length: 0.03, pitch: 520, sharp: 1.3, level: 0.12, fade: 6 });
  else if (moment === "mug") {
    [1190, 2870].forEach((pitch, over) => note(pitch, { length: over ? 0.12 : 0.3, level: over ? 0.006 : 0.02 }));
    rustle({ length: 0.03, pitch: 640, sharp: 1.2, level: 0.1, fade: 6 });
  }
}

/** The referee's whistle, small and a long way off. */
const whistle = (blows) => Array.from({ length: blows }, (_, index) => [2093, 2137].forEach((pitch) => note(pitch, { after: index * 0.3, length: index === blows - 1 ? 0.34 : 0.18, level: 0.012 })));
/** The one thing to hear in this step of a match: "goal", "post", "save", "shot", "kick", "tackle", "start", "half", "end", or null. */
export function pitchMoment(heard) {
  const happened = (what) => heard.some((one) => one.what === what);
  if (heard.some(({ what, who }) => what === "over" && !who)) return "end"; // with somebody's name to it, it went over the bar
  if (happened("half")) return "half";
  if (happened("kickoff")) return "start";
  if (happened("steal")) return "tackle";
  return ["goal", "post", "save", "shot", "kick"].find(happened) ?? null;
}
/** Soccer at the Sports Ground. */
export function pitchSound(moment) {
  if (moment === "goal") ballSound({ net: true, crowd: true });
  else if (moment === "post") ballSound({ post: true });
  else if (moment === "save") bumpSound();
  else if (moment === "shot") kickSound();
  else if (moment === "kick" || moment === "tackle") rustle({ length: 0.05, pitch: moment === "kick" ? 420 : 300, sharp: 1.2, level: 0.13, fade: 5 });
  else if (moment) whistle({ start: 1, half: 2, end: 3 }[moment]);
}

/** The ball on the court: a soft knock, lower than a boot. */
const bounceSound = () => {
  rustle({ length: 0.04, pitch: 260, sharp: 1.1, level: 0.12, fade: 5 });
  note(98, { length: 0.07, level: 0.022 });
};
/** The one thing to hear in this step of the basketball, or null. Harbour's hoop has a chain for a net and Town's has string. While a shot's in the air there is nothing to hear at all. */
export function courtMoment(heard) {
  const happened = (what) => heard.some((one) => one.what === what);
  const basket = heard.find(({ what }) => what === "basket");
  if (basket) return basket.who.team ? "string" : "chain";
  return ["end", "half", "block", "rim", "steal", "bounce"].find(happened) ?? null;
}
/** Basketball at the Sports Ground. */
export function courtSound(moment) {
  if (moment === "chain") [2637, 3322, 2960, 3729, 2794].forEach((pitch, i) => note(pitch, { after: i * 0.035, length: 0.09, level: 0.011 }));
  if (moment === "string") stroke({ length: 0.2, pitch: 1900, to: 900, level: 0.12, soft: true });
  if (moment === "chain" || moment === "string") stroke({ after: 0.14, length: 0.8, pitch: 620, to: 860, back: true, level: 0.05, soft: true }); // the people on the wall
  else if (moment === "rim") [311, 746].forEach((pitch, over) => note(pitch, { length: over ? 0.14 : 0.3, level: over ? 0.013 : 0.034 }));
  else if (moment === "block") bumpSound();
  else if (moment === "steal") rustle({ length: 0.05, pitch: 520, sharp: 1.3, level: 0.12, fade: 5 });
  else if (moment === "bounce") bounceSound();
  else if (moment) whistle({ half: 2, end: 3 }[moment]);
}

/** The one thing to hear in this step of the football, or null. Nothing at all while a throw's in the air. */
export function fieldMoment(heard) {
  const happened = (what) => heard.some((one) => one.what === what);
  const touchdown = heard.find(({ what }) => what === "touchdown");
  if (touchdown) return touchdown.who.team ? "theirs" : "ours";
  if (happened("stolen")) return "catch";
  return ["end", "half", "good", "tackle", "through", "knock", "catch", "kick", "snap", "mail"].find(happened) ?? null;
}
/** Football at the Sports Ground. */
export function fieldSound(moment) {
  if (moment === "ours" || moment === "good" || moment === "theirs") stroke({ length: moment === "ours" ? 1.4 : 0.9, pitch: 600, to: 880, back: true, level: moment === "ours" ? 0.1 : 0.05, soft: true }); // the people along the rope
  else if (moment === "tackle" || moment === "through") { // two people meeting, and the grass
    rustle({ length: 0.13, pitch: 230, sharp: 0.9, level: moment === "tackle" ? 0.26 : 0.15, fade: 4 });
    note(82, { length: 0.13, level: 0.045 });
  } else if (moment === "catch") rustle({ length: 0.045, pitch: 640, sharp: 1.5, level: 0.17, fade: 6 });
  else if (moment === "knock") bumpSound();
  else if (moment === "kick") kickSound();
  else if (moment === "snap") rustle({ length: 0.035, pitch: 480, sharp: 1.4, level: 0.1, fade: 6 });
  else if (moment === "mail") [62, 93].forEach((pitch) => note(pitch, { length: 4.5, level: 0.03 })); // an engine, going over
  else if (moment) whistle({ half: 2, end: 3 }[moment]);
}

/** The one thing to hear in this step of the golf, or null. Nothing at all while a ball's in the air. */
export const courseMoment = (heard) => ["holed", "water", "wall", "tree", "out", "land", "hit", "putt", "given", "hum"].find((what) => heard.some((one) => one.what === what)) ?? null;
/** Golf at the Sports Ground: the quietest of them. */
export function courseSound(moment) {
  if (moment === "hit") { // a small wooden click, and the grass under it
    note(1180, { length: 0.035, level: 0.022 });
    rustle({ length: 0.05, pitch: 900, sharp: 1.6, level: 0.13, fade: 6 });
  } else if (moment === "putt") note(880, { length: 0.04, level: 0.016 });
  else if (moment === "land" || moment === "out") rustle({ length: 0.045, pitch: 240, sharp: 1, level: 0.1, fade: 6 });
  else if (moment === "tree") [0, 0.07, 0.16].forEach((after, i) => rustle({ after, length: 0.09, pitch: 2300 - i * 420, sharp: 1.1, level: 0.075 - i * 0.015, fade: 3 }));
  else if (moment === "wall") [540, 1310].forEach((pitch, over) => note(pitch, { length: over ? 0.04 : 0.07, level: over ? 0.012 : 0.03 }));
  else if (moment === "water") {
    rustle({ length: 0.12, pitch: 620, sharp: 1.8, level: 0.16, fade: 3 });
    [330, 247].forEach((pitch, i) => note(pitch, { after: 0.05 + i * 0.07, length: 0.09, level: 0.022 }));
  } else if (moment === "holed" || moment === "given") {
    if (moment === "holed") [0, 0.06, 0.11].forEach((after, i) => note(700 - i * 90, { after, length: 0.05, level: 0.026 - i * 0.006 })); // round the cup, and down
    stroke({ after: 0.2, length: moment === "holed" ? 0.9 : 0.5, pitch: 620, to: 840, back: true, level: moment === "holed" ? 0.05 : 0.025, soft: true }); // whoever's come to watch
  } else if (moment === "hum") [196, 220, 246.9, 196].forEach((pitch, i) => note(pitch, { after: i * 0.3, length: 0.34, level: 0.016 })); // Edie, before a swing
}

/** The one thing to hear in this step of the track, or null: Hal's bell as it swings, whoever's first through the tape, and otherwise you, your feet and your breath. */
export function trackMoment(heard) {
  const happened = (what) => heard.some((one) => one.what === what);
  if (heard.some(({ what, first }) => what === "home" && first)) return "tape";
  if (["smooth", "hand", "late"].some(happened)) return "baton";
  if (heard.some(({ what, left }) => what === "breath" && left < 0.5)) return "breath";
  return ["ding", "clip", "set", "go", "land", "foot"].find(happened) ?? null;
}
/** Track at the Sports Ground. */
export function trackSound(moment) {
  if (moment === "foot") rustle({ length: 0.028, pitch: 380, sharp: 1.1, level: 0.05, fade: 6 }); // cinders
  else if (moment === "land") rustle({ length: 0.05, pitch: 250, sharp: 1, level: 0.12, fade: 5 });
  else if (moment === "breath") stroke({ length: 0.24, pitch: 1100, to: 640, level: 0.03, soft: true });
  else if (moment === "ding") [1568, 4215].forEach((pitch, over) => note(pitch, { length: over ? 0.16 : 0.5, level: over ? 0.005 : 0.018 }));
  else if (moment === "clip") [310, 560].forEach((pitch, over) => note(pitch, { length: over ? 0.04 : 0.07, level: over ? 0.012 : 0.034 }));
  else if (moment === "baton") {
    rustle({ length: 0.03, pitch: 1400, sharp: 1.6, level: 0.09, fade: 6 });
    note(740, { length: 0.05, level: 0.018 });
  } else if (moment === "set") note(988, { length: 0.05, level: 0.01 }); // the lantern's handle
  else if (moment === "go") stroke({ length: 0.7, pitch: 620, to: 840, back: true, level: 0.04, soft: true });
  else if (moment === "tape") {
    stroke({ length: 0.12, pitch: 1700, to: 1000, level: 0.08, soft: true });
    stroke({ after: 0.1, length: 1.3, pitch: 620, to: 900, back: true, level: 0.08, soft: true }); // everybody along the rail
  }
}

/** The one thing to hear in this step of the baseball, or null. Nothing at all while a pitch is on its way in, or a ball's in the air. */
export function diamondMoment(heard) {
  const happened = (what) => heard.some((one) => one.what === what);
  if (happened("homer")) return "homer";
  const hit = heard.find(({ what }) => what === "hit");
  if (hit) return hit.good < 0.25 ? "tick" : "crack";
  if (heard.some(({ what, homer }) => what === "run" && !homer)) return "run"; // they've cheered a home run already
  return [["foul", "tick"], ["caught", "mitt"], ["force", "mitt"], ["tag", "mitt"], ["looking", "mitt"], ["ball", "mitt"], ["miss", "mitt"], ["field", "scoop"], ["throw", "throw"], ["change", "mug"], ["over", "mug"]].find(([what]) => happened(what))?.[1] ?? null;
}
/** Baseball at the Sports Ground: a wooden bat, old leather, and whoever's on the bales. */
export function diamondSound(moment) {
  if (moment === "crack" || moment === "tick") { // all of the bat, or only the edge of it
    const whole = moment === "crack";
    rustle({ length: whole ? 0.05 : 0.03, pitch: whole ? 1150 : 1800, sharp: 2.2, level: whole ? 0.26 : 0.1, fade: 6 });
    note(whole ? 392 : 740, { length: whole ? 0.09 : 0.04, level: whole ? 0.045 : 0.014 });
  } else if (moment === "mitt") {
    rustle({ length: 0.05, pitch: 520, sharp: 1.3, level: 0.2, fade: 6 });
    note(147, { length: 0.07, level: 0.03 });
  } else if (moment === "scoop") rustle({ length: 0.05, pitch: 300, sharp: 1.1, level: 0.12, fade: 5 });
  else if (moment === "throw") stroke({ length: 0.09, pitch: 700, to: 1200, level: 0.035, soft: true });
  else if (moment === "run") stroke({ length: 0.9, pitch: 620, to: 860, back: true, level: 0.05, soft: true });
  else if (moment === "homer") stroke({ length: 1.5, pitch: 620, to: 900, back: true, level: 0.09, soft: true });
  else if (moment === "mug") [1190, 2870].forEach((pitch, over) => note(pitch, { length: over ? 0.12 : 0.3, level: over ? 0.005 : 0.014 })); // tea, while they change round
}

/** High Street. Each goes with something moving in the picture, and lasts as long as it does. */
export function highStreetSound(what) {
  if (what === "dice") [0, 0.07].forEach((after, i) => { // two of them, coming to rest
    rustle({ after, length: 0.045, pitch: 980 - i * 160, sharp: 3, level: 0.12, fade: 5 });
    note(196 - i * 20, { after, length: 0.06, level: 0.02 });
  });
  else if (what === "step") rustle({ length: 0.03, pitch: 420, sharp: 1.2, level: 0.05, fade: 6 }); // one for each shopfront
  else if (what === "clock") [659.3, 523.3].forEach((pitch, i) => note(pitch, { after: i * 0.3, length: 0.9, level: 0.026 }));
  else if (what === "coin") [1174.7, 1568].forEach((pitch, i) => note(pitch, { after: i * 0.07, length: 0.16, level: 0.014 }));
  else if (what === "pay") [1568, 1174.7].forEach((pitch, i) => note(pitch, { after: i * 0.07, length: 0.16, level: 0.014 })); // the same two, going the other way
  else if (what === "open") { // up goes the shutter, slowing, and then the bell over the door
    for (let slat = 0; slat < 9; slat += 1) rustle({ after: 1.1 * (1 - Math.sqrt(1 - slat / 9)), length: 0.04, pitch: 760 + slat * 40, sharp: 2.2, level: 0.08, fade: 5 });
    [1318.5, 1760].forEach((pitch, i) => note(pitch, { after: 1.1 + i * 0.08, length: 0.5, level: 0.016 }));
  } else if (what === "paint") for (let k = 0; k < 6; k += 1) stroke({ after: k * 0.262, length: 0.2, pitch: k % 2 ? 1500 : 1900, to: k % 2 ? 1900 : 1500, level: 0.05, soft: true }); // Jack's arm, down and up
  else if (what === "dab") stroke({ length: 0.2, pitch: 1900, to: 1500, level: 0.05, soft: true });
  else if (what === "bus") [987.8, 987.8].forEach((pitch, i) => note(pitch, { after: i * 0.14, length: 0.3, level: 0.018 }));
  else if (what === "gates") for (let k = 0; k < 6; k += 1) note(k % 2 ? 932.3 : 1108.7, { after: k * 0.16, length: 0.2, level: 0.014 }); // the bell at the crossing
  else if (what === "clack") [0, 0.09].forEach((after, i) => { // a pair of wheels over a joint in the rail
    rustle({ after, length: 0.05, pitch: 300 - i * 40, sharp: 1.2, level: 0.13, fade: 4 });
    note(74, { after, length: 0.09, level: 0.03 });
  });
  else if (what === "shut") rustle({ length: 0.08, pitch: 560, sharp: 1.6, level: 0.1, fade: 4 });
  else if (what === "door") [1318.5, 1760].forEach((pitch, i) => note(pitch, { after: i * 0.08, length: 0.4, level: 0.014 })); // the bell over a shop door
  else if (what === "rattle") for (let k = 0; k < 4; k += 1) rustle({ after: k * 0.055, length: 0.035, pitch: 700 + (k & 1) * 90, sharp: 2.2, level: 0.07, fade: 5 }); // a shutter, knocked on
  else if (what === "flap") [0, 0.11].forEach((after, i) => stroke({ after, length: 0.13, pitch: 520 - i * 90, to: 300, level: 0.11, soft: true })); // cloth, let go of
  else if (what === "end") [523.3, 392].forEach((pitch, i) => note(pitch, { after: 0.1 + i * 0.4, length: 1.4, level: 0.028 }));
}

/** A fight, one sound for each thing that happens in this step. */
export function fightSound(events) {
  for (const { type, damage } of events) {
    if (type === "fight") bellSound(1);
    else if (type === "round") bellSound(2);
    else if (type === "hit") { // a glove, heavier for a heavier hit
      rustle({ length: 0.06, pitch: 560, sharp: 1.2, level: 0.12 + damage * 0.009, fade: 4 });
      note(170, { length: 0.09, level: 0.02 + damage * 0.002 });
    } else if (type === "block" || type === "armor" || type === "counter") rustle({ length: 0.045, pitch: 1000, sharp: 1.6, level: 0.14, fade: 5 });
    else if (type === "floor") { // the canvas
      rustle({ length: 0.12, pitch: 260, sharp: 1, level: 0.26, fade: 3 });
      note(110, { length: 0.16, level: 0.05 });
    }
  }
}

/** Windowsill: a can tipped over the soil, a seed pushed in, scissors, and a pot turned on the stone. */
export function sillSound(what) {
  if (what === "water") for (let n = 0; n < 9; n += 1) rustle({ after: n * 0.075, length: 0.07, pitch: 900 + (n % 3) * 260, sharp: 2.4, level: 0.09, fade: 3 });
  else if (what === "sow") rustle({ length: 0.09, pitch: 380, sharp: 1.2, level: 0.2, fade: 4 });
  else if (what === "pick") [0, 0.07].forEach((after) => rustle({ after, length: 0.025, pitch: 2600, sharp: 3, level: 0.14, fade: 6 }));
  else if (what === "turn") stroke({ length: 0.3, pitch: 420, to: 360, level: 0.1, soft: true });
}

/** Over the line: the two bells of a filling-station forecourt, run over by the wheels. */
export const lapSound = (best) => [0, 0.11, ...(best ? [0.34, 0.45] : [])].forEach((after) => note(1318.5, { after, length: 0.4, level: 0.022 }));
