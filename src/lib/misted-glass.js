// A picture behind misted glass. Wiping it clears a soft trail with a pressed-in edge, and the mist
// comes back by itself. Pixels only: `paint` fills a Uint32Array. No React.
const TONES = [13, 30, 52, 84, 122, 163, 204, 232, 247];
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const EDGE = 46; // how strongly the edge of a trail is lit
const MOST_DROPS = 7;

// Any gray, at any of the sixteen dither places, as one of the fixed tones.
const TONE = new Uint8Array(256 * 16);
for (let gray = 0; gray < 256; gray += 1) {
  const above = TONES.findIndex((tone) => tone > gray);
  const high = above < 0 ? 247 : TONES[above];
  const low = above < 0 ? 247 : TONES[Math.max(0, above - 1)];
  for (let place = 0; place < 16; place += 1) TONE[gray * 16 + place] = (gray - low) / (high - low || 1) > (DITHER[place] + 0.5) / 16 ? high : low;
}
const toned = (gray, x, y) => TONE[Math.max(13, Math.min(247, gray | 0)) * 16 + (y & 3) * 4 + (x & 3)];

const rough = (x, y) => {
  const n = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/** The average of a square around every pixel. */
export function blur(source, w, h, reach) {
  const across = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const count = 2 * reach + 1;
  const pass = (from, to, length, lines, step, stride) => {
    for (let line = 0; line < lines; line += 1) {
      const at = (i) => from[line * stride + Math.max(0, Math.min(length - 1, i)) * step];
      let sum = 0;
      for (let i = -reach; i <= reach; i += 1) sum += at(i);
      for (let i = 0; i < length; i += 1) {
        to[line * stride + i * step] = sum / count;
        sum += at(i + reach + 1) - at(i - reach);
      }
    }
  };
  pass(source, across, w, h, 1, w);
  pass(across, out, h, w, w, 1);
  return out;
}

/**
 * `gray` is the picture and `open` marks where the glass is (everywhere, if left out). `mist` is its
 * gray and `full` how thick it gets, from 0 to 1; `back` is about how many seconds it takes to return.
 */
export function createGlass({ width: w, height: h, gray, open = null, mist, full = 0.95, back = 11, reach = 12, chance = Math.random }) {
  const rest = new Float32Array(w * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) rest[y * w + x] = full + Math.sin(x * 0.031 + y * 0.05) * 0.025 + Math.sin(x * 0.011 - y * 0.027 + 2) * 0.025;
  }
  const fog = rest.slice();
  const least = new Float32Array(w * h); // the mist never gets thinner than this
  const soft = blur(blur(gray, w, h, 6), w, h, 4);
  const live = Uint8Array.from(gray);
  let written = null;
  let drops = [];
  let settled = true;

  const clearTo = (x, y, amount) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    fog[i] = Math.min(fog[i], Math.max(least[i], amount));
  };

  return {
    width: w,
    height: h,
    fog,
    /** The picture as it is now. Change it (rain, a light) before painting. */
    live,

    /** Writes something in the mist. Close by, the mist stays, so it can always be read. */
    write(mark) {
      written = mark;
      const near = blur(blur(Float32Array.from(mark), w, h, 3), w, h, 3);
      for (let i = 0; i < near.length; i += 1) least[i] = Math.min(0.86, near[i] * 7);
    },

    /** Wipes from one place to another. With `drip`, a drop of water may run from it. */
    wipe(x0, y0, x1, y1, { size = reach, drip = false } = {}) {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const long = dx * dx + dy * dy || 1;
      const pad = size + 3;
      for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - pad)); y < Math.min(h, Math.max(y0, y1) + pad); y += 1) {
        for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - pad)); x < Math.min(w, Math.max(x0, x1) + pad); x += 1) {
          const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / long));
          const away = Math.hypot(x - x0 - t * dx, y - y0 - t * dy) + rough(x >> 1, y >> 1) * 0.9;
          if (away <= size + 1) clearTo(x, y, away < size - 2 ? 0 : (away - size + 2) / 3);
        }
      }
      if (drip && drops.length < MOST_DROPS && chance() < 0.02) {
        drops.push({ x: x1 + (chance() - 0.5) * size, y: y1 + size - 2, left: 14 + chance() * h * 0.3, speed: 15 + chance() * 30 });
      }
      settled = false;
    },

    /** Lets `seconds` pass. Returns whether anything is still changing. */
    step(seconds) {
      if (settled) return false;
      let busy = false;
      const more = seconds / back;
      for (let i = 0; i < fog.length; i += 1) {
        if (fog[i] >= rest[i]) continue;
        fog[i] = Math.min(rest[i], fog[i] + more * (0.35 + fog[i]));
        busy = true;
      }
      for (const drop of drops) {
        const from = drop.y;
        drop.y += drop.speed * seconds;
        drop.left -= drop.y - from;
        drop.x += Math.sin(drop.y * 0.12) * 0.1;
        for (let y = Math.floor(from); y <= drop.y; y += 1) for (let c = 0; c < 2; c += 1) clearTo(Math.floor(drop.x) + c, y, 0.12);
      }
      drops = drops.filter(({ left, y }) => left > 0 && y < h);
      settled = !busy && !drops.length;
      return true;
    },

    paint(target) {
      for (let y = 0, i = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1, i += 1) {
          let value = live[i];
          if (!open || open[i]) {
            const inner = x > 0 && y > 0 && x < w - 1 && y < h - 1;
            if (written?.[i]) {
              // Where a finger wrote: dark and wet, its lower edge catching the light.
              value = toned(value * 0.2 + 8 + (inner && !written[i - w - 1] ? -14 : 0) + (inner && !written[i + w + 1] ? 70 : 0), x, y);
            } else {
              const edge = inner ? (fog[i + w + 1] - fog[i - w - 1]) * EDGE : 0;
              if (fog[i] > 0.01 || Math.abs(edge) > 1) value = toned(value * (1 - fog[i]) + (mist * 0.72 + soft[i] * 0.28) * fog[i] + edge, x, y);
            }
          }
          target[i] = 0xff000000 | (value << 16) | (value << 8) | value;
        }
      }
    },
  };
}
