// What a shot does to one of the zombies besides hurting it. An arm comes off, and there's less to grab you with. A leg goes, and it
// comes after you along the ground. The biggest keep theirs, but a few in the legs slow them down. No drawing in here.
import { tallOf } from "./blackout-rules.js";
const { abs, cos, min, sin } = Math;
/** What it takes: left arm, right arm, left leg, right leg. */
const TAKES = [46, 46, 52, 52], WEAK = { runner: 0.7, crawler: 0.8 }, LIMP = { big: 200, smith: 700 };
/** How much of a shot in the arm or the leg goes toward finishing them. */
const ARM = 0.8, LEG = 0.65;
/** With no arms, one arm, or both: how long a grab takes them, how much it hurts, and how well they drag themselves along. */
const LESS = { grab: [1, 1.45, 2], hurt: [1, 0.6, 0.4], crawl: [1, 0.62, 0.3], tear: [1, 0.6, 0.35] };
export const armsOff = (e) => (e.off ? Number(Boolean(e.off[0])) + Number(Boolean(e.off[1])) : 0);
/** Whether they're along the ground, the ones who always are and the ones you put there. */
export const isLow = (e) => e.kind === "crawler" || Boolean(e.low);
/** What's left of somebody's `what`: 1 is all of it. */
export const leftTo = (e, what) => LESS[what][armsOff(e)];
/** Which part of them a shot landed on: 0 and 1 are arms, 2 and 3 are legs, and -1 is none of those. */
export function partAt(e, [x, y, z]) {
  const c = cos(e.yaw), s = sin(e.yaw), [dx, dz] = [x - e.x, z - e.z], across = dx * c - dz * s, ahead = -dx * s - dz * c, side = across > 0 ? 1 : 0, up = y - (e.y ?? 0), tall = tallOf(e) - (e.y ?? 0);
  if (e.tall < -0.5) return ahead > 0.12 && abs(across) > 0.09 ? side : ahead < -0.72 ? 2 + side : -1;
  if (up < tall * 0.47) return 2 + side;
  return up < tall * 0.86 && abs(across) > 0.15 * (e.wide ?? 1) ? side : -1;
}
/** A shot worth `much` lands at `at`, going `way`. Gives back how much of it counts toward finishing them. */
export function limb(w, e, at, much, way) {
  const part = partAt(e, at), leg = part > 1;
  if (part < 0 || e.off?.[part]) return 1;
  if (LIMP[e.kind]) { if (leg) { e.limp = min(1, (e.limp ?? 0) + much / LIMP[e.kind]); return 0.8; } return 1; }
  e.worn ??= [0, 0, 0, 0];
  e.worn[part] += much;
  if (e.worn[part] < TAKES[part] * (WEAK[e.kind] ?? 1)) return leg ? LEG : ARM;
  e.off = [0, 1, 2, 3].map((k) => Boolean(k === part || e.off?.[k]));
  if (leg && !isLow(e)) { e.low = true; e.rest = 0.9; e.grab = 0; e.climb = null; }
  w.events.push({ type: "limb", e, part, x: e.x, z: e.z, at, way });
  return leg ? LEG : ARM;
}
