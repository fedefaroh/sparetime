// Alder Street, the station on the hill, describing it as it goes. It keeps quiet while the ball's on its way in, like everybody else.
const LINES = {
  up: ["{who} next.", "Here’s {who}.", "{who} walks up, and knocks the mud off."],
  looking: ["Strike. {who} let it go by.", "That was over the plate."], miss: ["{who} swings, and there’s nothing there.", "A big swing from {who}, and a small breeze."],
  foul: ["Off into the nettles. Somebody’ll find it.", "Foul. A child’s gone after it."], ball: ["Wide of the chalk.", "{who} leaves that one alone."],
  hit: ["{who} gets hold of it…", "That’s off the bat, and it’s going…", "{who} hits it…"],
  field: ["{who} has it.", "Picked up by {who}."], caught: ["{by} is under it… and has it.", "Caught! {by}, with both hands."], force: ["{by} has it, with a foot on the base. {who}’s out.", "It got there first. {who} is out."],
  tag: ["{by} gets a hand to {who}, and that’s out."], back: ["{who} had left too soon, and couldn’t get back."], strikeout: ["Three strikes, and {who} walks back to the bales."], walk: ["Four wide ones. {who} strolls to first."],
  steal: ["{who} is leaning. Watch {who}."], homer: ["It’s over the hay! Somewhere out there, a sheep has a baseball.", "Over the bales, and still going! {who} needn’t run, but does."], over2: ["One bounce, and into the long grass. Two bases for that."],
  run: ["{who} is home, and that’s one more.", "Across the plate comes {who}."], change: ["And they change round. Tea’s on the trailer."], extra: ["Nobody’s in front, so on they go. Somebody starts on second, or we’d be here till milking."],
};
const TRAITS = { Ines: "Ines has a light to keep, and will be off as soon as this is over.", Wen: "Wen mends boats. Slow feet, but nothing gets through those hands.", Eli: "Eli saves seeds in old tins, and never hurries.", Joan: "Joan was up at two with the baby, and at four.", Finlay: "Finlay is home from sea, and hits it as if to send it back there.", Una: "Una has very thick glasses, and says you can hear where it is.", Bill: "Bill left the accordion with the baby. Or the other way round.", Peg: "Peg holds the Friday dance. You can see it in the feet.", Hal: "Hal keeps bees, and hasn’t heard a word of this.", Jack: "Jack works iron. They’ve all taken three steps back.", Nell: "It’s Nell’s field, and forty cows are watching.", Amos: "Amos grinds flour. It comes off in a little cloud.", Ivor: "Ivor teaches the whole school, and half of it is on the bales.", Ruth: "The Reverend Ruth, who has a sermon to finish." };
const PULL = { homer: 6, run: 5, extra: 5, caught: 4, force: 4, tag: 4, back: 4, strikeout: 4, over2: 4, change: 4, walk: 3, steal: 2, miss: 2, looking: 2, foul: 2, hit: 3, ball: 1, field: 1, up: 0 };
export function createRadio(random = Math.random) {
  let [until, weight, last] = [0, 0, ""];
  const used = {};
  const told = new Set();
  const pick = (what) => { const list = LINES[what]; used[what] = ((used[what] ?? Math.floor(random() * list.length)) + 1) % list.length; return list[used[what]]; };
  return (events, now) => {
    let best = null;
    for (const e of events) if (e.what in PULL && (!best || PULL[e.what] >= PULL[best.what])) best = e;
    if (!best || (now < until && PULL[best.what] <= weight)) return null;
    const { what, who, by } = best;
    weight = PULL[what];
    let words = pick(what);
    if (what === "up" && !told.has(who.name)) { told.add(who.name); words = TRAITS[who.name]; }
    if (what === "run" && best.homer) return null;
    words = words.replaceAll("{who}", who?.name ?? "").replaceAll("{by}", by?.name ?? "");
    until = now + 0.8 + words.length * 0.024;
    if (words === last) return null;
    last = words;
    return words;
  };
}
