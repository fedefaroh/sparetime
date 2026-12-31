// The person in Sparetime Chat: everything they can be made of, and how they're drawn, sitting at a table and facing you.
// Heights are in units up from the table's edge: they're about a hundred tall. Hair, clothes, hats and animals have files of
// their own, beside this one. No React.
import { ANIMALS, ANIMAL_IDS, MARKS, animalHead, animalMouth, furred } from "./chat-animals.js";
import { HAIR, hairBehind, hairInFront } from "./chat-hair.js";
import { COVERS, GLASSES, HATS, HIDES, HOLD, NECK, PETS, TO_MOUTH, atNeck, drawPet, glasses, hat, held } from "./chat-hats.js";
import { CLOTH, HAIRS, INK, Pen, flat } from "./chat-pen.js";
import { WEAR, arm, body } from "./chat-wear.js";
import { Light } from "./night-drive-light.js";
import { outlined } from "./sill-plants.js";

const { sin, max, min, round, floor } = Math;
const SKIN = { pale: 0.95, light: 0.9, fair: 0.82, golden: 0.76, medium: 0.7, tan: 0.57, brown: 0.43, deep: 0.3 };

/** What there is to choose from, all of it free: [id, name]. */
export const CHOICES = {
  who: [["pale", "Pale"], ["light", "Light"], ["fair", "Fair"], ["golden", "Golden"], ["medium", "Medium"], ["tan", "Tan"], ["brown", "Brown"], ["deep", "Deep"], ...ANIMALS],
  figure: [["woman", "Woman"], ["man", "Man"], ["between", "In between"], ["older", "Older"]],
  mark: MARKS, hair: HAIR,
  face: [["plain", "Plain"], ["freckles", "Freckles"], ["rosy", "Rosy"], ["dimples", "Dimples"], ["spot", "Beauty spot"], ["lips", "Lipstick"], ["lashes", "Lashes"], ["liner", "Eyeliner"], ["stubble", "Stubble"], ["tache", "Moustache"], ["curled", "Curled tache"], ["goatee", "Goatee"], ["beard", "Beard"], ["full", "Big beard"], ["sides", "Sideburns"], ["lines", "Laugh lines"]],
  eyes: [["calm", "Calm"], ["round", "Round"], ["almond", "Almond"], ["sleepy", "Sleepy"], ["smiling", "Smiling"], ["sharp", "Sharp"], ["big", "Big"], ["small", "Small"]],
  wear: WEAR, hat: HATS, glasses: GLASSES, neck: NECK, ears: [["none", "Nothing"], ["studs", "Studs"], ["hoops", "Hoops"], ["drops", "Drops"]], hold: HOLD, pet: PETS,
};
export const SHADED = { hair: HAIRS.length, wear: CLOTH.length, hat: CLOTH.length };
export const isAnimal = ({ who }) => ANIMAL_IDS.has(who);
const HAIRY = new Set(["stubble", "tache", "curled", "goatee", "beard", "full", "sides", "lines"]); // not on fur
const EYES = { calm: [1, 0.76, 0], round: [1, 0.98, 0], almond: [1.16, 0.66, 0], sleepy: [1, 0.9, 0.46], smiling: [1.06, 0.72, 0], sharp: [1.12, 0.66, 0.2], big: [1.22, 1.06, 0], small: [0.8, 0.66, 0] };
const FIGURE = { woman: { broad: 0.87, neck: 0.82, waist: 1, face: 13.5, brow: 0.62 }, man: { broad: 1.07, neck: 1.26, waist: 0, face: 14.6, brow: 1.3, jaw: true }, between: { broad: 1, neck: 1, waist: 0.3, face: 14.3, brow: 0.9 }, older: { broad: 0.94, neck: 0.95, waist: 0, face: 14.2, brow: 1.1, lined: true } };
const figureOf = (look) => (isAnimal(look) ? { broad: 1, neck: 1.1, waist: 0, brow: 1 } : FIGURE[look.figure] ?? FIGURE.between);

/** The face: `eyes` is where they're looking (x, y from -1 to 1), `shut` closes them ("glad" in a smile, "wink" just one), `lift` raises the brows, and `mouth` is "smile", "open", "small", "grin" or "oh". */
function face(p, look, skin, { eyes, shut, lift, mouth, blush }, fig, beast) {
  const kind = EYES[look.eyes] ?? EYES.calm, eye = beast?.eye ?? { x: 6, y: -73, r: 2.9, line: skin < 0.4 ? 0.04 : 0.1 }, { x, y, r, line } = eye, soft = skin + (skin < 0.4 ? 0.14 : -0.16), lipped = !beast && (look.face === "lips" || look.face === "liner");
  if (look.face === "rosy" || blush) for (const s of [-1, 1]) p.each(s * 9, -66, 3.8, 2.6, (a, b) => ((floor(a * 1.6 + 60) + floor(b * 1.6 + 140)) % 2 ? skin + (skin < 0.5 ? 0.16 : -0.15) : null));
  if (look.face === "freckles") for (const [a, b] of [[-9, -67], [-6.4, -65.6], [-3.6, -67], [9, -67], [6.4, -65.6], [3.6, -67], [0, -66]]) p.dot(a, b, 0.55, soft - (skin < 0.4 ? 0 : 0.12));
  if (!beast && (look.face === "lines" || fig.lined)) for (const s of [-1, 1]) { p.line(s * 10.4, -74, s * 12.4, -75.4, soft, 0.35); p.line(s * 10.4, -72.4, s * 12.6, -72, soft, 0.35); p.line(s * 6.4, -66, s * 7.4, -61.6, soft, 0.4); if (s > 0) p.line(-4, -83.4, 4, -83.4, soft, 0.35); }
  for (const s of [-1, 1]) {
    if (shut === "wink" ? s > 0 : shut) { p.bow(s * x, y - 0.4, r, shut === "glad" || shut === "wink" ? -2 : 1.4, line, 0.6); continue; }
    const [a, b, lid] = beast ? [1, look.eyes === "sleepy" ? 0.9 : 1, kind[2]] : kind, [ex, ey] = [s * x, y + (b < 0.9 ? 0.4 : 0)]; p.el(ex, ey, r * a, r * b, 0.96, 0);
    const [cx, cy, q] = [ex + eyes[0] * r * 0.42, ey + eyes[1] * r * 0.34, r * (eye.r > 4 ? 0.56 : 0.62) * (look.eyes === "small" ? 0.86 : 1)]; if (eye.slit) p.el(cx, cy, r * 0.36, r * 0.86, 0.04, 0); else p.dot(cx, cy, q, 0.04); p.dot(cx - r * 0.24, cy - r * 0.3, max(0.5, r * 0.17), 0.99);
    if (lid) { p.each(ex, ey, r * a + 0.4, r * b + 0.4, (i, j) => (j < ey - r * b + r * b * 2 * lid + (look.eyes === "sharp" ? (x - s * i) * 0.34 : 0) ? skin - 0.05 : null)); }
    const top = ey - r * b * 0.58 + r * b * 2 * lid * 0.8; if (eye.r < 4) p.bow(ex, top, r * a * 1.08, lid ? -0.3 : -r * 0.4, line, 0.5); if (look.eyes === "smiling") p.bow(ex, ey + r * 0.6, r, -1, soft, 0.7);
  }
  if (!beast) { const brow = max(0.06, min(0.55, flat(look.hairShade, HAIRS) - 0.05)), thick = fig.brow; for (const s of [-1, 1]) p.limb(s * 3, -79.6 - lift * 2, s * 9, -80 - lift * 1.4, 0.9 * thick, 0.6 * thick, skin < 0.4 ? 0.04 : brow); p.line(0.4, -72, 1.6, -67.4, soft, 0.5); p.line(1.6, -67.4, -1, -66.8, soft, 0.5); }
  const h = flat(look.hairShade, HAIRS), at = beast?.at ?? -61, open = mouth === "open" || mouth === "oh", id = look.face;
  if (id === "spot") p.dot(6.4, -62.6, 0.8, 0.08); if (id === "dimples") for (const s of [-1, 1]) p.bow(s * 8, -62.6, 0.9, 1.4, soft, 0.5);
  if (id === "stubble") p.each(0, -63, 12.4, 9, (a, b) => (b > -66 && (floor(a * 1.3 + 60) + floor(b * 1.3 + 140)) % 2 ? skin - 0.13 : null));
  if (id === "sides") for (const s of [-1, 1]) p.shape([[s * 14, -76], [s * 10.6, -75], [s * 10, -62], [s * 13, -64]], h);
  if (id === "beard" || id === "full") { const [w, d] = id === "full" ? [14.6, 19] : [13.4, 11.4]; p.each(0, -66, w, d, (a, b) => (b < -68 + Math.abs(a) * -0.5 + 3 || (a / 6.4) ** 2 + ((b + 62) / 2.7) ** 2 < 0.42 ? null : h + (floor(a + 60) % 3 ? 0 : 0.07))); }
  if (id === "goatee") p.shape([[-4, -58.6], [4, -58.6], [2.6, -51.6], [-2.6, -51.6]], h);
  if (["tache", "full", "goatee", "curled"].includes(id)) for (const s of [-1, 1]) { p.limb(s * 1.4, -65, s * 6, -63.8, 1.7, 1.3, h); if (id === "curled") { p.limb(s * 6, -63.8, s * 11, -65, 1.1, 0.7, h); p.line(s * 11, -65, s * 11.6, -68, h, 0.6); } else p.limb(s * 6, -63.8, s * 9, -66, 1.2, 0.5, h); }
  if (beast && beast.mouth !== "snout") animalMouth(p, beast.mouth, open || mouth === "grin");
  else if (mouth === "open") { if (lipped) p.el(0, at, 3.7, 2.4, 0.3, 0); p.el(0, at, 2.7, 1.5, 0.08, 0); } else if (mouth === "oh") p.el(0, at + 0.4, 2, 2.4, 0.08, 0); else if (mouth === "grin") p.each(0, at - 1.2, 5, 4.4, (_, b) => (b < at - 1 ? null : b < at + 0.6 ? 0.96 : 0.1));
  else if (lipped) { const w = mouth === "small" ? 2.4 : 3.6; p.each(0, at, w, 1.9, (a, b) => (b < at - 1.2 && Math.abs(a) < 0.7 ? null : skin < 0.45 ? 0.14 : 0.3)); p.bow(0, at - 0.4, w + 0.8, mouth === "small" ? 0.4 : 1, 0.08, 0.35); } else p.bow(0, at - (mouth === "small" ? 0 : 0.8), mouth === "small" ? 2.6 : 4.2, mouth === "small" ? 0.6 : 2, line, 0.6);
  return eye;
}
/** Lashes go on last, so they show in front of any glasses. */
function lashes(p, { x, y, r }, v, liner) { for (const s of [-1, 1]) { p.line(s * (x + r * 0.8), y - r * 0.6, s * (x + r + 3.6), y - r - (liner ? 0.4 : 2), v, liner ? 0.8 : 0.5); if (!liner) p.line(s * (x + r * 0.3), y - r * 0.9, s * (x + r * 0.7), y - r - 3, v, 0.4); } }

function head(p, look, skin, how, fig) {
  if (isAnimal(look)) return face(p, HAIRY.has(look.face) ? { ...look, face: "plain" } : look, skin, how, fig, animalHead(p, look.who, look.mark, skin));
  const lit = (_, __, dx, dy) => { const d = -dx * 0.55 - dy * 0.6; return skin + (d > 0.5 ? 0.06 : d < -0.66 ? -0.1 : 0); };
  for (const s of [-1, 1]) { p.el(s * (fig.face - 0.1), -71, 3, 4.2, skin - 0.03); p.dot(s * (fig.face + 0.1), -71, 1.2, skin - 0.16); }
  if (fig.jaw) p.shape([[-14, -72], [14, -72], [12.6, -61], [6.4, -55.4], [-6.4, -55.4], [-12.6, -61]], (x) => skin - (x > 9 ? 0.1 : 0)); p.each(0, -72.5, fig.face, 17, lit);
  return face(p, look, skin, how, fig);
}
function earrings(p, id, at) { for (const s of [-1, 1]) { const x = s * (at + 0.6); if (id === "studs") p.dot(x, -66.6, 1.2, 0.98); if (id === "hoops") for (let i = 0; i < 14; i += 1) p.dot(x + Math.cos(i * 0.45) * 2.8, -63.6 + sin(i * 0.45) * 3, 0.55, 0.97); if (id === "drops") { p.line(x, -66.6, x, -62, 0.97, 0.4); p.dot(x, -60.6, 1.8, 0.3); p.dot(x - 0.5, -61, 0.6, 0.97); } } }

const PLAIN = { figure: "between", mark: "own", eyes: "calm", neck: "none", ears: "none", hold: "mug", pet: "none" };
const clear = (w, h) => { const l = new Light(w, h); l.level.fill(-1); return l; };
export const skinOf = (look) => (isAnimal(look) ? (look.who === "panda" ? 0.92 : furred(flat(look.hairShade, HAIRS))) : SKIN[look.who] ?? SKIN.medium);

/**
 * Draws them with the table's edge at `base` and their middle at `cx`, `u` pixels to a unit. `how` is what they're doing:
 * { t, eyes, shut, lift, mouth, blush, tilt, breath, sip, wave, five, chin, dim }, all of it optional.
 */
export function drawPerson(target, cx, base, u, look, how = {}) {
  look = { ...PLAIN, ...look };
  const { t = 0, eyes = [0, 0], shut = false, lift = 0, mouth = "smile", blush = false, tilt = 0, breath = sin(t * 1.5) * 0.5, sip = 0, wave = 0, five = 0, chin = 0, dim = 1, holding = true } = how, w = Math.ceil(80 * u), h = Math.ceil(126 * u), left = round(cx - w / 2), top = round(base - 123 * u), skin = skinOf(look), fig = figureOf(look);
  const lay = (dx, dy, draw, { side = 0, broad = 1 } = {}) => {
    const l = clear(w, h), p = new Pen(l, w / 2 + dx * u, 123 * u + dy * u, u, broad); draw(p); outlined(l, INK);
    // A sleeve is part of what it's sewn to: no line where it leaves the shoulder.
    if (side) for (let i = 0; i < l.level.length; i += 1) if (l.level[i] === Math.fround(INK)) { const [x, y] = [((i % w) - w / 2) / u / fig.broad, floor(i / w) / u - 123]; if (y > -52 && y < -31 && x * side < 25) l.level[i] = -1; }
    for (let j = 0; j < h; j += 1) { const y = top + j; if (y < 0 || y >= target.height) continue; for (let i = 0; i < w; i += 1) { const v = l.level[j * w + i], x = left + i; if (v >= 0 && x >= 0 && x < target.width) target.level[y * target.width + x] = v * dim; } }
  };
  const [hx, hy] = [tilt * 2.4, breath], animal = isAnimal(look), covered = COVERS.has(look.hat), haired = !animal && !HIDES.has(look.hat), use = TO_MOUTH.has(look.hold) ? sip : 0;
  if (haired) lay(hx, hy, (p) => hairBehind(p, look, covered));
  lay(0, breath * 0.4, (p) => body(p, look, skin, fig), { broad: fig.broad });
  if (look.neck !== "none") lay(0, breath * 0.4, (p) => atNeck(p, look));
  lay(hx, hy, (p) => { const eye = head(p, look, skin, { eyes, shut, lift, mouth, blush }, fig); if (haired) hairInFront(p, look, covered); if (look.ears !== "none") earrings(p, look.ears, animal ? 15 : fig.face); glasses(p, look, eye); if ((look.face === "lashes" || look.face === "liner") && !shut) lashes(p, eye, skin < 0.4 ? 0.04 : 0.1, look.face === "liner"); hat(p, look, animal ? -90 : -93, animal ? 17.5 : 16); });
  // The left arm holds the chin, waves, is held up to be met, or lies on the table. The right one has whatever they're holding.
  const ease = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], k = max(wave, chin, five), b = fig.broad, rest = [[-33 * b, -13], [-13, -4]], up = wave && wave >= chin ? [[-35, -36], [-32 + sin(t * 11) * 4, -66]] : five ? [[-33, -26], [-22, -44]] : [[-26, -14], [-9, -52]];
  lay(0, 0, (p) => { const hand = ease(rest[1], up[1], k); arm(p, -1, ease(rest[0], up[0], k), hand, look, skin, b); if (five) { p.dot(hand[0] + 2, hand[1] - 5, 5.4, skin); for (let i = 0; i < 4; i += 1) p.limb(hand[0] - 1.6 + i * 2.6, hand[1] - 8, hand[0] - 2.4 + i * 3.2, hand[1] - 14, 1.2, 1.1, skin); } }, { side: -1 });
  const yo = look.hold === "yoyo" && sip, hand = yo ? ease([13, -5], [30, -48], min(1, sip * 2)) : ease([13, -5], [9, look.hold === "bloom" ? -46 : -51], use), elbow = yo ? ease([33 * b, -13], [38, -26], min(1, sip * 2)) : ease([33 * b, -13], [31, -26], use), last = look.hold === "harp" || look.hold === "yoyo"; lay(0, 0, (p) => { const thing = () => { if (holding) held(p, look.hold, hand[0], hand[1], sip, t); }; if (!last) thing(); arm(p, 1, elbow, hand, look, skin, b); if (last) thing(); }, { side: 1 });
}

/** Whoever's on the table beside them, standing at (`x`, `y`). */
export function drawCompany(target, x, y, u, id, t, hop = 0, dim = 1) {
  if (id === "none") return; const w = Math.ceil(34 * u), h = Math.ceil(30 * u), l = clear(w, h); drawPet(new Pen(l, w * 0.5, h - 2, u), id, t, hop); outlined(l, INK);
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const v = l.level[j * w + i]; if (v >= 0) target.set(round(x - w / 2) + i, round(y - h + 2) + j, v * dim); }
}

/** One choice, by itself, for its place in the tray: their head, what they're wearing, or the thing alone. */
export function drawChoice(l, kind, look) {
  const { width: w, height: h } = l;
  if (kind === "pet") { drawCompany(l, w / 2 + 1, h - 3, min(h / 26, w / 30), look.pet, 1); return; }
  if (kind === "hold") { const u = min(h / 34, w / 34), one = clear(w, h); held(new Pen(one, w / 2, h - 13 * u, u), look.hold, look.hold === "book" ? 9 : 4, 2, 0, 0); outlined(one, INK); one.level.forEach((v, i) => { if (v >= 0) l.level[i] = v; }); return; }
  const bust = kind === "wear" || kind === "figure" || kind === "neck" || kind === "look", tall = kind === "hat" ? 60 : isAnimal(look) && kind !== "glasses" ? 58 : kind === "hair" ? 54 : 47, u = bust ? min(h / (kind === "look" ? 86 : 62), w / 64) : min(h / tall, w / 46);
  drawPerson(l, w / 2, bust ? h + u * (kind === "neck" || kind === "look" ? 24 : 6) : h + u * 55 - max(0, h - u * tall) * 0.8, u, look, { holding: false });
}
