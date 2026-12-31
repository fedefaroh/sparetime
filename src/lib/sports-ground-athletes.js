// The people who play, each one as they are in the valley. Seen from the side, the front or the back, at any size.
// `h` is how tall they stand in pixels, and everything is measured in twenty-sixths of it.
import { limb } from "./sports-ground-people.js";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** What each of them looks like. `wide` is their build and `tall` their height, and the rest is hair, hats and beards. */
export const LOOKS = {
  Ines: { skin: 0.5, hair: 0.62, style: "bun", tall: 1.02 },
  Wen: { skin: 0.62, hair: 0.72, style: "cap", hat: 0.12, beard: 0.74, wide: 1.1 },
  Eli: { skin: 0.36, hair: 0.05, style: "short", glasses: true },
  Joan: { skin: 0.76, hair: 0.16, style: "tail", tall: 0.96 },
  Finlay: { skin: 0.72, hair: 0.2, style: "curls" },
  Hal: { skin: 0.74, hair: 0.8, style: "bald", beard: 0.8, wide: 1.14 },
  Jack: { skin: 0.44, hair: 0.05, style: "short", beard: 0.06, wide: 1.26, tall: 1.05 },
  Peg: { skin: 0.8, hair: 0.88, style: "bun", tall: 0.95 },
  Amos: { skin: 0.34, hair: 0.66, style: "short", tall: 1.08, wide: 0.94 },
  Vera: { skin: 0.78, hair: 0.86, style: "bun", glasses: true, frame: 0.05, tall: 0.95 },
  Otto: { skin: 0.7, hair: 0.3, style: "cap", hat: 0.95, beard: 0.28, wide: 1.2 },
  Sid: { skin: 0.42, hair: 0.04, style: "tail", tall: 1.05, wide: 0.95 },
  Nell: { skin: 0.7, hair: 0.2, style: "scarf", hat: 0.62 },
  Tam: { skin: 0.68, hair: 0.3, style: "short", glasses: true, tall: 1.04, wide: 0.94 },
  Otis: { skin: 0.3, hair: 0.5, style: "bald", beard: 0.5, wide: 1.28 },
  Lou: { skin: 0.74, hair: 0.12, style: "cap", hat: 0.3, wide: 1.24, tall: 1.04 },
  Bea: { skin: 0.42, hair: 0.78, style: "bun", tall: 0.95 },
  Birdie: { skin: 0.8, hair: 0.1, style: "tail", tall: 0.98 },
  Rowan: { skin: 0.5, hair: 0.1, style: "scarf", hat: 0.34, beard: 0.1, tall: 1.05 },
  Edie: { skin: 0.74, hair: 0.9, style: "curls", wide: 1.14 },
  Clement: { skin: 0.76, hair: 0.42, style: "short", tall: 1.1, wide: 0.92 },
  Maud: { skin: 0.62, hair: 0.8, style: "tail", tall: 0.97, wide: 1.08 },
  Ivo: { skin: 0.44, hair: 0.08, style: "short", glasses: true, beard: 0.1 },
  Dot: { skin: 0.34, hair: 0.06, style: "curls", tall: 0.95 },
  Una: { skin: 0.74, hair: 0.34, style: "bun", glasses: true, frame: 0.05, tall: 0.96 },
  Bill: { skin: 0.56, hair: 0.14, style: "short", beard: 0.16, wide: 1.14, tall: 1.03 },
  Ivor: { skin: 0.4, hair: 0.72, style: "short", glasses: true, tall: 1.06, wide: 0.92 },
  Ruth: { skin: 0.36, hair: 0.88, style: "curls", tall: 0.97 },
};
const EVERY = Object.values(LOOKS).slice(0, 13); // the faces in every crowd, which stay the same however many people come to play
export const lookOf = (name, i = 0) => LOOKS[name] ?? EVERY[i % EVERY.length];

/** Only the head, for people sitting a little way off. */
export function head(p, x, y, u, look, view, side) {
  const r = 2.75 * u;
  const px = (v) => Math.max(1, Math.round(v * u));
  const { skin, hair, style } = look;
  const shade = skin * 0.76;
  if (style === "curls") for (const [dx, dy] of [[-2.2, -1.6], [0, -3], [2.2, -1.6], [-2.7, 0], [2.7, 0]]) if (view !== "side" || dx * side < 1.8) p.disc(x + dx * u, y + dy * u, 1.5 * u, hair);
  if (style === "bun") p.disc(x - (view === "side" ? side * 2.6 * u : 0), y - (view === "side" ? 1.4 : 3.6) * u, 1.4 * u, hair);
  if (style === "tail" && view !== "front") { const back = view === "side" ? -side : 0.3; limb(p, x + back * 2.4 * u, y - 1.2 * u, x + back * 4.6 * u, y + 2.4 * u, px(1.4), hair); }
  if (view === "back") {
    p.disc(x, y, r, style === "bald" ? skin : hair);
    if (style === "bald") p.rect(x - r, y + 0.4 * u, r * 2, px(1.3), hair);
    if (style === "cap") p.rect(x - r, y - r, r * 2 + 1, px(3), look.hat);
    if (style === "scarf") p.disc(x, y, r + 0.4 * u, look.hat);
    p.rect(x - 1.2 * u, y + 2.1 * u, px(2.4), px(1), shade);
    return;
  }
  p.disc(x, y, r, skin);
  const turned = view === "side" ? side : 0;
  // The side away from the light.
for (let k = 0; k <= Math.round(2 * r); k += 1) {
    const half = Math.sqrt(Math.max(0, r * r - (k - r) ** 2));
    if (half > 0.9 * u) p.rect(turned ? x - turned * half - (turned < 0 ? 0.9 * u : 0) : x + half - 0.9 * u, y - r + k, px(0.9), 1, shade);
  }
  if (turned) p.rect(x + turned * r - (turned < 0 ? 0.9 * u : 0), y + 0.1 * u, px(0.9), px(0.9), skin);
  if (look.beard !== undefined) p.shape([[x - (turned > 0 ? 1.2 : 2.6) * u, y + 0.7 * u], [x + (turned < 0 ? 1.2 : 2.6) * u, y + 0.7 * u], [x + (turned * 1.4 + 1.5) * u, y + 3.3 * u], [x + (turned * 1.4 - 1.5) * u, y + 3.3 * u]], look.beard);
  // Hair: over the top, and down the back.
  if (style !== "bald") for (let k = 0; k < px(2.2); k += 1) { const half = Math.sqrt(Math.max(0, r * r - (r - k) ** 2)) + 0.4; p.rect(x - half - (turned ? turned * 0.3 * u : 0), y - r - 0.3 * u + k, half * 2, 1, hair); }
  if (turned && style !== "bald") p.rect(x - turned * 2.8 * u - (turned < 0 ? 1.8 * u : 0) + (turned < 0 ? 1.8 * u - 1.4 * u : 0), y - 1.6 * u, px(1.6), px(style === "short" ? 2.4 : 3.2), hair);
  if (style === "bald") for (const e of turned ? [-turned * 1.9] : [-2.4, 2.4]) p.rect(x + e * u - 0.6 * u, y - 0.4 * u, px(1.2), px(1.5), hair);
  if (style === "cap") { p.rect(x - r - 0.2 * u, y - r - 0.6 * u, r * 2 + 0.4 * u, px(2.4), look.hat); p.rect(turned ? x + (turned > 0 ? 0.5 : -4.4) * u : x - 2.4 * u, y - 1.4 * u, px(turned ? 4 : 4.8), px(0.8), look.hat * 0.5); p.rect(x - 0.4 * u + turned * 1.4 * u, y - r + 0.4 * u, px(0.9), px(0.9), 0.85); }
  if (style === "scarf") { for (let k = 0; k < px(2.7); k += 1) { const half = Math.sqrt(Math.max(0, (r + 0.4 * u) ** 2 - (r + 0.4 * u - k) ** 2)); p.rect(x - half, y - r - 0.5 * u + k, half * 2, 1, look.hat); } if (turned) { p.rect(x - turned * 2.6 * u - 0.8 * u, y - 1.4 * u, px(1.7), px(3.6), look.hat * 0.85); } else { p.rect(x - r - 0.3 * u, y - 1 * u, px(1), px(3), look.hat * 0.85); p.rect(x + r - 0.7 * u, y - 1 * u, px(1), px(3), look.hat * 0.85); } }
  // A face, as much as there's room for.
  const eye = skin > 0.42 ? 0.04 : 0.02;
  const eyes = turned ? [1.35 * turned] : [-1.2, 1.2];
  for (const e of eyes) p.rect(Math.round(x + (e + (look.gaze ?? 0) * 0.45) * u - 0.3 * u), Math.round(y - (look.blink ? -0.25 : 0.2) * u), px(0.65), look.blink ? px(0.25) : px(0.8), eye);
  if (look.glasses && u > 1.4) for (const e of eyes) { p.rect(x + e * u - 1 * u, y - 0.7 * u, px(2), Math.max(1, 0.35 * u), look.frame ?? 0.85); p.rect(x + e * u - 1 * u, y + 0.8 * u, px(2), Math.max(1, 0.35 * u), look.frame ?? 0.85); if (look.frame !== undefined) for (const k of [-1.2, 0.8]) p.rect(x + e * u + k * u, y - 0.7 * u, Math.max(1, 0.4 * u), px(1.8), look.frame); }
  if (u > 2.6 && !turned) { p.rect(x - 0.8 * u, y + 1.35 * u, px(1.6), px(look.talk ? 0.35 + look.talk * 0.7 : 0.35), look.beard !== undefined ? skin * 0.6 : shade * 0.7); p.rect(x - 0.3 * u, y + 0.35 * u, px(0.6), px(0.5), shade); }
}

/**
 * Somebody with their feet at [x, y]. Returns where their right hand is. `pose`: view, side, run (how far they've come), speed 0 to 1, lean, kick 1 to 0, slide, dive,
 * low 0 to 1, up (off the ground), `prone` and which way they've fallen, `stiff` to fend somebody off, arms "down" | "up" | "hold" | "hips" | "cup" | "round", or on the court "dribble" (with `bounce`, how high the ball is) |
 * "follow" | "lay" | "push" | "guard"; tuck, how far the knees are drawn up; "grip" with `grip`, where both hands are; number.
 */
export function athlete(p, x, y, h, kit, look, { view = "side", side = 1, run = 0, speed = 0, lean = 0, kick = 0, slide = 0, dive = 0, prone = 0, stiff = false, low = 0, up = 0, arms = "down", number = 0, sway = 0, bounce = 0, tuck = 0, grip = null } = {}) {
  const u = (h * (look.tall ?? 1)) / 26;
  const wide = look.wide ?? 1;
  const px = (v) => Math.max(1, Math.round(v * u));
  const { skin } = look;
  const hands = kit.gloves ? 0.97 : skin;
  const base = y - up;
  if (prone) {
    const d = prone;
    const at = (a, b) => [x + d * a * u, base - b * u];
    limb(p, ...at(-3, 1.8), ...at(-8, 1.6), px(2.6), kit.shorts * 0.7); limb(p, ...at(-8, 1.6), ...at(-12.5, 0.9), px(2), kit.shorts * 0.7);
    limb(p, ...at(-3, 2.6), ...at(-7.4, 3.2), px(2.9), kit.shorts); limb(p, ...at(-7.4, 3.2), ...at(-12, 1.6), px(2.2), kit.shorts); p.rect(x - d * 12.6 * u - px(1), base - 2.8 * u, px(1.8), px(2.8), 0.05);
    limb(p, ...at(4.5, 3), ...at(8.8, 0.9), px(2), kit.shirt * 0.75);
    p.shape([at(-4, 0.4), at(-3.6, 4.6), at(1, 5.8 * Math.min(1.15, wide)), at(5.6, 5.4), at(6.4, 1.2), at(4, 0.2)], (c) => { const k = Math.abs((c - x) / u); return (kit.bars && Math.floor(k / 2) % 2) || (kit.band && k > 2.4 && k < 4.6) ? kit.trim : kit.shirt; });
    limb(p, ...at(4.6, 4.4), ...at(9.4, 1.4), px(2.3), kit.shirt * 0.92); p.rect(x + d * 10 * u - px(1), base - 2 * u, px(2), px(2), skin);
    head(p, ...at(8.4, 4.4), u, look, "side", d);
    return at(9.6, 1.4);
  }
  if (slide || dive) {
    const d = dive || side;
    const lift = (dive ? 4.5 : 0.8) * u;
    limb(p, x - d * 5 * u, base - 2 * u - lift, x - d * 9 * u, base - 0.4 * u - lift * 0.5, px(2.2), kit.socks * 0.75);
    if (dive) limb(p, x - d * 3 * u, base - 3.5 * u - lift, x - d * 12 * u, base - 2 * u - lift, px(2.4), kit.socks);
    else { limb(p, x + d * 0.5 * u, base - 3 * u, x + d * 6 * u, base - 2.2 * u, px(2.6), skin); limb(p, x + d * 6 * u, base - 2.2 * u, x + d * 11 * u, base - 1 * u, px(2.3), kit.socks); p.rect(x + d * 11 * u - (d < 0 ? 2 * u : 0), base - 2.4 * u, px(1.8), px(2.6), 0.05); }
    const way = dive ? d : -d;
    p.shape([[x - way * 3 * u, base - 1.6 * u - lift], [x - way * 2.4 * u, base - 6 * u - lift], [x + way * 1.4 * u, base - 6.6 * u - lift], [x + way * 1 * u, base - 1.8 * u - lift]].sort(() => 0), kit.shorts);
    p.shape([[x + way * 0.8 * u, base - 2 * u - lift], [x + way * 1.4 * u, base - 7 * u - lift], [x + way * 7.6 * u, base - (dive ? 8.4 : 9.6) * u - lift], [x + way * 8 * u, base - (dive ? 3.4 : 5) * u - lift]], (c) => (kit.bars && Math.floor(Math.abs(c - x) / (2 * u)) % 2 ? kit.trim : kit.shirt) * 0.95);
    if (dive) { limb(p, x + d * 7.4 * u, base - 7 * u - lift, x + d * 13.5 * u, base - 9.5 * u - lift, px(2), kit.shirt); p.rect(x + d * 14 * u - 1.4 * u, base - 11.4 * u - lift, px(2.8), px(2.8), hands); }
    else limb(p, x + way * 6 * u, base - 6 * u, x + way * 9 * u, base - 0.6 * u, px(1.7), hands);
    head(p, x + way * (dive ? 9.8 : 9.4) * u, base - (dive ? 8.8 : 11.2) * u - lift, u, look, "side", d);
    return [x + d * 14 * u, base - 10 * u - lift];
  }
  const phase = run * 2.1;
  const bob = Math.abs(Math.cos(phase)) * speed * 1.3 * u;
  const drop = low * 3 * u;
  const hip = base - 11.2 * u - bob + drop;
  const neck = hip - 8.6 * u + low * 1.2 * u;
  const tilt = (speed * 1.7 + lean * 2.2 + low * 3) * side * u * (view === "side" ? 1 : 0) + sway * u;
  const wear = (tone, far) => tone * (far ? 0.7 : 1);

  const leg = (which, far) => {
    const swing = Math.sin(phase + (which ? Math.PI : 0));
    let foot;
    let knee;
    if (view === "side") {
      let a = speed > 0.12 ? swing * 0.85 * speed + 0.1 : which ? 0.2 : -0.16;
      let bend = speed > 0.12 ? Math.max(0, Math.sin(phase + (which ? Math.PI : 0) + 2.3)) * 1.5 * speed : 0.05;
      if (kick > 0 && which) { a = 1.25 * kick; bend = 0.1; }
      a += low * 0.8;
      bend += low * 1.3;
      if (tuck) { a = which ? 0.75 * tuck : 0.05; bend = which ? 1.5 * tuck : 0.55 * tuck; }
      knee = [x + side * Math.sin(a) * 5.7 * u, hip + Math.cos(a) * 5.7 * u];
      foot = [knee[0] + side * Math.sin(a - bend) * 5.4 * u, Math.min(base - 0.6 * u, knee[1] + Math.cos(a - bend) * 5.4 * u)];
    } else {
      const s = which ? 1 : -1;
      const lift = Math.max(0, swing) * speed * 4.2 * u;
      knee = [x + s * 1.9 * wide * u, hip + 5.6 * u - lift * 0.45];
      foot = [x + s * (2 + (speed ? 0 : 0.3)) * wide * u, base - 0.6 * u - lift];
    }
    limb(p, x + (view === "side" ? 0 : (which ? 1.7 : -1.7) * wide * u), hip, ...knee, px(3), wear(kit.long ? kit.shorts : skin, far));
    limb(p, x + (view === "side" ? 0 : (which ? 1.7 : -1.7) * wide * u), hip, x + (knee[0] - x) * (kit.vest ? 0.92 : 0.6) + (view === "side" ? 0 : (which ? 0.7 : -0.7) * wide * u), hip + (knee[1] - hip) * (kit.vest ? 0.92 : 0.6), px(kit.vest ? 4.3 : 3.8), wear(kit.shorts, far));
    limb(p, ...knee, ...foot, px(2.4), wear(kit.long ? kit.shorts : kit.socks, far));
    if (view === "side") p.rect(Math.round(foot[0] - (side > 0 ? 1 : 2.9) * u), Math.round(foot[1] - 0.8 * u), px(3.9), px(1.7), 0.05);
    else p.rect(Math.round(foot[0] - 1.3 * u), Math.round(foot[1] - 0.8 * u), px(2.7), px(1.8), 0.05);
  };
  const arm = (which, far) => {
    const swing = Math.sin(phase + (which ? 0 : Math.PI));
    const from = view === "side" ? [x + tilt * 0.8, neck + 1.8 * u] : [x + tilt + (which ? 1 : -1) * 3.6 * wide * u, neck + 1.7 * u];
    const out = view === "side" ? side : which ? 1 : -1;
    let [a, b] = view === "side" ? (speed > 0.12 ? [swing * 0.95 * speed, swing * 0.95 * speed + 1.35] : [which ? 0.12 : -0.18, which ? 0.4 : 0.1]) : speed > 0.12 ? [0.35, 0.35 + swing * 0.9] : [0.16, 0.04];
    if (arms === "up") [a, b] = view === "side" ? [which ? 2.7 : 2.4, which ? 2.9 : 2.5] : [2.5, 2.95];
    if (arms === "dribble" && which) [a, b] = view === "side" ? [0.35 + bounce * 0.25, 0.7 + bounce * 0.95] : [0.5, 0.2 + bounce * 0.5];
    if (arms === "follow") [a, b] = view === "side" ? (which ? [2.35, 1.35] : [2.2, 2.6]) : [2.6, 2.2];
    if (arms === "lay") [a, b] = view === "side" ? (which ? [2.75, 2.5] : [0.5, 1.5]) : which ? [2.8, 3] : [0.5, 0.9];
    // Football: cocked to throw, the ball tucked away with an arm out to fend somebody off, hands out for a catch, a hand on the grass, and holding it for a kick.
    if (arms === "cock") [a, b] = view === "side" ? (which ? [-2.05, -2.9] : [1.25, 1.35]) : which ? [2, 3] : [0.9, 1.3];
    if (arms === "carry" && which) [a, b] = view === "side" ? [0.1, 2.05] : [0.3, -2.1];
    if (arms === "carry" && !which && stiff) [a, b] = [1.35, 1.6];
    if (arms === "reach") [a, b] = view === "side" ? [which ? 1.5 : 1.3, which ? 2.1 : 1.8] : [1.9, 2.9];
    if (arms === "set") [a, b] = view === "side" ? (which ? [0.2, 0.05] : [-0.4, 1.2]) : [0.3, -0.4];
    if (arms === "place") [a, b] = [which ? 1 : 0.7, which ? 0.6 : 0.4];
    if (arms === "point") [a, b] = which ? [1.5, 1.6] : [0.16, 0.04];
    if (arms === "brow") [a, b] = which ? (view === "side" ? [1.6, 2.9] : [1.7, -2.5]) : [0.16, 0.04];
    if (arms === "cross") [a, b] = [0.5, -1.7];
    if (arms === "push") [a, b] = [1.35, 1.5];
    if (arms === "guard") [a, b] = view === "side" ? [which ? 0.9 : 0.5, which ? 2.3 : 1.9] : [1, 2.35];
    if (arms === "wide") [a, b] = [1.45, 1.6];
    if (arms === "hold") [a, b] = view === "side" ? [0.5, 1.7] : [0.2, -1.6];
    if (arms === "hips") [a, b] = view === "side" ? [-0.6, 0.7] : [0.85, -0.85];
    if (arms === "cup" && which) [a, b] = view === "side" ? [0.4, 2.1] : [0.25, -2.3];
    if (arms === "wave") [a, b] = which ? [2.2, 2.75 + bounce * 0.5] : [0.2, -1.6];
    if (arms === "round" && view !== "side") [a, b] = [1.25, 1.75];
    if (arms === "grip") { // both hands on one club
      const hand = [x + grip[0] * u, neck + grip[1] * u];
      const bent = [(from[0] + hand[0]) / 2 + out * 1.1 * u, (from[1] + hand[1]) / 2 + 0.8 * u];
      limb(p, ...bent, ...hand, px(1.8), skin); limb(p, ...from, ...bent, px(2.6), wear(kit.shirt, far));
      return hand;
    }
    const elbow = [from[0] + out * Math.sin(a) * 4.3 * u, from[1] + Math.cos(a) * 4.3 * u];
    const hand = [elbow[0] + out * Math.sin(b) * 4 * u, elbow[1] + Math.cos(b) * 4 * u];
    limb(p, ...elbow, ...hand, px(1.8), wear(kit.gloves ? kit.shirt : skin, far));
    limb(p, ...from, from[0] + (elbow[0] - from[0]) * 0.75, from[1] + (elbow[1] - from[1]) * 0.75, px(kit.vest ? 2.2 : 2.7), wear(kit.vest ? skin : kit.shirt, far));
    if (kit.gloves) p.rect(hand[0] - 1.2 * u, hand[1] - 1.2 * u, px(2.5), px(2.5), hands);
    if (arms === "cup" && which) { p.rect(hand[0] - 1.1 * u, hand[1] - 2.4 * u, px(2.3), px(2.2), 0.95); p.rect(hand[0] - 0.7 * u, hand[1] - 2.4 * u, px(1.4), px(0.5), 0.3); }
    return hand;
  };
  const flip = view === "side" ? 0 : 1;
  let hand = null;
  const front = ["hold", "cup", "hips", "grip"].includes(arms) || (view === "front" && ["carry", "cross", "brow"].includes(arms)); // arms that cross the chest
  if (view === "side") { arm(0, true); leg(0, true); leg(1, false); }
  else { leg(0, false); leg(1, false); if (!front) { arm(0, false); hand = arm(1, false); } }
  const half = (view === "side" ? 2.9 : 4) * wide * u;
  const pad = kit.pads ? 1.2 : 1; // the shoulders of a football shirt
  const waist = half * (view === "side" ? 0.95 : 0.82);
  p.shape([[x - waist, hip + 1 * u], [x + waist, hip + 1 * u], [x + half * pad + tilt, neck + (kit.pads ? 2.6 : 1.2) * u], ...(kit.pads ? [[x + half * pad + tilt, neck + 0.9 * u]] : []), [x + half * 0.7 + tilt, neck], [x - half * 0.7 + tilt, neck], ...(kit.pads ? [[x - half * pad + tilt, neck + 0.9 * u]] : []), [x - half * pad + tilt, neck + (kit.pads ? 2.6 : 1.2) * u]], (c, r) => {
    const t = clamp((hip - r) / (hip - neck), 0, 1);
    const across = (c + 0.5 - x - tilt * t) / u;
    const lit = 1 - clamp((view === "side" ? -across * side : across) + 1.2, 0, 5) * 0.045;
    if (r >= hip - 0.6 * u) return kit.shorts * lit;
    if (r < neck + 0.9 * u && Math.abs(across) < 1.7) return kit.trim;
    if (kit.vest && !kit.bars && view !== "side" && r < neck + 3.4 * u && Math.abs(across) > 3 * wide) return kit.trim * lit;
    if (kit.band && r > neck + 5.6 * u && r < neck + 7.2 * u) return kit.trim * lit;
    if (kit.bars && Math.floor((across + 21) / 2) % 2) return kit.trim * lit;
    if (kit.sash && Math.abs(across * (view === "side" ? side : view === "back" ? -1 : 1) - ((r - neck) / u - 4) * 0.8) < 1.15) return kit.trim * lit;
    return kit.shirt * lit;
  });
  if ((kit.vest || kit.pads) && number && view === "front" && u > 1.3) { const k = Math.max(1, Math.round(u * 0.5)); const [nx, ny] = [Math.round(x + tilt * 0.6 - 1.5 * k), Math.round(neck + 3 * u)]; p.rect(nx - k, ny - k, 5 * k, 7 * k, kit.shirt); p.text(nx, ny, String(number), kit.shirt > 0.5 ? 0.05 : 0.95, k); }
  if (number && view === "back" && u > 1.3) { const s = Math.max(1, Math.round(u * 0.65)); const [nx, ny] = [Math.round(x + tilt * 0.6 - 1.5 * s), Math.round(neck + 2.2 * u)]; p.rect(nx - s, ny - s, 5 * s, 7 * s, kit.shirt); p.text(nx, ny, String(number), kit.shirt > 0.5 ? 0.05 : 0.95, s); }
  if (view === "side") hand = arm(1, false);
  else if (front) { arm(0, false); hand = arm(1, false); }
  p.rect(x + tilt - 1 * u, neck - 0.9 * u, px(2), px(1.4), skin * 0.72);
  head(p, x + tilt * (flip ? 1 : 1.2) + (view === "side" ? side * 0.4 * u : 0), neck - 3 * u, u, look, view, side);
  return hand;
}
/** Which way round somebody is seen, for the way they're facing. */
export const viewOf = (face) => (Math.abs(Math.sin(face)) > 0.86 ? (Math.sin(face) > 0 ? "front" : "back") : "side");
/** A head and shoulders, for beside their name. */
export function bust(p, name, kit) {
  const { width: w, height: h } = p;
  p.rect(0, 0, w, h, (x, y) => 0.13 + 0.3 * Math.exp(-((x - w / 2) ** 2 + (y - h * 0.55) ** 2) / (w * w * 0.14)));
  athlete(p, w / 2, h * 2.55, h * 2.35, kit, { ...LOOKS[name], tall: 1 }, { view: "front" });
}
