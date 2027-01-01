// The searchlight, in a match. It isn't on anybody's side: it goes up and down the field, stops on whoever it finds, and everybody who'd shoot at them can see them. No drawing in here.
import { clear, covers, offBeam, path, tallOf } from "./blackout-rules.js";

const { atan2, cos, hypot, max, min, sin } = Math;
const SPARED = 7; // seconds before it'll stop on the same one again

/** One set going, for a place that has one. */
export const lit = ({ job, match }) => (match?.beam ? { ...job.sweep, ...match.beam, on: true, at: [...match.beam.route[0]], leg: 1, held: 0, who: null, got: false, near: false, in: false } : null);
/** Whether it can get at somebody where they are. */
const bare = (s, o) => clear(o.x, (o.you ? o.top : tallOf(o)) - 0.45, o.z, s.x, s.y, s.z);
const on = (s, o) => offBeam(s, o.x, (o.you ? o.top : tallOf(o)) - 0.45, o.z) < s.half && bare(s, o);

/** Somewhere near that it doesn't reach, and not out of the way of whoever they're fighting, because they're not fighting anybody. */
function shade(w, e) {
  const s = w.sweep, near = covers().map(([x, z]) => [x, z, hypot(x - e.x, z - e.z)]).filter(([, , d]) => d > 1 && d < 13).sort((a, b) => a[2] - b[2]).find(([x, z]) => !clear(x, 1.2, z, s.x, s.y, s.z));
  if (!near) return; const way = path(e.x, e.z, near[0], near[1], null, e.y); if (way.length) Object.assign(e, { goal: [near[0], near[1]], way, stay: 1 + w.random(), after: true, wait: 0, crept: false });
}
/** One step of it. `tell(x, z, far, who)` lets whoever's against somebody know where they are, and `news(text)` is the strip. */
export function beam(w, dt, { tell, news }) {
  const s = w.sweep; if (!s?.on) return;
  const all = [w.me, ...w.crew].filter((o) => !o.dead), you = w.me; if (s.who?.dead) s.who = null;
  let to = s.route[s.leg], pace = s.pace;
  if (s.who) {
    s.for += dt; const seen = bare(s, s.who); s.lost = seen ? 0 : s.lost + dt; if (seen) { to = [s.who.x, s.who.z]; pace = 9; } else to = s.at; // it stops where it last had them
    if (on(s, s.who) && (s.call -= dt) <= 0) { s.call = 1.3; tell(s.who.x, s.who.z, s.far, s.who); }
    if (s.lost > 1.4 || s.for > s.keep) { s.who.spared = w.time + SPARED; if (s.who === you) w.events.push({ type: "sweep" }); s.who = null; s.held = 0; }
  } else {
    const found = all.find((o) => w.time > (o.spared ?? 4) && on(s, o)); s.held = found ? s.held + dt : max(0, s.held - dt);
    if (found && s.held > s.spare) {
      Object.assign(s, { who: found, for: 0, lost: 0, call: 1.3 }); tell(found.x, found.z, s.far, found);
      if (found === you) { w.events.push({ type: "caught" }); news("The light’s on you. Get behind something."); }
      else if (!found.foe) { if (w.time > 35 && found.k.far > 15 && w.random() < 0.3) found.shy = w.time + 0.9; else shade(w, found); } // they get out of it, or have had enough of it
    }
  }
  for (const e of w.crew) {
    if (!e.shy || e.dead || e.foe) { e.shy = 0; continue; }
    e.way = []; e.wait = 0.4; e.facing = [s.x, s.z]; if (w.time < e.shy) continue; e.shy = 0; const y = tallOf(e) - 0.35; if (!clear(e.x, y, e.z, s.x, s.y, s.z)) continue;
    const a = atan2(s.x - e.x, s.z - e.z), at = [s.x, s.y, s.z]; Object.assign(e, { flash: 1, loud: 1, mag: max(0, e.mag - 1) }); s.on = false; s.who = null;
    w.events.push({ type: "theirs", e, through: [], hit: false, from: [e.x + sin(a) * 0.6, y, e.z + cos(a) * 0.6], at, normal: null, stuff: null, out: 0, glass: false, past: false }, { type: "lamp", at }, { type: "blind" }); tell(e.x, e.z, 50, e); news(`${e.name} shot the searchlight out.`); Object.assign(s, { got: false, near: false, in: false }); return;
  }
  const [dx, dz] = [to[0] - s.at[0], to[1] - s.at[1]], d = hypot(dx, dz), go = min(d, pace * dt); if (d > 1e-6) { s.at[0] += (dx / d) * go; s.at[1] += (dz / d) * go; }
  if (!s.who && d < 0.2) s.leg = (s.leg + 1) % s.route.length;
  const off = you.dead ? 9 : offBeam(s, w.x, w.eye - 0.45, w.z), see = !you.dead && bare(s, you);
  s.in = see && off < s.half; s.got = s.who === you; s.near = see && !s.in && !s.who && off < s.half * 3.4 && off < (s.was ?? 9) - 1e-6; s.was = off;
}
/** Whether somebody who's behind something now should let it go by before they set off across the open. */
export function waits(w, e) {
  const s = w.sweep; if (!s?.on || e.foe || e.after || (e.y ?? 0) > 1 || !e.way.length) return false;
  if (w.time < (e.look0 ?? 0)) return e.held0; e.look0 = w.time + 0.3;
  const [x, z] = e.way[0], d = hypot(x - e.x, z - e.z) || 1, k = min(1, 6 / d), a = [e.x + (x - e.x) * k, e.z + (z - e.z) * k], close = hypot(s.at[0] - a[0], s.at[1] - a[1]) < 10 && clear(a[0], 1.2, a[1], s.x, s.y, s.z);
  e.held0 = close && !clear(e.x, 1.2, e.z, s.x, s.y, s.z) && (e.patient ?? 0) < 5; e.patient = e.held0 ? (e.patient ?? 0) + 0.3 : close ? e.patient : 0; return e.held0;
}
