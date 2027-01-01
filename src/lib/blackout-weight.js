// How a gun sits in your hands once it's gone off. Each one's a weight on a spring: pushed back and thrown up by the shot, and then it settles in its own time.
// It's only what you see of it. Where the next shot goes is in the rules, and none of this touches that.
const { abs, min } = Math;
/** `back` is metres, `up` and `roll` turns, `stiff` how hard it's held, `slack` how much it swings about before it's still (1 is not at all), `lag` how slowly it follows you round. */
export const HEFT = {
  rifle: { back: 0.036, up: 0.05, roll: 0.02, stiff: 20, slack: 0.62, lag: 11 },
  smg: { back: 0.02, up: 0.022, roll: 0.018, stiff: 27, slack: 0.7, lag: 14 },
  pistol: { back: 0.036, up: 0.11, roll: 0.02, stiff: 23, slack: 0.66, lag: 17 },
  revolver: { back: 0.052, up: 0.2, roll: 0.045, stiff: 15, slack: 0.6, lag: 14 },
  long: { back: 0.085, up: 0.12, roll: 0.03, stiff: 11.5, slack: 0.58, lag: 7.5 },
  shotgun: { back: 0.095, up: 0.15, roll: 0.05, stiff: 11, slack: 0.55, lag: 8.5 },
  stub: { back: 0.09, up: 0.27, roll: 0.08, stiff: 11.5, slack: 0.55, lag: 12 },
};
export const createWeight = () => ({ kind: "rifle", at: [0, 0, 0], go: [0, 0, 0] });
/** It's gone off. `side` is which way it rolls, from -1 to 1. */
export function fired(m, kind, side = 1) {
  const h = HEFT[kind]; m.kind = kind;
  [h.back, h.up, h.roll * side].forEach((much, i) => { m.go[i] += much * h.stiff * 2.1; });
}
/** Moves it on, and gives back { back, up, roll }. */
export function settle(m, dt) {
  const { stiff, slack } = HEFT[m.kind]; let left = min(dt, 0.1);
  while (left > 0) { const h = min(left, 1 / 240); left -= h; for (const i of [0, 1, 2]) { m.go[i] += (-stiff * stiff * m.at[i] - 2 * slack * stiff * m.go[i]) * h; m.at[i] += m.go[i] * h; if (abs(m.at[i]) < 1e-6 && abs(m.go[i]) < 1e-5) m.at[i] = m.go[i] = 0; } }
  return { back: m.at[0], up: m.at[1], roll: m.at[2] };
}
