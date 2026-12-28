// Alder Street, the station on the hill, describing the match as it goes. It says one thing at a time and never talks over a goal.
const LINES = {
  kickoff: ["{who} gets it moving.", "{who}, to start us off.", "And {who} taps it off the spot."],
  pass: ["{to} to {who}.", "{who} has it.", "On to {who}.", "{to} finds {who}.", "{who}, with a bit of room."],
  take: ["{who} picks it up.", "That’s run to {who}.", "{who} read that one."],
  steal: ["{who} takes it off {to}.", "Neatly done by {who}. {to} looks round for it.", "{who} goes in, and comes out with it."],
  shot: ["{who} shoots!", "{who} has a go!", "Here’s {who}!"],
  save: ["{who} saves it!", "Good hands, {who}.", "{who} was there."],
  gather: ["{who} has it, and takes a breath."],
  post: ["Off the post! You could hear that from here."],
  over: ["Over the bar, and into the dark.", "Too high. Somebody will find it in the morning."],
};
const GOALS = [["It’s in! {who} scores for Harbour!", "{who}! That’s a goal, and they’ll have heard it at the lighthouse!", "Goal to Harbour. {who} is running towards the clubhouse."], ["{who} scores. Hill Farms have a goal.", "It’s in, and it’s {who}, for the farms.", "Goal to Hill Farms. {who} hardly looks surprised."]];
const TRAITS = {
  Ines: "Ines keeps the north light. Forty-one steps, every night.", Wen: "Wen mends boats down at the harbour. Patient work.", Eli: "Eli saves seeds in old tins, and never wastes a pass.", Joan: "Joan has a new baby at home. This is the rest.", Finlay: "Finlay is home from sea this week.",
  Hal: "Hal keeps bees. Never hears the door, or the whistle.", Jack: "Jack was at the forge until six.", Peg: "Peg holds the Friday dance. You can tell.", Amos: "Amos carries flour all day, and still runs like that.", Nell: "Nell milked forty cows before breakfast.",
};
const PULL = { goal: 5, half: 5, over_: 5, save: 3, post: 3, over: 3, shot: 3, steal: 2, kickoff: 2, take: 1, gather: 1, pass: 0 };
export function createRadio(random = Math.random) {
  let [until, weight, last, quiet] = [0, 0, "", 0];
  const used = {};
  const told = new Set();
  const pick = (list, key) => { used[key] = ((used[key] ?? Math.floor(random() * list.length)) + 1) % list.length; return list[used[key]]; };
  /** What to say now, given what has just happened and the time in seconds, or null to leave the last thing up. */
  return (events, now) => {
    let best = null;
    for (const e of events) if (e.what !== "half" && !(e.what === "over" && !e.who) && (!best || PULL[e.what] >= PULL[best.what])) best = e;
    if (best && (now >= until || PULL[best.what] > weight)) {
      const { what, who, to } = best;
      weight = PULL[what];
      quiet = now;
      let words;
      if (what === "goal") words = who.team === to ? pick(GOALS[to], `goal${to}`) : "Off {who}, and into the wrong net. Oh dear.";
      else if (weight < 2 && !told.has(who.who.name) && random() < 0.3) { told.add(who.who.name); words = TRAITS[who.who.name]; weight = 1; }
      else words = pick(LINES[what], what);
      words = words.replaceAll("{who}", who?.who.name).replaceAll("{to}", to?.who?.name ?? "");
      if (words.startsWith(" to ")) words = `${who.who.name} has it.`;
      until = now + 1.1 + words.length * 0.028;
      if (words !== last) { last = words; return words; }
    }
    return null;
  };
}
