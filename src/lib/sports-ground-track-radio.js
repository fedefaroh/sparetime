// Alder Street, describing the races. Everybody who usually talks is out running, so it's the night desk, very quietly.
const LINES = {
  start: ["This is the night desk. Everybody else is out running, so you’ve got me."],
  set: ["They’ve gone quiet at the line.", "Peg’s holding up the lantern."],
  go: ["And they’re away.", "Off they go."],
  clean: ["{who} goes over like it isn’t there."],
  clip: ["Oh, {who} has caught one. Still up.", "{who} and that hurdle have met."],
  bell: ["That’s the bell. One lap."],
  spent: ["{who} is out of breath. I can nearly hear it from here.", "{who} has gone too soon, I think."],
  smooth: ["{who} to {to}, and it never slowed down.", "Oh, that was nice. {who} to {to}."],
  hand: ["{who} gives it to {to}.", "{to} has it."],
  late: ["{to} had to stop and wait for it."],
  lead: ["{who} goes past, and says sorry, I expect.", "{who} is in front now.", "It’s {who}, by not very much."],
  race: ["{who} is home first. I nearly raised my voice.", "It’s {who}. Somebody at the rail has dropped their tea.", "{who}, at the line. Well done, everybody, really."],
};
const TRAITS = { Ines: "Ines keeps the north light. She knows about going round and round.", Finlay: "Finlay’s gone already. He always has.", Ivo: "I could set the clock by Ivo. We do.", Maud: "Maud was up the mast this afternoon. That’s two hundred and forty feet.", Clement: "That’s Clement, who reads you the farm prices.", Dot: "Dot’s counting. You can see her lips move.", Joan: "Joan was off before the lantern moved, or it looked like it.", Eli: "Eli takes three steps between each. Never two, never four." };
const ABOUT = [
  "There’s a grey cat by the line. We had a notice out about it. It isn’t lost.",
  "Peg started these races before there was a lantern. She just used to nod.",
  "If you hear a click, that’s only me, putting the kettle on.",
];
const WEATHER = { clear: "It’s clear up here. I can see all your windows.", rain: "It’s raining on the mast, so I expect it’s raining on them.", mist: "I can’t see the ground from here for the mist. I can see the lamps." };
const PULL = { race: 6, bell: 5, smooth: 4, late: 4, clip: 4, go: 5, hand: 3, spent: 3, lead: 3, set: 2, clean: 1, start: 6 };
export function createRadio(random = Math.random) {
  let [until, weight, last, first] = [0, 0, "", null];
  const used = {};
  const told = new Set();
  const pick = (what) => { const list = LINES[what]; used[what] = ((used[what] ?? Math.floor(random() * list.length)) + 1) % list.length; return list[used[what]]; };
  return (events, now, g, evening) => {
    const list = [...events];
    if (last === "" ) list.push({ what: "start", who: g.me });
    if (g.state === "run" && g.time > 3) { const lead = g.runners.filter((r) => r.on && !r.wait).sort((a, b) => b.d - a.d)[0]; const key = g.race.id === "relay" ? lead.team : lead; if (first !== null && key !== first) list.push({ what: "lead", who: lead }); first = key; } else first = null;
    let best = null;
    for (const e of list) if (e.what in PULL && (!best || PULL[e.what] >= PULL[best.what])) best = e;
    const quiet = g.state === "run" && g.race.id !== "hurdles" && now > until + 5;
    if (!best && quiet) { const r = g.runners.find((o) => o.on && !o.wait && !told.has(o.who.name)); if (!told.has("sky") && g.at === 1) { told.add("sky"); best = { what: "line", words: WEATHER[evening] }; } else if (r) best = { what: "about", who: r }; else { const words = ABOUT.find((o) => !told.has(o)); if (words) { told.add(words); best = { what: "line", words }; } } }
    if (!best || (now < until && (PULL[best.what] ?? 0) <= weight)) return null;
    weight = PULL[best.what] ?? 0;
    if (best.what === "about") told.add(best.who.who.name);
    const words = (best.what === "line" ? best.words : best.what === "about" ? TRAITS[best.who.who.name] : pick(best.what)).replaceAll("{who}", best.who?.who.name ?? "").replaceAll("{to}", best.to?.who.name ?? "");
    until = now + 1.2 + words.length * 0.03;
    if (words === last) return null;
    last = words;
    return words;
  };
}
