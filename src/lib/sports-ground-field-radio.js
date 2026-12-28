// Alder Street, the station on the hill, describing the football as it goes. It keeps quiet while a throw's in the air, like everybody else.
const LINES = {
  start: ["{who} looks along the line, and claps twice.", "{who} has it, and everybody shuffles into place."],
  hand: ["{to} hands it to {who}.", "{who} takes it, and looks for a gap."],
  throw: ["{who} lets it go…", "{who}, for {to}…", "Up it goes, from {who}…"],
  catch: ["{who} has it!", "Into {who}’s hands.", "{who} pulls it out of the dark."],
  miss: ["Nobody home. It bounces off towards the runway.", "Just past {who}."],
  knock: ["{who} gets a hand to it!", "No, says {who}."],
  stolen: ["{who} takes it out of the air! That was never meant for {who}."],
  dodge: ["{who} isn’t where {to} thought.", "{to} gets a handful of nothing."],
  through: ["{who} goes straight through {to}!", "{to} bounces off {who}."],
  tackle: ["{who} brings {to} down.", "{to} meets {who}, and sits down.", "{who} wraps up {to}."],
  out: ["{who} runs out of field."],
  line: ["Over the chalk! Four more tries.", "They’ve made it. Somebody go and move the stick."],
  over: ["Four tries, and no further. {who} walks out to have a go."],
  kick: ["{who} has a look at the sock, and kicks…"],
  good: ["Over the bar! It’ll be in the long grass by the hangars.", "Good, all the way."],
  wide: ["No good. The wind had other ideas.", "Not this time."],
  golden: ["Level. So whoever scores next. The tower’s turned its radio up."],
};
const MAIL = "That’s the mail, low over the posts. Birdie’s here, so who’s flying it?";
const TOUCH = [["{who} is over the line! They’ll have seen that from the lighthouse.", "Touchdown, Harbour! {who} doesn’t seem to know what to do with the ball now.", "{who}, all the way! Six to Harbour."], ["{who} is over. Six to the Airfield.", "Touchdown, the Airfield. {who} gives the runway a wave."]];
const TRAITS = {
  Eli: "Eli saves seeds in old tins, and never wastes a throw.", Wen: "Wen mends boats. You try moving Wen.", Joan: "Joan was up at two with the baby, and at four. You’d never know.", Ines: "Ines keeps the north light. Forty-one steps, every night. Good knees.", Finlay: "Finlay is home from sea, and still going.",
  Tam: "Tam watches an empty sky for a living. Doesn’t miss much.", Otis: "Otis has had the same engine in pieces since the spring.", Lou: "Lou drives the fuel lorry. Same principle.", Bea: "Bea lit the runway before coming out. Just in case.", Birdie: "Birdie flew the mail in this morning, through all that.",
};
const PULL = { mail: 7, touchdown: 6, golden: 6, stolen: 5, good: 4, wide: 4, knock: 3, catch: 3, miss: 3, tackle: 3, out: 3, through: 2, dodge: 2, throw: 2, kick: 2, hand: 1, line: 4, over: 4, start: 1 };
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
    if (what === "mail") words = MAIL;
    else if (what === "touchdown") words = pick(TOUCH[who.team], `touch${who.team}`);
    else if (["start", "tackle", "hand"].includes(what) && !told.has(who.who.name) && random() < 0.35) { told.add(who.who.name); words = TRAITS[who.who.name]; }
    else words = pick(LINES[what], what);
    if (words.includes("{to}") && !to?.who) words = "{who} has it.";
    words = words.replaceAll("{who}", who?.who.name ?? "").replaceAll("{to}", to?.who?.name ?? "");
    until = now + 1 + words.length * 0.026;
    if (words === last) return null;
    last = words;
    return words;
  };
}
