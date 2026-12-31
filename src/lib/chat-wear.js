// What the person in Sparetime Chat wears, and their arms, since a sleeve belongs to what it's sewn to. No React.
import { CLOTH, INK, check, flat } from "./chat-pen.js";

const { abs, hypot, max, min, floor } = Math;
export const WEAR = [
  ["jumper", "Jumper"], ["roll", "Roll neck"], ["cardigan", "Cardigan"], ["hood", "Hoodie"], ["stripes", "Stripes"], ["argyle", "Knitted vest"], ["tee", "T-shirt"], ["polo", "Polo"],
  ["shirt", "Shirt"], ["checked", "Checked shirt"], ["blouse", "Blouse"], ["straps", "Sundress"], ["frock", "Tea dress"], ["waist", "Waistcoat"], ["suit", "Suit"], ["bib", "Dungarees"],
  ["coat", "Coat"], ["denim", "Denim jacket"], ["bomber", "Bomber"], ["puffer", "Puffer"], ["oilskin", "Raincoat"], ["sailor", "Sailor top"], ["poncho", "Poncho"], ["gown", "Dressing gown"],
];
const SHORT = new Set(["tee", "polo", "frock"]), BARE = new Set(["straps"]);
const pattern = (v, how, x, y) => {
  if (how === "stripes") return floor((y + 200) / 5.5) % 2 ? v : v > 0.5 ? v - 0.34 : v + 0.44;
  if (how === "jumper" || how === "roll" || how === "cardigan") return v + (floor(x / 1.7 + 100) % 2 ? (floor(y / 1.7 + 100) % 2 ? 0.03 : 0) : -0.03);
  if (how === "checked") return v + (floor(x / 5 + 100) % 2 ? 0.14 : 0) + (floor(y / 5 + 100) % 2 ? -0.12 : 0);
  if (how === "puffer") return v + ((y + 200) % 8 < 1.1 ? -0.16 : (y + 200) % 8 < 3 ? 0.08 : 0);
  if (how === "poncho") { const b = floor((y + 200) / 6) % 4; return b === 0 ? (v > 0.5 ? v - 0.34 : v + 0.38) : b === 2 && check(x, y, 3) ? v + (v > 0.5 ? -0.18 : 0.2) : v; }
  if (how === "frock" || how === "straps") return (floor(x / 5 + 100) * 3 + floor(y / 5 + 100) * 5) % 7 === 0 && abs(((x + 500) % 5) - 2.5) + abs(((y + 500) % 5) - 2.5) < 2 ? (v > 0.5 ? v - 0.4 : v + 0.5) : v;
  if (how === "oilskin") return v + (x < -14 && x > -18 ? 0.16 : 0);
  return v;
};
/** The cloth of a sleeve. What's worn under something sleeveless has sleeves of its own. */
const sleeveOf = (look) => { const v = flat(look.wearShade, CLOTH); return ["bib", "argyle", "waist"].includes(look.wear) ? [v > 0.75 ? 0.3 : 0.88, "plain"] : [v, look.wear]; };

/** One arm, from the shoulder to wherever the hand is. */
export function arm(p, side, elbow, hand, look, skin, reach = 1) {
  const [v, how] = sleeveOf(look), cloth = (x, y) => pattern(v, how, x, y) - (x * side > 26 ? 0.08 : 0), from = [side * 23 * reach, -39], bare = SHORT.has(look.wear) || BARE.has(look.wear), fat = how === "puffer" ? 8.6 : how === "poncho" ? 9 : 7;
  p.limb(...from, ...elbow, bare ? 5.6 : fat, bare ? 4.8 : fat - 1, bare ? skin : cloth); p.limb(...elbow, hand[0], hand[1], bare ? 4.8 : 6, bare ? 3.8 : 4.6, bare ? skin : cloth);
  if (SHORT.has(look.wear)) p.limb(...from, from[0] + (elbow[0] - from[0]) * 0.5, from[1] + (elbow[1] - from[1]) * 0.5, 7, 7.6, cloth);
  const [dx, dy] = [hand[0] - elbow[0], hand[1] - elbow[1]], long = hypot(dx, dy) || 1; if (how === "suit" || how === "gown") p.limb(hand[0] - (dx / long) * 1.5, hand[1] - (dy / long) * 1.5, hand[0], hand[1], 4.8, 4.8, v > 0.75 ? v - 0.3 : 0.92);
  p.dot(hand[0] + (dx / long) * 3.4, hand[1] + (dy / long) * 3.4, 4.3, skin);
}

export function body(p, look, skin, { neck = 1, waist = 0 } = {}) {
  const how = look.wear, v = flat(look.wearShade, CLOTH), light = v > 0.5, other = light ? v - 0.3 : v + 0.36, under = v > 0.75 ? 0.3 : 0.88, in_ = waist * 6;
  const torso = [[-8, -55], [8, -55], [22, -49], [29, -40], [28 - in_, -16], [31 - in_ / 2, 2], [-31 + in_ / 2, 2], [-28 + in_, -16], [-29, -40], [-22, -49]], shade = (x) => (x < -20 ? 0.05 : x > 21 ? -0.09 : 0);
  if (how === "hood") p.el(0, -52, 17, 9, v - 0.06); if (how === "puffer") p.el(0, -55, 13, 6, v - 0.05);
  p.shape([[-5.5 * neck, -64], [5.5 * neck, -64], [7 * neck, -48], [-7 * neck, -48]], skin - 0.12);
  const base = ["bib", "argyle", "waist", "coat", "suit", "denim", "bomber", "gown"].includes(how);
  if (how === "straps") { p.shape(torso, (x) => skin + shade(x)); p.shape([[-17, -40], [17, -40], [24 - in_, -16], [28, 2], [-28, 2], [-24 + in_, -16]], (x, y) => pattern(v, how, x, y) + shade(x)); for (const s of [-1, 1]) p.limb(s * 12, -40, s * 11, -52, 1.6, 1.4, v); p.line(-17, -40, 17, -40, other, 0.8); p.line(-6, -47, -2, -46, skin - 0.12, 0.4); p.line(6, -47, 2, -46, skin - 0.12, 0.4); }
  else p.shape(torso, (x, y) => (base && how !== "coat" && how !== "suit" && how !== "denim" && how !== "bomber" && how !== "gown" ? under : pattern(v, how, x, y)) + shade(x));
  const crew = (tone, r = 9.5) => { p.el(0, -53.5, r, 4, tone, 0.4); p.el(0, -56, r - 2.5, 2.6, skin - 0.12, 0); }, collar = (tone, tone2) => { p.shape([[-8, -57], [-1, -46], [-9, -43], [-13, -52]], min(0.95, tone)); p.shape([[8, -57], [1, -46], [9, -43], [13, -52]], tone2); };
  if (how === "jumper" || how === "stripes") crew(other); if (how === "tee") crew(v - 0.07, 9); if (how === "roll") { p.shape([[-7.4, -63], [7.4, -63], [9.6, -51], [-9.6, -51]], (x) => v + (floor(x / 1.6 + 60) % 2 ? 0.07 : 0)); p.line(-7.4, -61, 7.4, -61, v + 0.1, 0.6); }
  if (how === "argyle") { p.shape([[-20, -50], [20, -50], [23 - in_, -16], [26, 2], [-26, 2], [-23 + in_, -16]], (x, y) => { const d = abs(((x + 208) % 16) - 8) + abs(((y + 208) % 16) - 8) * 0.8; return d < 6 ? other : v + shade(x); }); p.shape([[-8, -56], [8, -56], [0, -34]], under); p.line(-8, -56, 0, -34, other, 1); p.line(8, -56, 0, -34, other, 1); collar(under + 0.06, under - 0.06); }
  if (how === "shirt" || how === "checked") { p.shape([[-7, -56], [7, -56], [0, -43]], skin); collar(v + 0.12, v - 0.05); p.line(0, -44, 0, 0, v - 0.16, 0.4); for (let y = -38; y < 0; y += 10) p.dot(0, y, 1.1, under); }
  if (how === "polo") { p.shape([[-6, -56], [6, -56], [0, -44]], skin); collar(other, other - 0.05); p.line(0, -45, 0, -34, v - 0.16, 0.5); for (const y of [-42, -37]) p.dot(0, y, 1, under); }
  if (how === "blouse") { p.shape([[-7, -56], [7, -56], [0, -47]], skin); for (const s of [-1, 1]) for (let i = 0; i < 4; i += 1) p.el(s * (3 + i * 3.4), -50 - i * 1.4, 3, 2.6, min(0.97, v + 0.14)); p.shape([[0, -48], [-8, -44], [-6, -38], [0, -44], [6, -38], [8, -44]], other); p.line(0, -43, -4, -30, other, 1.1); p.line(0, -43, 4, -31, other, 1.1); }
  if (how === "frock") { p.shape([[-9, -56], [9, -56], [6, -45], [-6, -45]], skin); p.shape([[-10, -56], [-6, -45], [-1, -44], [-5, -41], [-14, -47]], min(0.97, v + 0.2)); p.shape([[10, -56], [6, -45], [1, -44], [5, -41], [14, -47]], min(0.97, v + 0.12)); p.line(-24 + in_, -14, 24 - in_, -14, other, 1.5); }
  if (how === "bib") { p.el(0, -55, 7, 3, skin - 0.12, 0); p.shape([[-16, -34], [16, -34], [22, 2], [-22, 2]], v); for (const s of [-1, 1]) { p.limb(s * 13, -33, s * 14, -51, 2.6, 2.6, v); p.dot(s * 13, -32, 2, other); } p.shape([[-7, -24], [7, -24], [6, -13], [-6, -13]], v + (light ? -0.1 : 0.1)); }
  if (how === "waist") { p.shape([[-7, -56], [7, -56], [0, -46]], skin); p.shape([[-21, -50], [-9, -54], [0, -26], [0, 2], [-27, 2], [-23 + in_, -16]], v + 0.03); p.shape([[21, -50], [9, -54], [0, -26], [0, 2], [27, 2], [23 - in_, -16]], v - 0.04); collar(under + 0.08, under - 0.04); p.line(0, -26, 0, 2, v - 0.14, 0.5); for (const y of [-21, -13, -5]) p.dot(2.4, y, 1.2, other); p.line(-18, -14, -9, -15, other, 0.7); }
  if (how === "suit") { p.shape([[-8, -56], [8, -56], [0, -20]], 0.94); p.shape([[-1.6, -50], [1.6, -50], [3, -24], [0, -20], [-3, -24]], light ? 0.12 : 0.45); p.dot(0, -51, 2.4, light ? 0.12 : 0.45); p.shape([[-8, -57], [-1, -21], [-15, -33], [-12, -39], [-18, -42]], min(0.96, v + 0.1)); p.shape([[8, -57], [1, -21], [15, -33], [12, -39], [18, -42]], v + 0.03); p.shape([[12, -38], [17, -40], [16, -35]], 0.95); p.dot(-1, -14, 1.4, other); }
  if (how === "coat" || how === "oilskin") { p.shape([[-7, -56], [7, -56], [5, 2], [-5, 2]], how === "coat" ? under : v - 0.08); p.shape([[-7, -57], [-3, -28], [-14, -34], [-17, -51]], min(0.96, v + 0.13)); p.shape([[7, -57], [3, -28], [14, -34], [17, -51]], v + 0.05); p.el(0, -56, 6, 2.6, skin - 0.12, 0); for (const y of [-22, -10]) { p.dot(-8, y, 1.7, other); if (how === "oilskin") p.line(-8, y, 5, y, other, 0.7); } }
  if (how === "denim" || how === "bomber") { p.shape([[-7, -56], [7, -56], [6, 2], [-6, 2]], under); p.el(0, -56, 6, 2.6, skin - 0.12, 0); if (how === "denim") { collar(v + 0.1, v + 0.02); for (const s of [-1, 1]) { p.line(s * 7, -44, s * 7.4, 0, other, 0.4); p.line(s * 10, -34, s * 21, -34, other, 0.4); p.dot(s * 15, -31, 1.1, other); p.line(s * 10, -34, s * 11, -24, other, 0.35); } } else { for (const s of [-1, 1]) p.limb(s * 9, -54, s * 7, -50, 2.4, 2, other); for (const s of [-1, 1]) p.line(s * 6.4, -48, s * 6.4, 0, INK, 0.5); p.dot(-15, -34, 3.4, other); } }
  if (how === "puffer") { p.line(0, -52, 0, 0, v - 0.24, 0.7); p.el(0, -57, 8, 3, v + 0.06); p.el(0, -59, 6, 2, skin - 0.12, 0); }
  if (how === "hood") { p.shape([[-9, -56], [9, -56], [0, -45]], skin - 0.1); p.limb(-9, -55, -1, -44, 3, 3, min(0.96, v + 0.08)); p.limb(9, -55, 1, -44, 3, 3, v); for (const s of [-1, 1]) { p.line(s * 4, -43, s * 4.6, -31, other, 0.7); p.dot(s * 4.6, -30, 1.1, other); } p.shape([[-14, -14], [14, -14], [18, 0], [-18, 0]], v - 0.07); }
  if (how === "cardigan") { p.shape([[-8, -56], [8, -56], [0, -24]], under); p.el(0, -56, 7, 3, skin - 0.1, 0); p.line(-9, -55, 0, -23, other, 1.4); p.line(9, -55, 0, -23, other, 1.4); p.line(0, -23, 0, 0, other, 1); for (const y of [-19, -9]) p.dot(3, y, 1.4, INK); }
  if (how === "sailor") { p.shape([[-7, -56], [7, -56], [0, -40]], skin); p.shape([[-9, -57], [0, -36], [-6, -32], [-20, -42], [-18, -52]], other); p.shape([[9, -57], [0, -36], [6, -32], [20, -42], [18, -52]], other); p.line(-17, -43, -5, -34, under, 0.5); p.line(17, -43, 5, -34, under, 0.5); p.shape([[-4, -35], [4, -35], [2, -24], [-2, -24]], light ? 0.14 : 0.94); }
  if (how === "poncho") { crew(v + 0.1, 10); for (let x = -28; x < 29; x += 3) p.line(x, -3, x, 1, other, 0.5); }
  if (how === "gown") { p.shape([[-8, -56], [8, -56], [0, -22]], skin); p.shape([[-9, -57], [2, -18], [-4, -14], [-16, -46]], other); p.shape([[9, -57], [-2, -18], [4, -14], [16, -46]], max(0.05, other - 0.06)); p.shape([[-28 + in_, -17], [28 - in_, -17], [28 - in_, -11], [-28 + in_, -11]], other); p.dot(4, -14, 3, min(0.97, other + 0.1)); p.line(4, -12, 7, 0, other, 1.3); }
}
