// How to play High Street, in six pictures. Each is a piece of the real town, set out to show one thing. No React.
import { HIGH, WIDE, chimneys, drawPeople, drawTown, spot } from "./high-street-draw.js";
import { FAR, FLOOR, PITCH, STALL, TUNE, createGame } from "./high-street-rules.js";
import { indexOf } from "./high-street-talk.js";
import { Light } from "./night-drive-light.js";

export const SHOWN = [300, 168];
/** Part of the town, with its middle at x, y. */
function piece(shops, x, y, { day = 0.15, people = [], ways = [], size = SHOWN, ...rest } = {}) {
  const g = createGame({ seats: [{ name: "Finlay" }, { name: "Joan" }, { name: "Amos" }, { name: "Peg" }] });
  for (const [id, owner, level] of shops) g.shops[id] = { owner, level };
  const town = drawTown(g, day, "clear", rest.shut);
  drawPeople(town, { people: people.map(([seat, id, turn = false]) => ({ seat, name: g.seats[seat].name, far: indexOf(id), moving: false, turn, out: false })), ways: ways.map(([label, id]) => ({ at: indexOf(id), label, on: false })), time: 0, day, calm: true, smoke: chimneys(g), tags: (rest.tags ?? []).map(([id, words]) => ({ x: spot(indexOf(id)).x, y: spot(indexOf(id)).y - 74, words, age: 0.3 })), coming: rest.coming ?? null, down: Boolean(rest.down) });
  const [w, h] = size;
  const [left, top] = [Math.round(Math.max(0, Math.min(WIDE - w, x - w / 2))), Math.round(Math.max(0, Math.min(HIGH - h, y - h / 2)))];
  const p = new Light(w, h);
  for (let row = 0; row < h; row += 1) p.level.set(town.level.subarray((top + row) * WIDE + left, (top + row) * WIDE + left + w), row * w);
  return p;
}
const xOf = (id) => spot(indexOf(id)).x;

/** Drawn when it's looked at, since each is a whole town. */
export const LESSONS = (mode) => [
  { title: "Roll, then choose", words: "Walk one of your dice, the other, or both. The places you can reach light up with their numbers, and you’re told what each would mean before you go. Press one, or take hold of yourself and walk there.", see: "A person by the barber’s, with three places along the street lit up and numbered.", draw: () => piece([["honey", 1, 1]], xOf("iron") - 22, 90, { people: [[0, "barber", true]], ways: [["1", "honey"], ["3", "yard"], ["4", "bakery"]] }) },
  { title: "Open a shop, and people pay you", words: "You get one job a turn. Open the shop you’ve stopped at, do up one you have, or offer to buy the one you’re in. Anybody who stops at yours after that pays you.", see: "Joan stopping at your music shop and paying $13.", draw: () => piece([["music", 0, 2]], xOf("music"), 245, { people: [[1, "music"]], tags: [["music", "+$13"]] }) },
  { title: "Two in a row is better", words: "Shops next door to each other charge half as much again when they belong to the same person. The striped cloth is yours, and everybody has their own.", see: "Three shops in a row with the same striped cloth, and lamps strung between them.", draw: () => piece([["flowers", 0, 2], ["sweets", 0, 1], ["pets", 0, 3]], xOf("sweets"), 90, { day: 0.62, people: [[0, "sweets", true]] }) },
  { title: "Both ends of town pay", words: `Pass the clock at one end or the bus stop at the other, and you collect $${TUNE.wage} and what’s in all your tills.${mode === "last" ? " From Tuesday they take rates as well, and the rates keep going up." : ""}`, see: "Somebody passing the town clock and collecting $24.", draw: () => piece([["barber", 0, 1], ["regal", 2, 1]], 100, 160, { people: [[0, "clock", true]], tags: [["clock", "+$24"]] }) },
  { title: "Not everywhere’s a shop", words: "At the crossing you miss your next turn, once. The builder’s yard, the bus, the letting office, the market, the station, the green and the noticeboard all do something for you. Press any place in the picture to read about it.", see: "The crossing with its gates down and a train coming through.", draw: () => piece([["cheese", 3, 1], ["wash", 2, 1], ["hats", 1, 2], ["inn", 0, 2]], xOf("crossing") + 32, 235, { people: [[0, "crossing", true]], coming: 0.8, down: true }) },
  mode === "last"
    ? { title: "Be the last one standing", words: `End a turn with nothing and you’ve one more to put it right. Two running, or $${-FLOOR} on the slate, and you’re out, and your shops are to let. It goes on until there’s one of you left.`, see: "The street at night with one shop still lit.", draw: () => piece([["tea", 0, 3], ["clocks", 1, 2], ["regal", 2, 2], ["chemist", 3, 1]], xOf("tea"), 245, { day: 1, shut: (id) => id !== "tea", people: [[0, "tea"]] }) }
    : { title: "At nine, count up", words: "It’s your money, and what each shop cost to open. What you spent doing them up has gone, so do it early. If you can’t pay, it goes on the slate, and nobody’s ever turned out.", see: "The street at night with the shutters down, and the best shops still lit.", draw: () => piece([["tea", 0, 3], ["clocks", 0, 2], ["regal", 2, 2], ["chemist", 3, 1]], xOf("tea"), 245, { day: 1, shut: (id) => id === "regal" || id === "chemist", people: [[0, "tea"]] }) },
];

/** The two bills outside, one for each way of playing: the street at nine with everybody still open, and the same hour with one light left. */
export const BILL = [180, 64];
const SHOPS = [["barber", 0, 3], ["honey", 1, 2], ["iron", 2, 1], ["regal", 2, 2], ["tea", 0, 3], ["clocks", 1, 2], ["chemist", 3, 1]];
export const drawBill = (mode) => (mode === "last" ? piece(SHOPS, xOf("tea") + 34, 252, { size: BILL, day: 1, shut: (id) => id !== "tea", people: [[0, "tea"]] }) : piece(SHOPS, 90, 104, { size: BILL, day: 0.98 }));
/** Somebody stopped at one of the places that aren't shops, and what it gives them where that's always the same. */
export const STOPPED = [168, 118];
const GIVES = { clock: TUNE.wage, bus: TUNE.wage, green: STALL, market: PITCH * 3 };
export const drawStop = (id) => piece([["barber", 0, 2], ["bakery", 0, 1], ["pets", 0, 2], ["toys", 0, 1], ["tailor", 0, 2], ["photos", 2, 1], ["chemist", 0, 2], ["books", 1, 1], ["hats", 0, 3], ["inn", 1, 2], ["chips", 0, 1], ["bikes", 2, 2]], xOf(id), id === "clock" ? 190 : id === "bus" ? 215 : indexOf(id) < FAR ? 96 : 246, { size: STOPPED, people: [[0, id, true]], tags: GIVES[id] ? [[id, `+$${GIVES[id]}`]] : [], ...(id === "crossing" ? { coming: 0.8, down: true } : {}) });
