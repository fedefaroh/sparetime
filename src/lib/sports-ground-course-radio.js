// Alder Street, the station on the hill, describing the golf. Very quietly, because it's golf.
const LINES = {
  hit: ["{who} swings…", "Away it goes, from {who}…", "{who} sends it off into the dusk…"],
  putt: ["{who} rolls it…", "{who}, very gently…"],
  tree: ["Into the leaves. You can hear it coming down.", "That’s found a tree. An owl looks round."],
  wall: ["Off the old wall! It’s been there two hundred years, and it’s never missed one."],
  water: ["Oh dear. That’s in the pond. The ducks have moved over."],
  out: ["That’s gone into the woods. Somebody will find it in the spring."],
  holed: ["In! {who} looks as surprised as anybody."],
  given: ["Near enough. Nobody’s going to make you tap that in.", "That’s good. Pick it up."],
  green: ["Down on the green, and it stays there.", "Oh, that’s nice. On the green."],
  sand: ["In the sand. {who} goes to find the rake."],
  worry: ["The humming’s stopped. This must be a hard one."],
  golden: ["Level after six. So out we go again, and whoever wins the next hole has it."],
  won: ["Harbour’s hole.", "That one’s Harbour’s. Everybody walks on."],
  lost: ["The Forest’s hole.", "The Forest take it. Everybody walks on."],
  halved: ["Halved. Nobody minds."],
  fox: ["Hold on. A fox has picked up a ball… and put it straight back. Very polite."],
};
const TRAITS = { Ines: "Ines keeps the north light. Forty-one steps, every night. This is a day off.", Finlay: "Finlay once hit one off the harbour wall. It’s still going.", Rowan: "Rowan knows that tree by name.", Edie: "Edie’s humming. That’s a good sign." };
const PULL = { fox: 9, golden: 8, settled: 7, hole: 6, holed: 6, water: 5, out: 5, given: 4, wall: 4, tree: 4, rest: 3, worry: 3, hit: 2, putt: 2, turn: 1 };
export function createRadio(random = Math.random) {
  let [until, weight, last] = [0, 0, ""];
  const used = {};
  const told = new Set();
  const pick = (key) => { const list = LINES[key]; used[key] = ((used[key] ?? Math.floor(random() * list.length)) + 1) % list.length; return list[used[key]]; };
  /** What to say now, given what has just happened, the time in seconds and the match, or null to leave the last thing up. */
  return (events, now, g) => {
    let best = null;
    for (const e of events) if (e.what in PULL && (!best || PULL[e.what] >= PULL[best.what])) best = e;
    if (!best || (now < until && PULL[best.what] <= weight)) return null;
    const { what, who } = best;
    let words;
    if (what === "hole") words = `${g.hole.name}. ${g.hole.says}`;
    else if (what === "settled") { const c = g.card.at(-1); words = c.won !== null && c.shots[0] === c.shots[1] ? (c.won ? "Harbour would need another, so it’s the Forest’s hole." : "The Forest would need another, so it’s Harbour’s hole.") : pick(best.won === null ? "halved" : best.won ? "lost" : "won"); }
    else if (what === "rest") { if (best.on !== "green" && best.on !== "sand") return null; words = pick(best.on); }
    else if (what === "turn") { if (told.has(who.name) || random() > 0.5) return null; told.add(who.name); words = TRAITS[who.name]; }
    else words = what === "worry" && who.name !== "Edie" ? "Rowan has a look at it from the other side." : pick(what);
    weight = PULL[what];
    words = words.replaceAll("{who}", who?.name ?? "");
    until = now + 1.2 + words.length * 0.03 + (what === "fox" ? 1.5 : 0);
    if (words === last) return null;
    last = words;
    return words;
  };
}
