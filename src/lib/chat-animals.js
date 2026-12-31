// The animals the person in Sparetime Chat can be. Each gives back where its eyes are and where its mouth goes. No React.


const { sin, cos, atan2, min, max, floor, PI } = Math;
export const ANIMALS = [["cat", "Cat"], ["dog", "Dog"], ["fox", "Fox"], ["rabbit", "Rabbit"], ["bear", "Bear"], ["panda", "Panda"], ["mouse", "Mouse"], ["raccoon", "Raccoon"], ["owl", "Owl"], ["penguin", "Penguin"], ["duck", "Duck"], ["frog", "Frog"], ["tiger", "Tiger"], ["koala", "Koala"], ["pig", "Pig"], ["sheep", "Sheep"]];
export const ANIMAL_IDS = new Set(ANIMALS.map(([id]) => id));
export const MARKS = [["own", "Their own"], ["plain", "Plain"], ["stripes", "Stripes"], ["spots", "Spots"], ["patch", "Eye patch"], ["blaze", "Blaze"], ["mask", "Mask"], ["flecks", "Flecks"]];
const OWN = { cat: "stripes", tiger: "tiger", dog: "patch", raccoon: "mask", owl: "feathers", panda: "panda", fox: "cheeks", frog: "flecks" };
const SHAPE = { cat: [17.5, 14.5, -71], dog: [16, 15.5, -72], fox: [17, 14, -71], rabbit: [14.5, 15, -71], bear: [18, 15.5, -72], panda: [18.5, 15.5, -72], mouse: [15, 13.5, -70], raccoon: [18, 14, -71], owl: [18, 16.5, -73], penguin: [16, 16, -72], duck: [15, 15.5, -73], frog: [19, 12.5, -69], tiger: [18.5, 15.5, -72], koala: [17, 15, -71], pig: [17, 15, -71], sheep: [13.5, 15.5, -70] };

export function animalHead(p, who, mark, skin) {
  const [rx, ry, cy] = SHAPE[who], pale = min(0.97, skin + 0.26), dark = skin > 0.4 ? skin - 0.26 : skin + 0.22, black = skin < 0.24 ? 0.6 : 0.12, own = mark === "own" ? OWN[who] ?? "plain" : mark, inner = min(0.96, skin + 0.26);
  const both = (draw) => { draw(-1); draw(1); };
  if (who === "cat" || who === "tiger" || who === "raccoon") both((s) => { if (who === "cat") { p.shape([[s * 4, -84], [s * 17, -74], [s * 16, -95]], skin); p.shape([[s * 8, -85], [s * 15, -78], [s * 14.4, -90]], inner); } else { p.el(s * 14, -86, 5.6, 5.8, skin); p.el(s * 14, -85.6, 3, 3.2, inner, 0); } });
  if (who === "fox") both((s) => { p.shape([[s * 2, -83], [s * 18, -74], [s * 17, -101]], skin); p.shape([[s * 8, -84], [s * 15.4, -78], [s * 15.4, -95]], 0.16); });
  if (who === "rabbit") both((s) => { p.limb(s * 6, -84, s * (9 + (s > 0 ? 2 : 0)), -108, 5, 3.4, skin); p.limb(s * 6.4, -86, s * (9 + (s > 0 ? 2 : 0)), -106, 2.4, 1.6, inner); });
  if (who === "bear" || who === "panda") both((s) => { p.el(s * 13.6, -85, 6, 6, who === "panda" ? 0.12 : skin - 0.03); if (who === "bear") p.el(s * 13.6, -84.6, 3.2, 3.2, inner, 0); });
  if (who === "mouse") both((s) => { p.el(s * 14.6, -84, 9.4, 9.4, skin - 0.02); p.el(s * 14.8, -83.6, 6.4, 6.6, inner, 0); });
  if (who === "koala") both((s) => { p.el(s * 18, -79, 9, 8.6, skin); for (let i = 0; i < 6; i += 1) p.el(s * (18 + cos(i * 1.05) * 7), -79 + sin(i * 1.05) * 6.6, 3, 3, skin + 0.04); p.el(s * 18, -78, 5.4, 5, inner, 0); });
  if (who === "pig") both((s) => { p.shape([[s * 4, -83], [s * 16, -76], [s * 17, -90]], skin - 0.04); p.shape([[s * 9, -84], [s * 15, -80], [s * 12, -76]], skin - 0.14); });
  if (who === "owl") both((s) => p.shape([[s * 3, -86], [s * 16, -80], [s * 17, -96]], skin - 0.05));
  if (who === "frog") both((s) => p.el(s * 9.6, -82, 7, 7, skin));
  if (who === "sheep") both((s) => p.limb(s * 12, -76, s * 21, -72, 3.4, 2.4, skin - 0.03));
  p.each(0, cy, rx, ry, (x, y, dx, dy) => { const d = -dx * 0.55 - dy * 0.75; return skin + (d > 0.52 ? 0.07 : d < -0.62 ? -0.12 : 0); });
  if (own === "stripes" || own === "tiger") { for (const x of [-4, 0, 4]) p.line(x, cy - ry + 0.6, x * 0.7, cy - ry + 6, dark, own === "tiger" ? 1.2 : 0.8); both((s) => { for (const y of own === "tiger" ? [-79, -73, -66] : [-72, -68]) p.line(s * (rx - 0.6), y, s * (rx - (own === "tiger" ? 6 : 4.4)), y + 0.8, dark, own === "tiger" ? 1.1 : 0.7); }); }
  if (own === "spots") for (const [x, y, r] of [[-10, -80, 2.4], [3, -84, 2], [11, -78, 2.6], [-13, -68, 2], [13, -67, 1.8], [-3, -80, 1.4]]) p.dot(x, y, r, dark);
  if (own === "flecks") for (let i = 0; i < 16; i += 1) { const e = i * 2.4, r = 0.4 + ((i * 7) % 10) / 20; p.dot(cos(e) * rx * r, cy - 3 + sin(e) * ry * r * 0.9, 0.8, dark); }
  if (own === "patch") p.el(7, -74, 7, 7.4, dark, 0.4); if (own === "panda") both((s) => p.el(s * 7.4, -73, 5.4, 6.4, 0.12, 0.3));
  if (own === "blaze") p.shape([[-2, cy - ry + 0.6], [2, cy - ry + 0.6], [4.4, -66], [-4.4, -66]], pale);
  if (own === "mask") { p.shape([[-rx + 1.4, -75], [-5, -79], [0, -74], [5, -79], [rx - 1.4, -75], [rx - 3, -66], [6, -68], [0, -72], [-6, -68], [-rx + 3, -66]], min(dark, 0.18)); both((s) => p.line(s * 3, -80.6, s * 13, -80, pale, 1.4)); }
  if (own === "cheeks") both((s) => p.shape([[s * 1, -66], [s * 16, -71], [s * 10, -60], [s * 1, -57]], pale));
  if (own === "feathers") p.each(0, cy, rx, ry, (x, y) => ((floor(x / 3 + 40) + floor(y / 3 + 60)) % 3 ? null : skin + 0.09));
  if (who === "duck") for (const [x, y] of [[-3, -91], [1, -93], [4, -90]]) p.limb(0, -87, x, y, 1.6, 1, skin);
  // Muzzles, beaks and noses.
  const nose = (y, w, h, v = black) => { p.el(0, y, w, h, v, 0.4); }, whiskers = () => both((s) => { for (const d of [-1.6, 0.6, 2.8]) p.line(s * 8, -64 + d * 0.5, s * 21, -65 + d * 1.5, skin > 0.6 ? 0.3 : 0.86, 0.3); });
  if (["cat", "tiger", "raccoon", "rabbit", "mouse"].includes(who)) { both((s) => p.el(s * 3.6, -63.5, 5, 4, pale, 0.4)); p.shape([[-2.4, -68], [2.4, -68], [0, -65]], black); whiskers(); if (who === "rabbit" || who === "mouse") p.shape([[-1.8, -61], [1.8, -61], [1.6, -57.4], [-1.6, -57.4]], 0.97); }
  if (who === "dog") { p.el(0, -63.5, 9, 7, pale, 0.6); nose(-67.6, 3.4, 2.4); both((s) => { p.limb(s * 13, -84, s * 18, -66, 4.6, 5, dark); }); }
  if (who === "fox") { p.shape([[-7, -68], [7, -68], [2, -57.6], [-2, -57.6]], pale); nose(-60.4, 2.4, 1.9); }
  if (who === "bear" || who === "panda") { p.el(0, -63.5, 8, 6.2, pale, 0.6); nose(-66.6, 3.2, 2.2); }
  if (who === "koala") nose(-67, 4, 6, 0.14); if (who === "pig") { p.el(0, -65, 7.4, 5.2, pale, 0.6); both((s) => p.dot(s * 2.6, -65, 1.3, 0.14)); }
  if (who === "sheep") { nose(-63.6, 2.8, 1.7); for (let i = 0; i < 9; i += 1) { const e = PI * 1.02 + (i / 8) * PI * 0.96; p.el(cos(e) * 12, -78 + sin(e) * 9.4, 5.6, 5.4, 0.92); } p.el(0, -84, 9, 6, 0.95); }
  if (who === "owl") { both((s) => p.each(s * 7.6, -74, 9, 9.6, (_, __, dx, dy) => min(0.97, skin + 0.2) - (floor(atan2(dy, dx) * 5 + 40) % 2 ? 0.05 : 0))); }
  if (who === "penguin") { both((s) => p.el(s * 5.6, -70, 7.6, 11, 0.95, 0.4)); p.el(0, -64, 9, 7, 0.95, 0); }
  const eye = { owl: [7.6, -74, 4.6], frog: [9.6, -83, 4.6], duck: [6.6, -76, 2.6], penguin: [6, -74, 2.6], cat: [7, -73, 3.6], tiger: [7, -73, 3.2], fox: [7, -73, 3], mouse: [6, -72, 2.8], sheep: [6, -72, 2.8], koala: [8.4, -73, 2.8], pig: [7, -74, 2.7] }[who] ?? [6.6, -73.4, 3];
  return { eye: { x: eye[0], y: eye[1], r: eye[2], slit: who === "cat" || who === "fox", line: own === "mask" || own === "panda" || skin < 0.4 ? 0.04 : 0.1, bare: true }, mouth: { owl: "beak", penguin: "beak", duck: "bill", frog: "wide" }[who] ?? "snout", at: { cat: -61.5, dog: -62.4, fox: -58.4, bear: -61.6, panda: -61.6, koala: -59.4, pig: -58.6, sheep: -60.6, rabbit: -61, mouse: -61 }[who] ?? -61.4 };
}
/** Beaks, bills and wide mouths, which open and shut by themselves. */
export function animalMouth(p, kind, open) {
  if (kind === "beak") { p.shape([[-2.8, -70], [2.8, -70], [0, -62.5]], 0.62); p.line(0, -69, 0, -64, 0.4, 0.4); if (open) p.shape([[-2, -64], [2, -64], [0, -60.5]], 0.1); }
  if (kind === "bill") { if (open) { p.el(0, -61, 8, 3.4, 0.56, 0); p.el(0, -62.4, 7, 2.4, 0.1, 0); } p.shape([[-4, -71], [4, -71], [12, -65], [10, -62.6], [-10, -62.6], [-12, -65]], 0.7); p.line(-11, -63, 11, -63, 0.4, 0.5); for (const s of [-1, 1]) p.dot(s * 2, -68.6, 0.7, 0.16); }
  if (kind === "wide") { if (open) p.each(0, -66, 11, 7, (_, y) => (y < -65 ? null : 0.1)); else p.bow(0, -65, 12, 4, 0.08, 0.7); }
}
export const furred = (skin) => max(0.2, skin);
