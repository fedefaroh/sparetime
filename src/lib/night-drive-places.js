// The things you'd know a road by: a chapel, a phone box, a lighthouse, a hangar, the mast, the sheep. Each stands on [x, y] at `s` pixels to a metre. No React.
import { drawSprite, plant } from "./night-drive-scenery.js";

const DRAWN = {
  chapel(p, x, y, s, tone, floor) {
    const roof = tone * 0.5;
    p.shape([[x - 1 * s, y - 3.4 * s], [x + 4 * s, y - 6.6 * s], [x + 9 * s, y - 3.4 * s]], roof, floor);
    p.rect(x - 0.6 * s, y - 3.4 * s, 9.2 * s, 3.4 * s, tone, floor);
    for (const at of [2.6, 4.7, 6.8]) {
      p.rect(x + at * s, y - 2.6 * s, 0.7 * s, 1.5 * s, 0.86, floor);
      p.disc(x + (at + 0.35) * s, Math.min(floor - 1, y - 2.6 * s), 0.35 * s, 0.86);
      p.rect(x + (at + 0.3) * s, y - 2.9 * s, Math.max(1, 0.08 * s), 1.8 * s, 0.1, floor);
    }
    p.rect(x - 3 * s, y - 7.4 * s, 2.9 * s, 7.4 * s, tone * 1.15, floor);
    p.shape([[x - 3.2 * s, y - 7.4 * s], [x - 1.55 * s, y - 11 * s], [x + 0.1 * s, y - 7.4 * s]], roof, floor);
    p.rect(x - 1.6 * s, y - 12 * s, Math.max(1, 0.12 * s), 1.2 * s, tone, floor);
    p.rect(x - 1.9 * s, y - 11.7 * s, Math.max(1, 0.7 * s), Math.max(1, 0.12 * s), tone, floor);
    p.rect(x - 1.95 * s, y - 6.5 * s, 0.8 * s, 1.1 * s, 0.03, floor);
    p.rect(x - 2.1 * s, y - 2.2 * s, 1.1 * s, 2.2 * s, 0.03, floor);
  },
  phone(p, x, y, s, tone, floor) {
    p.glow(x, y - 1.4 * s, Math.min(46, 2.6 * s), 0.34, floor);
    p.rect(x - 0.52 * s, y - 2.5 * s, 1.04 * s, 2.5 * s, 0.12 + tone * 0.4, floor);
    p.rect(x - 0.38 * s, y - 2.1 * s, 0.76 * s, 1.7 * s, 0.94, floor);
    for (let bar = 0; bar < 4; bar += 1) p.rect(x - 0.38 * s, y - (2.1 - bar * 0.44) * s, 0.76 * s, Math.max(1, 0.05 * s), 0.12, floor);
    p.rect(x - 0.03 * s, y - 2.1 * s, Math.max(1, 0.06 * s), 1.7 * s, 0.12, floor);
    p.rect(x - 0.44 * s, y - 2.36 * s, 0.88 * s, Math.max(1, 0.16 * s), 0.8, floor);
  },
  shelter(p, x, y, s, tone, floor) {
    p.rect(x - 1.7 * s, y - 2.2 * s, 3.4 * s, 2.2 * s, tone * 0.5 + 0.08, floor);
    p.glow(x, y - 1.9 * s, Math.min(50, 2.4 * s), 0.4, floor);
    p.rect(x - 1.9 * s, y - 2.45 * s, 3.8 * s, 0.26 * s, tone * 1.2, floor);
    p.rect(x + 0.6 * s, y - 1.9 * s, 0.8 * s, 1.2 * s, 0.9, floor);
    p.rect(x + 0.7 * s, y - 1.6 * s, 0.6 * s, Math.max(1, 0.1 * s), 0.2, floor);
    p.rect(x - 1.4 * s, y - 0.55 * s, 1.8 * s, Math.max(1, 0.14 * s), 0.04, floor);
    for (const post of [-1.7, 1.6]) p.rect(x + post * s, y - 2.2 * s, Math.max(1, 0.12 * s), 2.2 * s, 0.05, floor);
  },
  barn(p, x, y, s, tone, floor) {
    p.shape([[x - 5 * s, y - 3.6 * s], [x - 3.8 * s, y - 5.8 * s], [x, y - 7 * s], [x + 3.8 * s, y - 5.8 * s], [x + 5 * s, y - 3.6 * s]], tone * 0.6, floor);
    p.rect(x - 4.6 * s, y - 3.6 * s, 9.2 * s, 3.6 * s, tone, floor);
    if (s > 3) for (let plank = -4; plank < 5; plank += 1) p.rect(x + plank * s, y - 3.6 * s, 1, 3.6 * s, tone * 0.72, floor);
    p.rect(x - 1.5 * s, y - 3 * s, 3 * s, 3 * s, 0.04, floor);
    p.rect(x + 0.7 * s, y - 3 * s, 0.35 * s, 3 * s, 0.9, floor);
    p.rect(x - 0.5 * s, y - 5.4 * s, s, s, 0.04, floor);
  },
  stone(p, x, y, s, tone, floor) {
    p.shape([[x - 0.75 * s, y], [x - 0.62 * s, y - 2.3 * s], [x - 0.1 * s, y - 3 * s], [x + 0.5 * s, y - 2.6 * s], [x + 0.72 * s, y]], (at) => tone * (at < x ? 1.35 : 0.8), floor);
  },
  signpost(p, x, y, s, tone, floor) {
    p.rect(x - 0.06 * s, y - 2.7 * s, Math.max(1, 0.13 * s), 2.7 * s, tone, floor);
    for (const [turn, up, words] of [[1, 2.65, "MAST"], [-1, 2.2, "TOWN"]]) {
      const tip = x + turn * 1.6 * s;
      p.shape([[x, y - up * s], [tip - turn * 0.25 * s, y - up * s], [tip, y - (up - 0.17) * s], [tip - turn * 0.25 * s, y - (up - 0.34) * s], [x, y - (up - 0.34) * s]], Math.min(0.95, tone * 1.9), floor);
      if (s > 17) p.text(Math.min(x, tip) + 0.35 * s, y - up * s + 0.17 * s - 2, words, 0.05);
    }
  },
  lighthouse(p, x, y, size, tone, floor, eyes, turn, tick) {
    const s = size * 1.5;
    const night = Math.min(1, 0.4 + tone * 0.9); // it lights its own walls
    // The rock it's on, with the sea breaking round it, and the keeper's cottage.
    drawSprite(p, plant("rocks", 1), x + 2 * s, y + 0.6 * s, 7 * s, 0.35 + tone, 0, 0, floor);
    const ground = y - 3.6 * s;
    p.shape([[x + 2.4 * s, ground - 2.6 * s], [x + 3.6 * s, ground - 4.4 * s], [x + 8 * s, ground - 4.4 * s], [x + 9.2 * s, ground - 2.6 * s]], (at, row) => tone * (Math.floor(row / Math.max(2, 0.4 * s)) % 2 ? 0.5 : 0.38), floor);
    p.rect(x + 2.8 * s, ground - 2.6 * s, 6 * s, 2.8 * s, night * 0.82, floor);
    p.rect(x + 7 * s, ground - 5.4 * s, 0.8 * s, 1.5 * s, night * 0.6, floor);
    for (const at of [3.5, 7]) {
      p.rect(x + at * s, ground - 1.9 * s, 1.1 * s, 1.1 * s, 0.95, floor);
      p.rect(x + (at + 0.5) * s, ground - 1.9 * s, Math.max(1, 0.1 * s), 1.1 * s, 0.2, floor);
    }
    p.rect(x + 5.3 * s, ground - 1.9 * s, 0.9 * s, 2 * s, 0.08, floor);
    // The tower is round: lit down one side.
    p.shape([[x - 2 * s, ground + 0.4 * s], [x - 1.25 * s, ground - 13 * s], [x + 1.25 * s, ground - 13 * s], [x + 2 * s, ground + 0.4 * s]], (at, row) => {
      const up = (ground - row) / s;
      const round = (at - x) / (s * (2 - up * 0.058));
      return (up > 4 && up < 7 ? 0.3 : 1) * night * (0.95 - Math.max(0, round + 0.2) * 0.6 - Math.max(0, -round - 0.6) * 0.5);
    }, floor);
    for (const up of [2.6, 8.6, 11]) p.rect(x - 0.35 * s, ground - up * s, Math.max(1, 0.5 * s), Math.max(1, 0.8 * s), 0.1, floor);
    p.rect(x - 1.9 * s, ground - 13.4 * s, 3.8 * s, Math.max(1, 0.45 * s), night * 0.7, floor);
    for (let k = -4; k < 5; k += 1) p.rect(x + k * 0.44 * s, ground - 14.2 * s, Math.max(1, 0.07 * s), 0.8 * s, night * 0.8, floor);
    p.rect(x - 0.95 * s, ground - 15.4 * s, 1.9 * s, 2 * s, 0.97, floor);
    p.rect(x - 0.05 * s, ground - 15.4 * s, Math.max(1, 0.1 * s), 2 * s, 0.4, floor);
    p.shape([[x - 1.25 * s, ground - 15.4 * s], [x - 0.5 * s, ground - 16.5 * s], [x + 0.5 * s, ground - 16.5 * s], [x + 1.25 * s, ground - 15.4 * s]], 0.14 + tone * 0.3, floor);
    // Its beam comes round, and for a moment it's looking at you.
    const swing = Math.cos(tick * 0.02);
    const round = Math.max(0, Math.sin(tick * 0.02)) ** 6;
    const lamp = ground - 14.4 * s;
    for (const way of [-1, 1]) {
      const long = Math.abs(swing) * p.width * 0.4;
      for (let k = 1; k < long; k += 1) for (let half = Math.min(9, 1 + k * 0.035), j = -half; j <= half; j += 1) if (lamp + j < floor) p.add(x + way * k, lamp + j, 0.16 * (1 - k / long) * (1 - Math.abs(j) / (half + 1)));
    }
    p.glow(x, lamp, Math.max(6, Math.min(150, (5 + round * 9) * s)), 0.4 + round * 0.55, floor);
  },
  rocks(p, x, y, s, tone, floor) {
    drawSprite(p, plant("rocks", 2), x, y + 0.4 * s, 4 * s, 0.3 + tone * 0.9, 0, 0, floor);
  },
  stack(p, x, y, s, tone, floor) {
    drawSprite(p, plant("rocks", 3), x, y + 0.6 * s, 9 * s, 0.28 + tone * 0.8, 0, 0, floor);
  },
  boat(p, x, y, s, tone, floor) {
    p.shape([[x - 3 * s, y - 1.5 * s], [x - 2.2 * s, y], [x + 2.2 * s, y], [x + 3.4 * s, y - 1.8 * s]], tone * 1.5, floor);
    p.rect(x - 1.6 * s, y - 2.6 * s, 1.8 * s, 1.2 * s, tone, floor);
    p.rect(x - 1.2 * s, y - 2.3 * s, 0.6 * s, 0.5 * s, 0.85, floor);
    p.rect(x + 0.7 * s, y - 5.4 * s, Math.max(1, 0.12 * s), 4 * s, tone, floor);
  },
  cabin(p, x, y, s, tone, floor) {
    p.shape([[x - 4 * s, y - 2.6 * s], [x, y - 5.6 * s], [x + 4 * s, y - 2.6 * s]], tone * 0.55, floor);
    p.rect(x - 3.3 * s, y - 2.8 * s, 6.6 * s, 2.8 * s, (at, row) => (Math.floor((y - row) / Math.max(2, 0.4 * s)) % 2 ? tone : tone * 0.75), floor);
    p.rect(x - 2.4 * s, y - 2.1 * s, 1.5 * s, 1.1 * s, 0.92, floor);
    p.rect(x - 1.7 * s, y - 2.1 * s, Math.max(1, 0.1 * s), 1.1 * s, 0.1, floor);
    p.rect(x + 0.7 * s, y - 2 * s, 1.1 * s, 2 * s, 0.04, floor);
    p.glow(x - 1.6 * s, y - 1.6 * s, Math.min(40, 2.6 * s), 0.25, floor);
  },
  logs(p, x, y, s, tone, floor) {
    for (const [row, count] of [[0, 4], [1, 3], [2, 2]]) for (let k = 0; k < count; k += 1) {
      const [lx, ly] = [x + (k - (count - 1) / 2) * 0.9 * s, y - (0.45 + row * 0.75) * s];
      if (ly + 0.4 * s < floor) p.disc(lx, ly, 0.43 * s, tone * 1.5);
      if (s > 4 && ly < floor) p.disc(lx, ly, 0.18 * s, tone * 0.6);
    }
  },
  hangar(p, x, y, s, tone, floor) {
    const roof = Array.from({ length: 11 }, (_, i) => [x - Math.cos((i / 10) * Math.PI) * 11 * s, y - (3.4 + Math.sin((i / 10) * Math.PI) * 5) * s]);
    p.shape([[x - 11 * s, y], ...roof, [x + 11 * s, y]], tone, floor);
    p.rect(x - 7.5 * s, y - 5.4 * s, 15 * s, 5.4 * s, 0.045, floor);
    p.rect(x - 7.5 * s, y - 5.4 * s, 3.4 * s, 5.4 * s, tone * 0.7, floor);
    if (s > 2) p.text(x - 3, y - 7.4 * s, "3", tone * 2.4, Math.max(1, Math.round(s / 5)));
    p.rect(x + 5 * s, y - 6.4 * s, Math.max(1, 0.6 * s), Math.max(1, 0.4 * s), 1, floor);
    p.glow(x + 5.3 * s, y - 6 * s, Math.min(50, 4 * s), 0.35, floor);
  },
  plane(p, x, y, s, tone, floor) {
    p.shape([[x - 6 * s, y - 1.7 * s], [x - 5.4 * s, y - 2.5 * s], [x + 3.6 * s, y - 2.9 * s], [x + 5 * s, y - 2.1 * s], [x + 3.6 * s, y - 1.4 * s]], tone * 1.5, floor);
    p.shape([[x - 6 * s, y - 2.1 * s], [x - 6.4 * s, y - 4.4 * s], [x - 5.3 * s, y - 4.4 * s], [x - 4 * s, y - 2.3 * s]], tone * 1.2, floor);
    p.shape([[x - 1.4 * s, y - 1.9 * s], [x - 2.6 * s, y - 1 * s], [x + 0.4 * s, y - 1 * s], [x + 1.4 * s, y - 1.9 * s]], tone * 0.8, floor);
    p.rect(x + 1.8 * s, y - 2.75 * s, 1.3 * s, 0.5 * s, 0.05, floor);
    for (const leg of [-1, 2.6]) p.rect(x + leg * s, y - 1.2 * s, Math.max(1, 0.14 * s), 1.2 * s, 0.08, floor);
  },
  sock(p, x, y, s, tone, floor, eyes, turn, tick) {
    const lift = Math.sin(tick * 0.05) * 0.25;
    p.rect(x, y - 6 * s, Math.max(1, 0.14 * s), 6 * s, tone, floor);
    for (let k = 0; k < 4; k += 1) p.rect(x + k * 0.8 * s, y - (6 - k * (0.16 + lift * 0.4)) * s, 0.8 * s, (0.9 - k * 0.14) * s, k % 2 ? tone * 0.6 : tone * 2, floor);
  },
  tower(p, x, y, s, tone, floor) {
    p.rect(x - 2.2 * s, y - 8 * s, 4.4 * s, 8 * s, tone, floor);
    p.shape([[x - 2.6 * s, y - 8 * s], [x - 3.4 * s, y - 10.6 * s], [x + 3.4 * s, y - 10.6 * s], [x + 2.6 * s, y - 8 * s]], 0.5, floor);
    for (let k = -2; k < 3; k += 1) p.rect(x + k * 1.2 * s, y - 10.6 * s, Math.max(1, 0.12 * s), 2.6 * s, 0.05, floor);
    p.rect(x - 3.7 * s, y - 11.1 * s, 7.4 * s, 0.6 * s, tone * 1.2, floor);
    p.rect(x, y - 13 * s, Math.max(1, 0.1 * s), 2 * s, tone, floor);
    p.rect(x - 0.6 * s, y - 2.2 * s, 1.2 * s, 2.2 * s, 0.04, floor);
  },
  mast(p, x, y, s, tone, floor, eyes, turn, tick) {
    const tall = 40;
    for (let j = 0; j < tall * s; j += 1) {
      const row = Math.floor(y - j);
      if (row < 0) break;
      if (row >= floor) continue;
      const half = 1.3 * (1 - j / (tall * s)) * s + 0.4;
      const cross = ((j / Math.max(3, 1.6 * s)) % 1) * 2 - 1;
      for (const at of [-half, half, half * cross, -half * cross]) p.set(x + at, row, tone * (Math.abs(at) === half ? 1.4 : 0.9));
    }
    for (const up of [tall, tall * 0.62, tall * 0.3]) if (y - up * s < floor && tick % 100 < 60) p.glow(x, y - up * s, Math.max(4, Math.min(30, 1.6 * s)), 0.8, floor);
    p.rect(x + 2 * s, y - 2.4 * s, 3 * s, 2.4 * s, tone * 1.2, floor);
    p.rect(x + 3.8 * s, y - 1.8 * s, 0.7 * s, 0.7 * s, 0.9, floor);
  },
  fountain(p, x, y, s, tone, floor, eyes, turn, tick) {
    const light = 0.3 + tone * 0.9;
    p.glow(x, y - 1.6 * s, Math.min(90, 4.5 * s), 0.22, floor);
    // Water coming down all round, a basin, and a wide pool with a stone rim.
    p.rect(x - 0.28 * s, y - 3 * s, 0.56 * s, 2.6 * s, (cx) => light * (cx < x ? 0.8 : 0.5), floor);
    p.shape([[x - 1.5 * s, y - 2.3 * s], [x - 0.5 * s, y - 1.75 * s], [x + 0.5 * s, y - 1.75 * s], [x + 1.5 * s, y - 2.3 * s]], light * 0.8, floor);
    p.rect(x - 1.6 * s, y - 2.42 * s, 3.2 * s, Math.max(1, 0.16 * s), light * 1.3, floor);
    p.shape([[x - 0.6 * s, y - 3 * s], [x, y - 3.5 * s], [x + 0.6 * s, y - 3 * s]], light, floor);
    for (let k = 0; k < 26; k += 1) {
      const [fall, out] = [(tick * 0.022 + k * 0.618) % 1, ((k % 7) - 3) / 3];
      p.rect(x + out * (1.45 + fall * 0.5) * s, y - (2.3 - fall * fall * 1.6) * s, Math.max(1, 0.07 * s), Math.max(1, 0.34 * s), 0.55 + (k % 3) * 0.2, floor);
    }
    p.shape([[x - 3.3 * s, y - 0.75 * s], [x - 3 * s, y], [x + 3 * s, y], [x + 3.3 * s, y - 0.75 * s]], (cx, cy) => light * (Math.floor((cx - x) / s / 0.8 + 90) % 2 ? 0.72 : 0.62) * (cy > y - 0.12 * s ? 0.6 : 1), floor);
    p.rect(x - 3.45 * s, y - 0.92 * s, 6.9 * s, Math.max(1, 0.2 * s), light * 1.35, floor);
  },
  chimney(p, x, y, s, tone, floor) {
    p.shape([[x - 1.5 * s, y], [x - 0.95 * s, y - 25 * s], [x + 0.95 * s, y - 25 * s], [x + 1.5 * s, y]], (cx) => tone * (cx < x - 0.4 * s ? 0.9 : 0.55), floor);
    for (const up of [25, 23.6]) p.rect(x - 1.15 * s, y - up * s, 2.3 * s, Math.max(1, 0.4 * s), tone * 1.2, floor);
  },
  clocktower(p, x, y, s, tone, floor) {
    const wall = (cx, cy) => {
      const [u, v] = [(cx - x) / s, (y - cy) / s];
      const row = Math.floor(v / 0.6);
      const block = u / 1.1 + (row % 2) * 0.5 + 9;
      return tone * (u < -1.2 ? 1.35 : u > 1.3 ? 0.65 : 1) * (s > 7 && (v / 0.6 - row < 0.1 || block - Math.floor(block) < 0.06) ? 0.7 : 1);
    };
    p.rect(x - 2.1 * s, y - 17 * s, 4.2 * s, 17 * s, wall, floor);
    for (const up of [17.3, 13, 9]) p.rect(x - 2.4 * s, y - up * s, 4.8 * s, Math.max(1, 0.35 * s), tone * 1.6, floor);
    // Where the bell hangs, a pointed roof, and a weathercock.
    for (const out of [-1.1, 0.35]) p.rect(x + out * s, y - 16.4 * s, 0.75 * s, 2.7 * s, (cx, cy) => (Math.floor((cy - y) / s / 0.3 + 99) % 2 ? 0.05 : tone * 0.5), floor);
    p.shape([[x - 2.5 * s, y - 17.2 * s], [x, y - 23 * s], [x + 2.5 * s, y - 17.2 * s]], (cx) => tone * (cx < x ? 0.75 : 0.4), floor);
    p.rect(x - 0.05 * s, y - 24.4 * s, Math.max(1, 0.1 * s), 1.6 * s, tone, floor);
    p.rect(x - 0.5 * s, y - 24.2 * s, Math.max(1, s), Math.max(1, 0.12 * s), tone, floor);
    p.glow(x, y - 11 * s, Math.min(60, 4 * s), 0.35, floor);
    if (y - 9.4 * s < floor) {
      p.disc(x, y - 11 * s, 1.6 * s, tone * 1.5);
      p.disc(x, y - 11 * s, 1.38 * s, 0.96);
      if (s > 2) {
        p.line(x, y - 11 * s, x, y - 12.1 * s, 0.03);
        p.line(x, y - 11 * s, x + 0.7 * s, y - 10.6 * s, 0.03);
      }
    }
  },
  sheep(p, x, y, s, tone, floor, eyes, turn) {
    if (s < 1.4) return;
    const wool = Math.min(0.95, tone * 2);
    for (const leg of [-0.32, -0.18, 0.2, 0.34]) p.rect(x + leg * s, y - 0.35 * s, Math.max(1, 0.07 * s), 0.35 * s, 0.03, floor);
    p.rect(x - 0.52 * s, y - 0.82 * s, 1.04 * s, 0.5 * s, wool, floor);
    p.rect(x - 0.42 * s, y - 0.92 * s, 0.84 * s, 0.68 * s, wool, floor);
    const face = x + turn * 0.6 * s;
    p.rect(face - 0.13 * s, y - 0.95 * s, 0.26 * s, 0.38 * s, 0.04, floor);
    // They look at the headlamps, and their eyes give them away.
    if (eyes > 0.2) for (const eye of [-0.09, 0.06]) p.rect(face + eye * s, y - 0.84 * s, Math.max(1, 0.05 * s), Math.max(1, 0.05 * s), eyes, floor);
  },
};

export const KINDS = Object.keys(DRAWN);
/** `eyes` is how much of the lamps an animal's eyes send back; `turn`, which way it faces. */
export const drawPlace = (p, kind, [x, y, s], tone, floor, eyes = 0, turn = 1, tick = 0) => {
  if (s > 0.6 && x > -15 * s && x < p.width + 15 * s) DRAWN[kind](p, x, y, s, tone, floor, eyes, turn, tick);
};
