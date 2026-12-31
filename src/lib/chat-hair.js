// Hair for the person in Sparetime Chat: what's behind the head, and what's in front of it. No React.
import { HAIRS, flat } from "./chat-pen.js";

const { sin, cos, abs, max, floor, PI } = Math;
export const HAIR = [
  ["short", "Short"], ["crop", "Cropped"], ["pixie", "Pixie"], ["part", "Side part"], ["quiff", "Quiff"], ["messy", "Messy"], ["buzz", "Buzzed"], ["none", "None"],
  ["bob", "Bob"], ["long", "Long"], ["fringe", "Long, fringe"], ["waves", "Waves"], ["longcurls", "Long curls"], ["locs", "Locs"], ["half", "Half up"], ["braids", "Braids"],
  ["bun", "Bun"], ["topknot", "Topknot"], ["pony", "Ponytail"], ["pigtails", "Pigtails"], ["curls", "Curls"], ["round", "Afro"], ["flattop", "Flat top"], ["mohawk", "Mohawk"],
];
// The face's opening in the hair (how wide, how tall, its middle), and how far down it comes at the sides.
const CUT = { short: [11.8, 15, -69, -74], crop: [13.6, 16.4, -71, -79], pixie: [12.2, 14.6, -67.6, -69], part: [13, 15.6, -69.4, -76], quiff: [13.4, 16, -70.4, -78], messy: [12.2, 14.4, -68, -74], buzz: [14, 16.8, -72, -80], bob: [12.5, 14.4, -65.4, -57], long: [12, 16, -68, -60], fringe: [12.4, 14, -65, -58], waves: [12.4, 15.6, -67.6, -60], longcurls: [12, 14.6, -67, -62], locs: [12.8, 15.6, -68.4, -66], half: [12.8, 16.2, -69, -62], braids: [12.8, 16, -69, -64], bun: [13, 16.5, -70, -76], topknot: [13.4, 16.4, -70.6, -77], pony: [13, 16.2, -69.8, -75], pigtails: [12.8, 15.4, -68.4, -72], curls: [12, 14, -67, -78], round: [12, 14.5, -68, -78], flattop: [13.2, 15.6, -70, -77], mohawk: [14, 16.8, -72, -80] };
/** Hair that still hangs down under a hat. The rest is tucked away, all but its edge. */
const HANGS = new Set(["bob", "long", "fringe", "waves", "longcurls", "locs", "half", "braids", "pigtails"]);

const tones = (look) => { const v = flat(look.hairShade, HAIRS); return [v, (x, y) => v + (floor(x * 0.8 + abs(y) * 0.25 + 90) % 4 ? 0 : 0.08) + (x < -5 && y < -86 ? 0.06 : 0)]; };

export function hairBehind(p, look, covered) {
  const { hair: id } = look, [v, strand] = tones(look); if (id === "none" || (covered && !HANGS.has(id))) return;
  if (["long", "fringe", "half", "braids"].includes(id)) { p.each(0, -70, 20, 24, strand); if (id !== "braids") p.shape([[-20, -72], [20, -72], [21, -38], [13, -34], [-13, -34], [-21, -38]], strand); }
  if (id === "waves") { p.each(0, -71, 21, 24, strand); for (const s of [-1, 1]) for (let i = 0; i < 6; i += 1) p.el(s * (17 + (i % 2) * 3), -68 + i * 6.4, 6.4, 5.4, v + (i % 2 ? 0.05 : 0)); p.shape([[-15, -70], [15, -70], [14, -34], [-14, -34]], strand); }
  if (id === "longcurls") { p.each(0, -73, 21, 21, () => v); for (const s of [-1, 1]) for (let i = 0; i < 12; i += 1) p.el(s * (15 + ((i * 5) % 9)), -84 + i * 4.4, 5, 4.6, v + (i % 3 ? 0 : 0.07)); p.shape([[-14, -70], [14, -70], [15, -36], [-15, -36]], v); }
  if (id === "locs") { p.each(0, -74, 18, 20, strand); for (let i = -4; i <= 4; i += 1) p.limb(i * 4.6, -76, i * 5.2, -38 + abs(i) * 1.4 + (i % 2 ? 3 : 0), 2.2, 1.8, (x, y) => v + (floor(y / 2.4 + 80) % 2 ? 0.07 : 0)); }
  if (id === "bob") p.each(0, -72, 20, 21, (x, y) => (y > -58 ? null : strand(x, y)));
  if (id === "round") p.each(0, -80, 26, 24, (x, y) => v + ((floor(x / 2 + 60) * 7 + floor(y / 2 + 60) * 5) % 6 ? 0 : 0.1));
  if (id === "bun" || (id === "half" && !covered)) p.el(0, -99, id === "bun" ? 7 : 5, id === "bun" ? 6.5 : 5, v); if (id === "topknot") { p.el(0, -98, 4.6, 5.4, v); p.line(-3, -94, 3, -94, 0.9, 0.7); }
  if (id === "curls") for (let i = 0; i < 9; i += 1) { const e = PI + (i / 8) * PI; p.el(cos(e) * 17, -74 + sin(e) * 18, 6, 6, v); }
  if (id === "pony") { p.limb(9, -92, 23, -84, 4.4, 5.6, strand); p.limb(23, -84, 25, -58, 5.6, 2.2, strand); p.dot(10, -92, 2.4, v > 0.5 ? 0.2 : 0.85); }
  if (id === "pigtails") for (const s of [-1, 1]) { p.el(s * 22, -66, 6.5, 11, v); p.dot(s * 17.4, -74, 2.2, v > 0.5 ? 0.2 : 0.85); }
}

export function hairInFront(p, look, covered) {
  const id = covered && !HANGS.has(look.hair) && look.hair !== "none" && look.hair !== "buzz" ? "short" : look.hair, [v, strand] = tones(look); if (id === "none") return;
  const [rx, ry, cy, reach] = CUT[id], close = id === "crop" || id === "buzz" || id === "mohawk";
  p.each(0, -75.5, 16.2, 18.4, (x, y, dx, dy) => { if ((x / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 || y > reach) return null; if (id === "mohawk" || id === "buzz") return dx * dx + dy * dy > 0.99 ? null : v + (check3(x, y) ? 0.1 : 0); return close && dx * dx + dy * dy > 0.98 ? v : strand(x, y); });
  if (id === "short") p.shape([[-12, -90], [9, -92], [12, -81], [-2, -84], [-12, -78]], strand);
  if (id === "pixie") { p.shape([[-13, -90], [10, -92], [14, -78], [6, -82], [-8, -76], [-14, -72]], strand); p.shape([[13, -78], [15, -66], [12, -68]], strand); }
  if (id === "part") { p.shape([[-7, -93], [12, -91], [15, -78], [4, -84], [-6, -88]], strand); p.shape([[-7, -93], [-15, -86], [-15, -76], [-9, -86]], strand); p.line(-7, -93, -6, -87, max(0.04, v - 0.14), 0.4); }
  if (id === "quiff") { p.el(-1, -93, 13, 6.4, v); p.shape([[-13, -88], [-10, -99], [6, -101], [14, -94], [13, -86], [2, -89]], strand); }
  if (id === "messy") for (let i = 0; i < 8; i += 1) { const x = -14 + i * 4; p.shape([[x - 3.4, -84], [x + 3.4, -84], [x * 0.92 + (i % 2 ? 3 : -3), -98 + abs(i - 3.5) * 2.2]], strand); p.shape([[x - 2.6, -86], [x + 2.6, -86], [x + (i % 2 ? 1 : -1), -78 - (i % 3)]], strand); }
  if (id === "curls") for (let i = 0; i < 6; i += 1) p.el(-12 + i * 4.8, -88 + abs(i - 2.5) * 1.2, 4.2, 4, v);
  if (id === "longcurls") for (let i = 0; i < 7; i += 1) p.el(-13.5 + i * 4.5, -87 + abs(i - 3) * 1.8, 4.4, 4.2, v + (i % 2 ? 0.05 : 0));
  if (["long", "waves", "half", "braids"].includes(id)) { p.shape([[0, -93], [-15, -84], [-15, -74], [-3, -88]], strand); p.shape([[0, -93], [15, -84], [15, -74], [2, -88]], strand); }
  if (id === "flattop" && !covered) p.shape([[-15, -84], [-16, -101], [16, -101], [15, -84]], (x, y) => v + ((floor(x / 1.6 + 60) * 3 + floor(y / 1.6 + 90) * 5) % 7 ? 0 : 0.09));
  if (id === "mohawk" && !covered) for (let i = 0; i < 5; i += 1) p.shape([[-5, -84 - i], [5, -84 - i], [3 - i * 1.6, -106 + i * 1.5]], strand);
  if (id === "braids") for (const s of [-1, 1]) for (let i = 0; i < 9; i += 1) p.el(s * (15.4 + (i % 2) * 1.8), -60 + i * 3.8, 3.2, 2.9, v + (i % 2 ? 0.08 : 0));
  if (id === "topknot" || id === "pony" || id === "bun") for (const x of [-8, -3, 3, 8]) p.line(x, -91 + abs(x) * 0.3, x * 1.2, -85.5, max(0.04, v - 0.08), 0.35);
}
const check3 = (x, y) => (floor(x / 1.7 + 60) + floor(y / 1.7 + 90)) % 2;
