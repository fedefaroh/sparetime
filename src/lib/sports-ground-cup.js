// The Cup: six teams, five evenings, and everybody plays everybody once. The most evenings won has the mug until next time.
// Everything here makes a new week rather than changing the old one, and only what happened is saved. No React, no drawing.
export const TEAMS = {
  harbour: { name: "Harbour", the: "Harbour" },
  farms: { name: "Hill Farms", the: "Hill Farms" },
  town: { name: "Town", the: "Town" },
  airfield: { name: "Airfield", the: "the Airfield" },
  forest: { name: "Forest", the: "the Forest" },
  mast: { name: "Mast", the: "the Mast" },
};
/** Harbour's five evenings, and who else is playing the same thing somewhere on each of them. */
export const NIGHTS = [
  { sport: "soccer", name: "Soccer", foe: "farms", others: [["town", "mast"], ["airfield", "forest"]] },
  { sport: "basketball", name: "Basketball", foe: "town", others: [["farms", "airfield"], ["mast", "forest"]] },
  { sport: "football", name: "Football", foe: "airfield", others: [["town", "forest"], ["farms", "mast"]] },
  { sport: "golf", name: "Golf", foe: "forest", others: [["airfield", "mast"], ["farms", "town"]] },
  { sport: "track", name: "Track", foe: "mast", others: [["farms", "forest"], ["town", "airfield"]] },
];
const HANDY = { farms: "football", town: "golf", airfield: "basketball", forest: "track", mast: "soccer" }; // what they're good at besides their own
const PAST = 8; // lines on the board of who's had the mug
const between = (random, from, to) => from + Math.floor(random() * (to - from + 1));

/** A score that could have happened, best first. */
export function scoreOf(sport, random = Math.random) {
  if (sport === "soccer") { const less = between(random, 0, 2); return [less + between(random, 1, 2), less]; }
  if (sport === "basketball") { const less = between(random, 15, 29); return [less + between(random, 1, 9), less]; }
  if (sport === "football") return [[14, 7], [21, 14], [20, 17], [10, 7], [28, 21], [17, 6]][between(random, 0, 5)];
  if (sport === "golf") return [[3, 2], [4, 1], [3, 1], [4, 2], [2, 1]][between(random, 0, 4)];
  const most = between(random, 9, 14);
  return [most, 17 - most];
}
function elsewhere([a, b], { sport }, random) {
  const chance = 0.5 + 0.2 * ((HANDY[a] === sport) - (HANDY[b] === sport));
  const won = random() < chance ? a : b;
  if (sport !== "soccer" || random() >= 0.28) return { won, score: scoreOf(sport, random) };
  const goals = between(random, 0, 2);
  return { won, score: [goals, goals] };
}

/** `held` is a match that ended level and is waiting for penalties, and `winner` whoever's got the mug at the end. */
export const createWeek = () => ({ evenings: [], held: null, winner: null });
export const nightOf = (week) => NIGHTS[week.evenings.length] ?? null;
/** What the week is waiting for: "evening", "penalties" (tonight's), "decider" (for the mug) or "end". */
export const waitingFor = (week) => (week.held ? "penalties" : nightOf(week) ? "evening" : week.winner ? "end" : "decider");

/** Who won on each evening: { harbour: [true, false, …], … }. */
export function marks({ evenings }) {
  const all = Object.fromEntries(Object.keys(TEAMS).map((id) => [id, []]));
  evenings.forEach(({ won, others }, i) => {
    all.harbour.push(won);
    all[NIGHTS[i].foe].push(!won);
    others.forEach((one, k) => NIGHTS[i].others[k].forEach((id) => all[id].push(id === one.won)));
  });
  return all;
}
/** Most evenings first, and level teams in the order they're painted on the board. */
export const standings = (week) => Object.entries(marks(week)).map(([id, list]) => ({ id, wins: list.filter(Boolean).length })).sort((a, b) => b.wins - a.wins);
/** Whoever has won the most, as many as there are. */
export const leaders = (week) => standings(week).filter(({ wins }, _, all) => wins === all[0].wins).map(({ id }) => id);

/** Tonight's match has finished, ours and theirs. A level one is held for penalties, and `won` is how those went. */
export function finish(week, score, weather, won = null, random = Math.random) {
  if (score[0] === score[1] && won === null) return { ...week, held: { score, weather } };
  const night = nightOf(week);
  const evening = { score, weather, won: won ?? score[0] > score[1], others: night.others.map((pair) => elsewhere(pair, night, random)) };
  const next = { ...week, held: null, evenings: [...week.evenings, evening] };
  if (nightOf(next)) return next;
  const top = leaders(next);
  if (top.length === 1) return { ...next, winner: top[0] };
  // Without Harbour, they've gone out and settled it themselves.
  return top.includes("harbour") ? next : { ...next, winner: top[between(random, 0, top.length - 1)] };
}
export const settle = (week, winner) => ({ ...week, winner });

/** What the last evening means: "ours" already, "win" and it is, "listen" for the others, or "gone". */
export function chances(week) {
  const wins = Object.fromEntries(standings(week).map((one) => [one.id, one.wins]));
  const { foe } = nightOf(week);
  const rest = Object.keys(TEAMS).filter((id) => id !== "harbour");
  if (rest.every((id) => wins.harbour > wins[id] + 1)) return "ours";
  if (rest.every((id) => wins.harbour + 1 > wins[id] + (id === foe ? 0 : 1))) return "win";
  return wins.harbour + 1 >= Math.max(...rest.map((id) => wins[id])) ? "listen" : "gone";
}

/** Everything about The Cup that's kept: the week, how many there have been, who has the mug, and who's had it. */
export const createCup = () => ({ level: "gentle", week: null, turn: 0, holder: null, past: [] });
export const startWeek = (cup) => ({ ...cup, week: createWeek() });
/** The cups are washed and the week's over. */
export function putAway(cup) {
  const { winner } = cup.week;
  const wins = marks(cup.week)[winner].filter(Boolean).length;
  return { ...cup, week: null, turn: cup.turn + 1, holder: winner, past: [...cup.past, { week: cup.turn + 1, winner, wins }].slice(-PAST) };
}

const isTeam = (id) => typeof id === "string" && Object.hasOwn(TEAMS, id);
const isScore = (score) => Array.isArray(score) && score.length === 2 && score.every((n) => Number.isSafeInteger(n) && n >= 0);
const WEATHER = ["clear", "rain", "mist"];
const weatherOf = (weather) => (WEATHER.includes(weather) ? weather : "clear");
function parseWeek(from) {
  if (!Array.isArray(from?.evenings) || from.evenings.length > NIGHTS.length) return null;
  const sound = from.evenings.every((one, i) => isScore(one?.score) && typeof one.won === "boolean" && (one.score[0] === one.score[1] || one.won === one.score[0] > one.score[1])
    && Array.isArray(one.others) && one.others.length === 2 && one.others.every((other, k) => isScore(other?.score) && NIGHTS[i].others[k].includes(other.won)));
  if (!sound) return null;
  const week = { ...createWeek(), evenings: from.evenings.map(({ score, weather, won, others }) => ({ score, weather: weatherOf(weather), won, others: others.map((other) => ({ won: other.won, score: other.score })) })) };
  if (nightOf(week)) return isScore(from.held?.score) && from.held.score[0] === from.held.score[1] ? { ...week, held: { score: from.held.score, weather: weatherOf(from.held.weather) } } : week;
  const top = leaders(week);
  if (top.length === 1 || !top.includes("harbour")) return { ...week, winner: top.includes(from.winner) ? from.winner : top[0] };
  return { ...week, winner: top.includes(from.winner) ? from.winner : null };
}
/** What was saved, with anything missing or damaged put right. A week that doesn't add up is let go, and the mug stays where it is. */
export function parseCup(from, levels) {
  const past = (Array.isArray(from?.past) ? from.past : []).filter((one) => isTeam(one?.winner) && Number.isSafeInteger(one.wins) && one.wins >= 0 && one.wins <= NIGHTS.length && Number.isSafeInteger(one.week) && one.week > 0).slice(-PAST);
  return {
    level: typeof from?.level === "string" && Object.hasOwn(levels, from.level) ? from.level : "gentle",
    week: parseWeek(from?.week),
    turn: Number.isSafeInteger(from?.turn) && from.turn > 0 ? from.turn : 0,
    holder: isTeam(from?.holder) ? from.holder : null,
    past: past.map(({ week, winner, wins }) => ({ week, winner, wins })),
  };
}
/** How it stands, in a line: for the ground, and for Files. */
export function cupLine({ week, holder }) {
  const waiting = week && waitingFor(week);
  if (waiting === "evening") return `Evening ${week.evenings.length + 1} of 5, ${nightOf(week).name.toLowerCase()}.`;
  if (waiting) return { penalties: "Tonight’s penalties.", decider: "Penalties, for the mug.", end: "It’s the last night." }[waiting];
  return holder === "harbour" ? "The mug’s ours. Play another week." : "Five evenings, six teams, one mug.";
}
