import { write, wideOf } from "@/lib/high-street-letters";

const ACROSS = 150; // degrees from one end to the other
export const COMPASS_HIGH = 25;
const turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Which way something is from where you're looking: 0 ahead, and up to PI either way, with right more than 0. */
export const wayTo = (w, { x, z }) => -turned(Math.atan2(-(x - w.x), -(z - w.z)) - w.yaw);

/** The strip along the top: which way you're facing, where you're going and how far, and where anybody who's just hit you is. */
export function drawCompass(g, wide, w, goals) {
  const px = (x, y, a, b, v) => {
    const n = Math.round(Math.min(1, v) * 255);
    g.fillStyle = `rgb(${n},${n},${n})`;
    g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
  };
  const pen = { rect: px };
  const mid = wide / 2;
  const per = wide / ((ACROSS * Math.PI) / 180);
  const inked = (x, y, words, v) => {
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) write(pen, x + a, y + b, words, 0.03, 1, 1);
    write(pen, x, y, words, v, 1, 1);
  };
  g.clearRect(0, 0, wide, COMPASS_HIGH);
  for (let i = 0; i < 24; i += 1) {
    const x = mid - turned((-i * Math.PI) / 12 - w.yaw) * per;
    if (x < 5 || x > wide - 5) continue;
    if (i % 6 === 0) inked(Math.round(x) - 2, 1, "NESW"[i / 6], 0.95);
    else {
      const long = i % 3 ? 3 : 5;
      px(x - 1, 8 - long, 3, long + 1, 0.03);
      px(x, 8 - long, 1, long, i % 3 ? 0.62 : 0.85);
    }
  }
  px(0, 9, wide, 3, 0.03);
  px(1, 10, wide - 2, 1, 0.8);
  // Shots, in Last One Up: a bright upright where each came from, fading.
  for (const shot of w.shots ?? []) {
    const left = 1 - (w.time - shot.at) / 1.6;
    if (left <= 0) continue;
    const x = Math.max(3, Math.min(wide - 4, mid + wayTo(w, shot) * per));
    px(x - 1, 11, 4, 6, 0.03);
    px(x, 11, 2, 5, 0.35 + left * 0.65);
  }
  // Whoever's close in Dead Hours, as ticks underneath, longer the nearer they are.
  if (w.hours) for (const e of w.crew) {
    const far = Math.hypot(e.x - w.x, e.z - w.z);
    if (e.dead || far > 11) continue;
    const x = Math.max(3, Math.min(wide - 4, mid + wayTo(w, e) * per));
    const long = far < 4 ? 5 : far < 7 ? 3 : 2;
    px(x - 1, 12, 4, long + 1, 0.03);
    px(x, 12, 2, long, 0.9);
  }
  // Whoever hit you, thick and bright, and against the end if they're behind.
  for (const hit of w.hits) {
    const left = 1 - (w.time - hit.at) / 2.4;
    if (left <= 0) continue;
    const x = Math.max(6, Math.min(wide - 6, mid + wayTo(w, hit) * per));
    px(x - 6, 6, 12, 7, 0.03);
    px(x - 5, 7, 10, 5, 0.45 + left * 0.55);
  }
  let near = null;
  for (const goal of goals) {
    const way = wayTo(w, goal);
    const x = Math.round(Math.max(5, Math.min(wide - 5, mid + way * per)));
    for (let k = 0; k < 5; k += 1) px(x - k - 1, 7 + k, k * 2 + 3, 2, 0.03);
    for (let k = 0; k < 4; k += 1) px(x - k, 8 + k, k * 2 + 1, 1, 1);
    if (!near || Math.abs(way) < near.off) near = { off: Math.abs(way), x, far: Math.hypot(goal.x - w.x, goal.z - w.z) };
  }
  if (near) {
    const words = `${Math.round(near.far)} M`;
    const long = wideOf(words, 1);
    inked(Math.max(1, Math.min(wide - long - 1, near.x - Math.floor(long / 2))), 16, words, 1);
  }
}
