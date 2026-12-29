// The seven places penalties are taken in. `still` is drawn once and kept; `moving` is
// drawn every frame at time t. The ground starts at HORIZON; the goal line is at 76.
export const W = 220;
export const H = 200;
export const HORIZON = 66;
const GOAL = 76;

const scatter = (i, a, b) => (i * a) % b;
const near = (y) => (y - HORIZON) / (H - HORIZON); // 0 far away, 1 at our feet

function grass(p, count, color = p.c.low) {
  for (let i = 0; i < count; i++) {
    const y = HORIZON + 6 + scatter(i, 53, H - HORIZON - 8);
    const x = scatter(i, 97, W);
    const tall = near(y) > 0.45 ? 3 : 2;
    p.rect(x, y - tall, 1, tall, color);
    if (tall === 3) { p.rect(x - 1, y - 2, 1, 2, color); p.rect(x + 2, y - 2, 1, 1, color); }
  }
}

function tree(p, x, y, size) {
  const { c } = p;
  p.rect(x - 1, y - size * 0.5, Math.max(2, size / 9), size * 0.5);
  p.line(x, y - size * 0.4, x + size * 0.2, y - size * 0.65);
  [[0, -0.8, 0.3], [-0.24, -0.62, 0.22], [0.24, -0.64, 0.22], [0.04, -1.02, 0.2]].forEach(([dx, dy, r]) => {
    const radius = Math.round(size * r);
    p.oval(x + dx * size, y + dy * size, radius, radius, c.bg);
    p.oval(x + dx * size, y + dy * size, radius, radius, c.mid, 2);
    p.oval(x + dx * size + 1, y + dy * size + 1, Math.round(radius * 0.6), Math.round(radius * 0.6), c.fg, 3);
  });
}

function bareTree(p, x, y, size) {
  const branch = (bx, by, angle, length, depth) => {
    const ex = bx + Math.cos(angle) * length;
    const ey = by - Math.sin(angle) * length;
    p.line(bx, by, ex, ey, p.c.fg, depth > 2 ? 2 : 1);
    if (depth) [0.5, -0.45].forEach((turn) => branch(ex, ey, angle + turn, length * 0.68, depth - 1));
  };
  branch(x, y, Math.PI / 2, size * 0.36, 3);
}

function pitchLines(p, color = p.c.low) {
  p.rect(0, GOAL, W, 1, color);
  p.line(52, GOAL, 30, 118, color);
  p.line(168, GOAL, 190, 118, color);
  p.rect(30, 118, 161, 1, color);
  p.line(20, GOAL, 0, 100, color);
  p.line(200, GOAL, W, 100, color);
}

const bricks = (p, x, y, w, h, color) => {
  for (let j = 0; j < h; j += 3) {
    p.rect(x, y + j, w, 1, color);
    for (let i = (j / 3) % 2 ? 3 : 0; i < w; i += 6) p.rect(x + i, y + j, 1, 3, color);
  }
};

const yard = {
  still(p) {
    const { c } = p;
    p.fill(0, 34, W, 32, c.low, 4); // dusk
    p.fill(0, 48, W, 18, c.low, 2);
    // The house, with its roof, chimney and back door.
    p.fill(0, 10, 66, 20, c.fg, 1, (i, j) => i < 48 + j * 0.9);
    for (let j = 13; j < 30; j += 3) for (let i = (j % 2) * 3; i < 44 + (j - 10) * 0.9; i += 6) p.rect(i, j, 3, 1, c.mid);
    p.rect(0, 30, 58, 38, c.bg);
    bricks(p, 0, 30, 58, 38, c.low);
    p.rect(58, 28, 1, 40);
    p.rect(30, 1, 9, 12); p.rect(29, 0, 11, 2);
    p.rect(8, 36, 16, 14); p.rect(10, 38, 12, 10, c.lit); p.rect(15, 38, 1, 10); p.rect(10, 42, 12, 1);
    p.rect(9, 50, 14, 2, c.mid);
    p.rect(36, 40, 13, 28); p.rect(38, 42, 9, 10, c.lit); p.rect(42, 42, 1, 10); p.rect(46, 55, 1, 2, c.lit);
    // The fence.
    for (let x = 59; x < W; x += 7) {
      p.rect(x, 47, 6, 21, c.bg); p.rect(x, 47, 1, 21, c.mid); p.rect(x + 1, 46, 4, 1, c.mid); p.rect(x + 5, 47, 1, 21, c.low);
      if (x % 3 === 0) p.rect(x + 3, 54 + (x % 5), 1, 2, c.mid);
    }
    p.rect(59, 51, W, 1, c.mid); p.rect(59, 62, W, 1, c.mid);
    tree(p, 198, 68, 52);
    p.rect(198, 34, 1, 26, c.mid); p.rect(206, 34, 1, 26, c.mid); p.rect(196, 60, 13, 2); // swing
    grass(p, 110);
    // Flower bed, watering can and a forgotten trowel.
    for (let i = 0; i < 9; i++) { p.rect(66 + i * 5, 69, 1, 4, c.mid); p.rect(65 + i * 5, 68 - (i % 2), 3, 2); }
    p.rect(182, 88, 9, 8); p.line(181, 90, 176, 86); p.rect(184, 85, 5, 1); p.rect(175, 85, 3, 1);
  },
  moving(p, t) {
    const { c } = p;
    for (let i = 0; i < 6; i++) { // chimney smoke
      const up = (t * 3 + i * 4) % 24;
      p.oval(35 + Math.sin(up / 4 + i) * 2 + up * 0.5, -up * 0.6 + 2, 1 + up / 10, 1, c.low, 2);
    }
    // The cat on the fence, and its tail.
    p.rect(170, 41, 10, 5); p.rect(177, 37, 5, 5); p.rect(177, 35, 1, 2); p.rect(181, 35, 1, 2);
    if (t % 5 > 0.2) { p.rect(178, 39, 1, 1, c.lit); p.rect(180, 39, 1, 1, c.lit); }
    const flick = Math.sin(t * 1.8) * 3;
    p.line(170, 45, 167, 50, c.fg, 2); p.line(167, 50, 167 + flick, 56, c.fg, 2);
    for (let i = 0; i < 3; i++) { // swallows
      const x = (t * 14 + i * 90) % 300 - 40;
      const y = 14 + i * 7 + Math.sin(t + i) * 4;
      const wing = Math.sin(t * 9 + i) > 0 ? -1 : 1;
      p.rect(x, y, 1, 1); p.rect(x - 2, y + wing, 2, 1); p.rect(x + 1, y + wing, 2, 1);
    }
  },
};

const PUDDLES = [[44, 132, 22, 5], [176, 146, 26, 6], [66, 188, 20, 4], [160, 100, 14, 3]];
const field = {
  still(p) {
    const { c } = p;
    p.fill(0, 0, W, 40, c.low, 3); // a low sky
    p.fill(0, 18, W, 10, c.low, 2);
    for (let i = 0; i < 28; i++) p.oval(i * 8 + 2, 58 - scatter(i, 5, 7), 6, 9, i % 3 ? c.mid : c.fg, 2); // trees, blurred
    p.rect(0, 64, W, 3, c.mid);
    [[24, 60], [104, 56], [184, 60]].forEach(([x, h]) => { // pylons, smaller in the distance
      const s = h / 60;
      const top = 64 - 50 * s;
      p.line(x, top, x - 7 * s, 64, c.mid); p.line(x, top, x + 7 * s, 64, c.mid);
      [8, 18, 30].forEach((d) => p.rect(x - (d === 18 ? 10 : 7) * s, top + d * s, (d === 18 ? 20 : 14) * s, 1, c.mid));
      for (let d = 34; d < 48; d += 6) p.line(x - 5 * s, top + d * s, x + 5 * s, top + (d + 6) * s, c.mid);
    });
    for (let x = 0; x < W; x++) p.rect(x, 33 + Math.abs(((x + 60) % 80) - 40) * -0.12 + 5, 1, 1, c.mid); // wires
    grass(p, 130);
    PUDDLES.forEach(([x, y, rx, ry]) => {
      p.oval(x, y, rx, ry, c.mid); p.oval(x, y, rx - 1, ry - 1, c.lit); p.oval(x + 3, y, rx - 5, ry - 2, c.low, 3);
    });
    for (let i = 0; i < 26; i++) p.rect(60 + scatter(i, 37, 100), 120 + scatter(i, 23, 70), 3, 1, c.mid); // mud
    // A bicycle left on its side.
    [[18, 92], [34, 90]].forEach(([x, y]) => { p.oval(x, y, 6, 4, c.fg); p.oval(x, y, 5, 3, c.bg); p.line(x - 4, y, x + 4, y, c.mid); });
    p.line(18, 92, 25, 84); p.line(25, 84, 34, 90); p.line(25, 84, 27, 92); p.line(33, 82, 34, 90); p.rect(31, 81, 5, 1); p.rect(22, 83, 5, 1);
  },
  moving(p, t, still) {
    const { c } = p;
    PUDDLES.forEach(([x, y, rx], i) => {
      const ring = still ? 0.5 : (t * 0.9 + i * 0.37) % 1;
      const r = Math.round(ring * rx * 0.5) + 1;
      for (let k = -r; k <= r; k += 1) if (Math.abs(k) > r * 0.6) p.rect(x + k - 4, y + (k % 2), 1, 1, c.mid);
    });
    if (still) return;
    for (let i = 0; i < 90; i++) {
      const y = (scatter(i, 67, H) + t * (150 + (i % 5) * 14)) % H;
      p.rect((((scatter(i, 41, W) - y * 0.18) % W) + W) % W, y, 1, 4, i % 3 ? c.low : c.mid);
      if (y > 90 && i % 4 === 0) p.rect(scatter(i, 73, W), 90 + scatter(i, 59, 105), 2, 1, c.mid); // splashes
    }
  },
};

const court = {
  still(p) {
    const { c } = p;
    // Blocks of flats, each window its own evening.
    [[0, 6, 52], [54, 20, 40], [130, 12, 44], [176, 2, 44]].forEach(([x, y, w], b) => {
      p.rect(x, y, w, 66 - y, b % 2 ? c.mid : c.fg);
      p.rect(x + 4, y - 3, 6, 3, b % 2 ? c.mid : c.fg);
      p.line(x + w - 8, y, x + w - 8, y - 7); p.rect(x + w - 11, y - 6, 7, 1); // aerial
      for (let j = y + 4; j < 58; j += 8) for (let i = x + 4; i < x + w - 5; i += 8) {
        const lit = (i * 7 + j * 13 + b) % 5;
        p.rect(i, j, 5, 5, lit < 2 ? c.lit : c.low);
        if (lit === 1) { p.rect(i + 2, j + 2, 1, 3); p.rect(i + 1, j + 1, 3, 1); } // somebody at the window
        p.rect(i, j + 5, 5, 1, c.bg);
      }
    });
    p.rect(94, 40, 36, 26, c.bg); p.fill(94, 40, 36, 26, c.low, 3);
    // Chain-link fence.
    p.fill(0, 34, W, 34, c.low, 1, (i, j) => (i + j) % 6 === 0 || (i - j + 600) % 6 === 0);
    p.rect(0, 33, W, 1); for (let x = 6; x < W; x += 42) p.rect(x, 32, 2, 37);
    // A hoop with no net.
    p.rect(190, 26, 3, 52); p.rect(178, 18, 26, 17); p.rect(179, 19, 24, 15, c.lit); p.rect(186, 25, 11, 8); p.rect(187, 26, 9, 6, c.lit); p.rect(186, 36, 11, 2);
    // Concrete: slabs, cracks, a drain, and somebody's chalk.
    p.fill(0, 69, W, H - 69, c.low, 7);
    [92, 124, 168].forEach((y) => p.rect(0, y, W, 1, c.low));
    [[70, 0], [110, 110], [150, 220]].forEach(([top, bottom]) => p.line(top, 69, bottom, H, c.low));
    [[30, 108, 14], [160, 134, 20], [80, 182, 16]].forEach(([x, y, n]) => { for (let i = 0; i < n; i++) p.rect(x + i, y + Math.round(Math.sin(i * 1.3) * 2) + i / 4, 1, 1, c.fg); });
    p.rect(186, 176, 18, 10); for (let i = 1; i < 17; i += 3) p.rect(186 + i, 178, 1, 6, c.bg);
    p.rect(24, 146, 9, 9, c.mid); p.rect(25, 147, 7, 7, c.bg); p.rect(24, 155, 9, 9, c.mid); p.rect(25, 156, 7, 7, c.bg); p.rect(33, 155, 9, 9, c.mid); p.rect(34, 156, 7, 7, c.bg);
    pitchLines(p, c.mid);
  },
  moving(p, t) {
    // The older kids on the wall.
    p.rect(0, 80, 34, 8, p.c.mid); p.rect(0, 80, 34, 1);
    [[7, "dark"], [17, "stripe"], [27, "light"]].forEach(([x, shirt], i) => p.person(x, 88 + (Math.sin(t * 2 + i * 2) > 0.8 ? -1 : 0), 21, { pose: "sit", shirt }));
  },
};

const hill = {
  still(p) {
    const { c } = p;
    p.fill(0, 30, W, 36, c.low, 5);
    p.fill(0, 34, W, 34, c.low, 2, (i, j) => j > 16 + Math.sin(i / 26) * 7); // far hills
    p.fill(0, 34, W, 34, c.mid, 2, (i, j) => j > 24 + Math.sin(i / 19 + 2) * 5);
    // Farm, dry-stone wall and sheep.
    p.rect(18, 50, 14, 8); p.fill(16, 45, 18, 5, c.fg, 1, (i, j) => i >= 4 - j && i < 14 + j); p.rect(22, 53, 3, 3, c.lit); p.rect(34, 53, 7, 5);
    for (let x = 0; x < W; x += 5) { const y = 66 + Math.round(Math.sin(x / 30) * 1.5); p.rect(x, y, 4, 2, c.fg); p.rect(x + 2, y - 2, 4, 1, c.mid); }
    [[60, 60], [74, 62], [150, 59]].forEach(([x, y]) => { p.oval(x, y, 4, 2, c.fg); p.oval(x, y, 3, 1, c.lit); p.rect(x + 4, y - 1, 2, 2); p.rect(x - 2, y + 3, 1, 2); p.rect(x + 2, y + 3, 1, 2); });
    grass(p, 60);
    pitchLines(p);
    p.rect(203, 30, 2, 36);
  },
  moving(p, t, still, wind) {
    const { c } = p;
    for (let i = 0; i < 4; i++) { // clouds
      const x = (((i * 83 + t * (still ? 0 : 5)) % 300) + 300) % 300 - 40;
      const y = 10 + scatter(i, 7, 18);
      [[0, 0, 13, 4], [-9, 2, 8, 3], [10, 2, 9, 3], [-2, -4, 7, 3]].forEach(([dx, dy, rx, ry]) => p.oval(x + dx, y + dy, rx, ry, c.lit));
      p.oval(x, y + 4, 17, 1, c.low, 2);
    }
    // The wind pump turns with the wind.
    const spin = still ? 0.4 : t * 1.5 + (wind / 14) * 2;
    for (let i = 0; i < 6; i++) { const a = spin + (i * Math.PI) / 3; p.line(204, 30, 204 + Math.cos(a) * 11, 30 + Math.sin(a) * 11, c.fg, i % 2 ? 1 : 2); }
    p.oval(204, 30, 2, 2, c.fg);
    // Long grass leans over.
    for (let i = 0; i < 70; i++) {
      const y = 84 + scatter(i, 61, 114);
      const x = scatter(i, 89, W);
      const lean = (wind / 14) * 3 + (still ? 0 : Math.sin(t * 5 + i) * 0.7);
      p.line(x, y, x + lean, y - 4 - near(y) * 2, i % 3 ? c.low : c.mid);
    }
    // A kite, and somebody holding it.
    const kx = 40 + (wind / 14) * 8 + Math.sin(t * 1.4) * 2;
    const ky = 14 + Math.sin(t * 2.1) * 2;
    p.line(12, 72, kx, ky + 5, c.low);
    p.fill(kx - 4, ky - 5, 9, 11, c.fg, 1, (i, j) => Math.abs(i - 4) <= (j < 5 ? j : (10 - j) * 0.85)); p.rect(kx, ky - 4, 1, 9, c.lit);
    p.person(10, 82, 15, { shirt: "light" });
  },
};

const people = (p, list, t, cheer) => list.forEach(([x, y, h, shirt, scarf], i) => p.person(x, y - (cheer && Math.sin(t * 14 + i * 2) > 0 ? 2 : 0), h, { pose: cheer ? "cheer" : "stand", shirt, scarf }));

const ground = {
  still(p) {
    const { c } = p;
    // Church, clubhouse and a long hedge.
    p.rect(150, 26, 14, 34); p.fill(148, 4, 19, 22, c.fg, 1, (i, j) => Math.abs(i - 9) <= j * 0.42); p.rect(157, 0, 1, 6); p.rect(155, 2, 5, 1);
    p.rect(155, 32, 4, 4, c.lit); p.rect(157, 33, 1, 2); p.rect(164, 42, 28, 18); p.rect(170, 47, 3, 8, c.lit); p.rect(178, 47, 3, 8, c.lit);
    p.rect(14, 38, 60, 26); p.rect(16, 44, 56, 18, c.bg); p.fill(10, 30, 68, 9, c.mid, 1, (i, j) => i >= 8 - j && i < 60 + j); for (let x = 12; x < 76; x += 4) p.rect(x, 38, 1, 2, c.fg);
    p.rect(22, 47, 12, 8); p.rect(23, 48, 10, 6, c.lit); p.rect(28, 48, 1, 6); p.rect(42, 47, 9, 15); p.rect(58, 47, 10, 8); p.rect(59, 48, 8, 6, c.lit);
    for (let i = 0; i < 40; i++) p.oval(i * 6, 65 - scatter(i, 3, 3), 4, 4, c.fg, i % 4 ? 2 : 1);
    for (let j = 69; j < H; j += 16) p.fill(0, j, W, 8, c.low, 8); // mown stripes
    grass(p, 50);
    pitchLines(p, c.mid);
    // Bags, bottles and a spare ball.
    p.rect(6, 112, 14, 7); p.rect(9, 109, 8, 1); p.rect(9, 110, 1, 2); p.rect(16, 110, 1, 2); p.rect(23, 113, 2, 6, c.mid); p.rect(27, 113, 2, 6, c.mid);
  },
  moving(p, t, still, wind, cheer) {
    const { c } = p;
    people(p, [[8, 92, 24, "dark"], [20, 91, 23, "light"], [31, 92, 24, "dark"], [190, 91, 23, "stripe"], [202, 92, 25, "dark"], [213, 91, 17, "light"]], t, cheer);
    // A dog, pleased with everything.
    p.rect(42, 84, 9, 4); p.rect(50, 81, 5, 4); p.rect(50, 80, 1, 2); p.rect(43, 88, 1, 4); p.rect(49, 88, 1, 4);
    p.line(42, 84, 39, 81 + (Math.sin(t * 12) > 0 ? 0 : 3)); p.rect(53, 82, 1, 1, c.lit);
  },
};

const snow = {
  still(p) {
    const { c } = p;
    p.fill(0, 0, W, 30, c.low, 4);
    bareTree(p, 14, 66, 50); bareTree(p, 208, 66, 56); bareTree(p, 40, 64, 30);
    // A small wooden stand, its roof under snow.
    p.fill(58, 14, 110, 10, c.mid, 1, (i, j) => i >= 5 - j * 0.5 && i < 105 + j * 0.5);
    p.rect(58, 12, 108, 4, c.lit); p.rect(57, 16, 111, 1, c.fg); for (let x = 60; x < 166; x += 9) p.rect(x, 17, 1, 1 + (x % 4), c.lit);
    p.rect(62, 24, 100, 42, c.mid); p.fill(62, 24, 100, 42, c.fg, 2);
    [62, 96, 128, 160].forEach((x) => p.rect(x, 22, 2, 46));
    p.rect(0, 66, W, 2, c.mid);
    p.fill(0, 69, W, H - 69, c.lit);
    [[24, 78, 18], [196, 80, 20], [16, 192, 24], [200, 190, 26]].forEach(([x, y, r]) => { p.oval(x, y, r, 4, c.low, 3); p.oval(x - 2, y - 1, r - 3, 3, c.lit); });
    pitchLines(p, c.low);
    for (let i = 0; i < 22; i++) { const y = 176 - i * 4; p.rect(84 - i * 1.2 + (i % 2) * 5, y, 2, 1, c.mid); } // footprints
    p.rect(26, 102, 12, 10, c.mid); p.oval(32, 100, 6, 4, c.low, 2); p.line(38, 110, 48, 94); p.rect(46, 90, 6, 5); // swept snow, and the shovel
  },
  moving(p, t, still, wind, cheer) {
    const { c } = p;
    const row = Array.from({ length: 13 }, (_, i) => [66 + i * 7.6, 50 + (i % 2) * 5, 17, i % 3 ? "light" : "dark", i % 2 === 0]);
    people(p, row, t, cheer);
    p.rect(62, 56, 100, 11, c.bg); for (let x = 62; x < 162; x += 12) p.rect(x, 56, 1, 11, c.mid); p.rect(62, 56, 100, 1); p.rect(62, 66, 100, 1);
    for (let i = 0; i < 80; i++) {
      const y = (scatter(i, 67, H) + (still ? 0 : t * (12 + (i % 4) * 5))) % H;
      p.rect((scatter(i, 41, W) + Math.sin(t * (still ? 0 : 0.8) + i) * 5 + W) % W, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2, y > 68 ? c.low : i % 2 ? c.lit : c.low);
    }
  },
};

const lights = {
  still(p) {
    const { c } = p;
    for (let i = 0; i < 40; i++) p.rect(scatter(i, 71, W), scatter(i, 13, 22), 1, 1, i % 4 ? c.low : c.mid);
    // The stand: tier on tier of people, darker higher up.
    p.fill(22, 20, 176, 5, c.low, 1); p.fill(22, 25, 176, 41, c.low, 4);
    for (let row = 0; row < 7; row++) p.rect(22, 30 + row * 5, 176, 1, c.low);
    [14, 206].forEach((x) => { // floodlights
      p.rect(x - 1, 16, 3, 54, c.mid); for (let y = 22; y < 68; y += 6) p.line(x - 3, y, x + 3, y + 5, c.low);
      p.oval(x, 9, 24, 15, c.low, 3); p.oval(x, 9, 16, 11, c.mid, 2);
      p.rect(x - 10, 2, 21, 13); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) p.rect(x - 8 + i * 4, 4 + j * 4, 2, 2, c.bg);
    });
    // The scoreboard: one each, and the clock on ninety.
    p.rect(86, 3, 48, 16, c.mid); p.rect(87, 4, 46, 14, c.bg);
    const ONE = [".X", "XX", ".X", ".X", ".X"];
    p.sprite(ONE, 92, 8); p.sprite(ONE, 101, 8); p.rect(97, 10, 2, 1);
    p.sprite(["XXX", "X.X", "XXX", "..X", "XXX"], 114, 8); p.sprite(["XXX", "X.X", "X.X", "X.X", "XXX"], 119, 8); p.rect(124, 8, 1, 2);
    for (let j = 72; j < H; j += 20) p.fill(0, j, W, 10, c.low, 9);
    p.fill(0, 70, W, H - 70, c.low, 5, (i, j) => ((i - 110) / 118) ** 2 + ((j - 66) / 78) ** 2 <= 1); // light on the grass
    // Advertising boards.
    p.rect(0, 66, W, 8, c.mid); p.rect(0, 67, W, 6, c.bg); for (let x = 6; x < W; x += 34) { p.rect(x, 69, 20, 2, c.mid); p.oval(x + 25, 70, 1, 1, c.mid); }
    pitchLines(p, c.mid);
  },
  moving(p, t, still, wind, cheer) {
    const { c } = p;
    for (let row = 0; row < 7; row++) for (let i = 0; i < 35; i++) {
      const seat = row * 35 + i;
      if (scatter(seat, 29, 11) === 0) continue; // an empty seat
      const up = cheer ? Math.max(0, Math.sin(t * 12 + seat)) * 3 : Math.sin(t * 1.3 + seat * 1.7) > 0.93 ? 1 : 0;
      const x = 24 + i * 5 + (row % 2) * 2;
      const y = 27 + row * 5 - up;
      p.rect(x, y, 2, 2, seat % 3 ? c.mid : c.low);
      p.rect(x - 1, y + 2, 4, 1, c.low);
      if (cheer && seat % 3 === 0) { p.rect(x - 1, y - 1, 1, 2, c.mid); p.rect(x + 2, y - 1, 1, 2, c.mid); }
    }
    if (!still) for (let i = 0; i < 3; i++) if (Math.sin(t * 3.1 + i * 2.6) > 0.97) { // cameras
      const x = 30 + scatter(Math.floor(t * 0.5) * 7 + i, 53, 160);
      const y = 30 + scatter(Math.floor(t) + i, 11, 28);
      p.rect(x - 1, y, 3, 1, c.lit); p.rect(x, y - 1, 1, 3, c.lit);
    }
    [14, 206].forEach((x, side) => { // moths around the lamps
      for (let i = 0; i < 3; i++) {
        const a = (still ? 0 : t * (1.3 + i * 0.4)) + i * 2 + side;
        p.rect(x + Math.cos(a) * (13 + i * 3), 9 + Math.sin(a * 1.7) * 8, Math.sin(t * 16 + i) > 0 && !still ? 2 : 1, 1, c.lit);
      }
    });
  },
};

export const PLACES = { yard, field, court, hill, ground, snow, lights };
