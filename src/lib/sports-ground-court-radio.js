// Alder Street, the station on the hill, describing the basketball as it goes. It keeps quiet while a shot's in the air, like everybody else.
const LINES = {
  start: ["{who} brings it up.", "{who}, to start us off."],
  pass: ["{to} to {who}.", "On to {who}.", "{to} finds {who}.", "{who}, with a bit of room."],
  loose: ["{who} picks it up off the floor.", "Loose, and it’s {who} who gets there."],
  cut: ["{who} saw that pass coming.", "{who} reaches in, and it never gets there."],
  steal: ["{who} takes it off {to}.", "Neatly done by {who}. {to} looks round for it."],
  layup: ["{who} goes all the way in…", "{who}, up to the hoop…"], shot: ["{who} goes up…", "{who}, from there…"], three: ["{who}, from a long way out…", "That’s a long one from {who}…"],
  block: ["{who} gets a hand to it!", "No, says {who}!"],
  rim: ["Off the rim! Who wants it?", "It rattles, and stays out."],
  rebound: ["{who} comes down with it.", "Up goes {who}, and that’s {who}’s now."],
  golden: ["Level. So it’s the next basket. Nobody on the wall is drinking their tea."],
};
const CHAIN = ["{who}, and you heard the chain. {n} to Harbour.", "In! {who} scores for Harbour.", "{n} more to Harbour, and it’s {who}."];
const STRING = ["{who} scores. {n} to Town.", "In it goes, through what’s left of the net. {who}, for Town.", "Town have {n} more, and it’s {who}."];
const TRAITS = {
  Eli: "Eli saves seeds in old tins, and never wastes a pass.", Joan: "Joan was up at two with the baby, and at four. You’d never know.", Finlay: "Finlay is home from sea. All that rope. Look how high.",
  Vera: "Vera mends every clock in Town. You don’t get one past Vera late.", Otto: "Otto was up at three for the bread. It tells, later on.", Sid: "Sid has cut most of the hair on that wall. Steady hands.",
};
const PULL = { basket: 5, golden: 5, block: 4, steal: 3, three: 2, shot: 2, layup: 2, rim: 2, cut: 2, rebound: 1, start: 2, loose: 1, pass: 0 };
export function createRadio(random = Math.random) {
  let [until, weight, last] = [0, 0, ""];
  const used = {};
  const told = new Set();
  const pick = (list, key) => { used[key] = ((used[key] ?? Math.floor(random() * list.length)) + 1) % list.length; return list[used[key]]; };
  /** What to say now, given what has just happened and the time in seconds, or null to leave the last thing up. */
  return (events, now) => {
    let best = null;
    for (const e of events) if (e.what in PULL && (!best || PULL[e.what] >= PULL[best.what])) best = e;
    if (!best || (now < until && PULL[best.what] <= weight)) return null;
    const { what, who, to } = best;
    weight = PULL[what];
    let words;
    if (what === "basket") words = pick(who.team ? STRING : CHAIN, `basket${who.team}`).replace("{n}", to === 3 ? "three" : "two");
    else if (weight < 2 && !told.has(who.who.name) && random() < 0.35) { told.add(who.who.name); words = TRAITS[who.who.name]; }
    else words = pick(LINES[what], what);
    if (words.includes("{to}") && !to?.who) words = "{who} has it.";
    words = words.replaceAll("{who}", who?.who.name ?? "").replaceAll("{to}", to?.who?.name ?? "");
    words = words.replace(/(^|[.!?] )([a-z])/g, (all, before, letter) => before + letter.toUpperCase());
    until = now + 1 + words.length * 0.026;
    if (words === last) return null;
    last = words;
    return words;
  };
}
