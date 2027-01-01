// The airfield's ground, as the graphics chip works it out: slabs of concrete with tar run into the joints, the paint that's left
// on them, and grass wherever there isn't any. It goes into what draws the road and the land. Nothing here is asked anywhere else. No React.

/** `paved` is how many pieces of concrete there are: see fieldMap. `slabAt` is where each is and which way it lies, and `slabIs` half its length and width, and how round its corners are. */
export const FIELD = `
uniform int paved; uniform vec4 slabAt[16]; uniform vec4 slabIs[16]; uniform vec4 calledAs[4]; uniform sampler2D glyphs;
float slabGap(vec2 p, int n, out vec2 q) { vec2 d = p - slabAt[n].xy; q = vec2(dot(d, slabAt[n].zw), d.x * slabAt[n].w - d.y * slabAt[n].z); vec2 e = abs(q) - slabIs[n].xy + slabIs[n].z; return length(max(e, 0.)) + min(0., max(e.x, e.y)) - slabIs[n].z; }
float concreteGap(vec2 p) { float least = 999.; vec2 q; for (int n = 0; n < paved; n++) least = min(least, slabGap(p, n, q)); return least; }
float bar(float off, float px) { return sat(off / px + .5); } // how much of a dot is inside something, \`off\` metres from its edge
float figure(int which, vec2 at, float px) { if (at.x < 0. || at.x > 1. || at.y < 0. || at.y > 1.) return 0.; float deep = texture(glyphs, vec2((float(which) + clamp(at.x, .03, .97)) / 15., at.y)).r - .5; return sat(deep * 5. / max(px * .5, .12) * .35 + .5); }
/** What's painted on a runway here. q is how far along it and across it, from the middle. */
float runwayPaint(vec2 q, vec2 half2, vec4 named, float px) {
  float e = half2.x - abs(q.x), v = abs(q.y), paint = 0.;
  if (e > 66.) paint = bar(min(.45 - v, 15. - abs(mod(q.x, 50.) - 25.)), px);
  paint = max(paint, bar(.45 - abs(v - half2.y + 1.3), px) * step(3., e));
  if (e > 5. && e < 36.) paint = max(paint, bar(min(min(13. - abs(e - 20.5), half2.y - 3. - v), min(v - 1.8, .9 - abs(mod(v - 1.8, 3.6) - 1.8))), px));
  if (e > 42. && e < 58.) { float s = q.x < 0. ? q.y : -q.y; vec2 mine = q.x < 0. ? named.xy : named.zw; float first = s < 0. ? 1. : 0.; vec2 at = vec2((s + (s < 0. ? 7.6 : -.9)) / 6.7, (e - 44.) / 12.); paint = max(paint, figure(int(first > .5 ? mine.x : mine.y), at, px / 12.)); }
  if (e > 112. && e < 160.) paint = max(paint, bar(min(21. - abs(e - 136.), 2. - abs(v - 8.)), px));
  return paint;
}
/**
 * The ground here: how bright it is of itself, how much paint's on it, how wet it lies, and how far onto the concrete it is, from 0 to 1.
 * \`plain\` is how bright the grass would be, and \`bare\` keeps paint off: where the course runs, the runway's was blacked out.
 */
vec4 fieldAt(vec2 p, float px, float plain, float bare) {
  float least = 999., paint = 0., old = 0., streaks = 0.; vec2 q = p, on = p, runs = vec2(0.); int which = -1;
  for (int n = 0; n < paved; n++) { vec2 mine; float gap = slabGap(p, n, mine); if (gap < least && (which < 0 || least > 0. || n >= 4)) { if (!(which >= 0 && which < 4 && least < 0.)) { on = mine; which = n; } } least = min(least, gap);
    if (n < 4 && gap < 1.) { if (bare < .5 && n < 3) paint = max(paint, runwayPaint(mine, slabIs[n].xy, calledAs[n], px)); float e = slabIs[n].x - abs(mine.x); streaks = max(streaks, bell(mine.y / 7.) * smoothstep(40., 90., e) * smoothstep(330., 170., e)); runs = mine; } }
  float fine = sat(.03 / px), some = sat(.12 / px), near = sat(.35 / px), wide = sat(3. / px);
  float ragged = least + (lumps(p.x * 2.3, p.y * .9) - .5) * 2.2 * sat(1.5 / px) + (speck(p.x * 3., p.y * 3.) - .5) * .5 * some, hard = sat(.5 - ragged / max(px * 1.4, .12));
  // Long grass and short, in the broad bands it was last cut in.
  float band = smoothstep(-.12, .12, sin((p.x * .87 + p.y * .49) / 4.6)) - .5, patches = lumps(p.x * .55, p.y * .21) - .5, tufts = lumps(p.x * 9., p.y * 3.1) - .5;
  float grass = plain * (1. + band * .13 * sat(4. / px) + patches * .75 + tufts * .5 * some); if (hard < .002) return vec4(grass, 0., 0., 0.);
  // Slabs six metres by four and a half, no two quite the same, with tar in the joints.
  bool strip = which < 4; vec2 size2 = strip ? vec2(6., 4.6) : vec2(5., 5.), cell = floor(on / size2), in2 = on - cell * size2; vec2 joint = min(in2, size2 - in2); float wob = (speck(on.x * 2.2, on.y * 2.2) - .5) * .05 * near;
  float own = hash(cell.x + float(which) * 31. + 900., cell.y + 700.), tone = .36 + (own - .5) * .1 * sat(8. / px) + (lumps(p.x * 1.3, p.y * .55) - .5) * .16;
  tone += (mix(.5, speck(p.x * 11., p.y * 9.), some) - .5) * .05 + (mix(.5, speck(p.x * 70., p.y * 63.), fine) - .5) * .09;
  float seam = min(joint.x, joint.y) + wob, tar = bar(.055 - seam, max(px, .02)) * sat(.16 / px + .12); tone = mix(tone, .1, tar * .85);
  // Here and there one's broken across, and something's growing in it.
  if (own > .72 && px < .25) { float k = own * 71., line = abs(in2.x - size2.x * (.3 + fract(k) * .4) - (lumps(on.y * 7. + k * 9., k) - .5) * 2.6 - (in2.y - size2.y * .5) * (fract(k * 3.) - .5) * 1.4); tone = mix(tone, .12, bar(.03 - line, max(px, .012)) * .8); }
  float weeds = sat((speck(on.x * 1.7 + 9., on.y * 1.7) - .62) * 5.) * sat(1. - seam / (.05 + .22 * speck(on.x * 5., on.y * 5.))) * near; tone = mix(tone, plain * 1.15, weeds * .9);
  float oil = smoothstep(.62, .7, lumps(p.x * 2.9 + 700., p.y * 1.1 + 30.)) * (strip ? .35 : .8); tone *= 1. - .34 * oil;
  tone *= 1. - .42 * streaks * (.4 + .6 * lumps(runs.x * .6, runs.y * 9.)); if (bare > .5) tone *= .9;
  old = sat(1.25 - sat((lumps(p.x * 6.1 + 90., p.y * 2.3) - .46) * 6.) * .75 - sat((speck(p.x * 8., p.y * 8.) - .7) * 4.) * .5 * some); paint *= old * (1. - tar * .7) * hard; tone = mix(tone, .8, paint * .9);
  float low2 = lumps(p.x * 1.9 + 50., p.y * .8 + 12.) * .7 + (1. - sat(seam / 1.4)) * .09 * near + own * .05, pools = sat((low2 - .44) * 7.) * hard;
  if (snow > .05) { float drift = smoothstep(.25, .6, lumps(p.x * 2.1 + tick * .02, p.y * .6) + (speck(p.x * 4., p.y * 4.) - .5) * .16 * some); tone = mix(tone, .78 + (mix(.5, speck(p.x * 9., p.y * 9.), some) - .5) * .1, snow * (.55 + .45 * drift)); paint *= 1. - snow * .8; }
  return vec4(mix(grass, tone, hard), paint, pools, hard);
}
`;
