// A small grayscale picture drawn a pixel at a time, shaded by dithering between
// fixed tones. `open` marks the pixels that are outdoors, where rain may fall. No React.
const TONES = [13, 30, 52, 84, 122, 163, 204, 232, 247];
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((step) => (step + 0.5) / 16);

/** The fixed tone nearest a brightness from 0 to 1. */
export const toneOf = (light) => TONES[Math.max(0, Math.min(TONES.length - 1, Math.round(light * (TONES.length - 1))))];

/** The same numbers every time, so the view never rearranges itself. */
export function seeded(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) | 0;
    return (state >>> 0) / 4294967296;
  };
}

export class PixelBuffer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint8Array(width * height);
    this.open = new Uint8Array(width * height);
  }

  set(px, py, gray) {
    const x = px | 0;
    const y = py | 0;
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.pixels[y * this.width + x] = gray;
  }

  /** One pixel at a brightness from 0 to 1, dithered to the nearest tones. */
  shade(px, py, light) {
    const x = px | 0;
    const y = py | 0;
    const level = Math.max(0, Math.min(0.999, light)) * (TONES.length - 1);
    const base = level | 0;
    this.set(x, y, TONES[base + (level - base > DITHER[(y & 3) * 4 + (x & 3)] ? 1 : 0)]);
  }

  rect(x, y, width, height, gray) {
    for (let j = 0; j < height; j += 1) for (let i = 0; i < width; i += 1) this.set(x + i, y + j, gray);
  }

  /** `light` is a brightness, or a function of the position inside the area. */
  wash(x, y, width, height, light) {
    for (let j = 0; j < height; j += 1) {
      for (let i = 0; i < width; i += 1) this.shade(x + i, y + j, typeof light === "function" ? light(i, j) : light);
    }
  }

  line(x0, y0, x1, y1, gray) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i += 1) this.set(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), gray);
  }

  disc(cx, cy, radius, gray) {
    for (let y = -radius; y <= radius; y += 1) {
      for (let x = -radius; x <= radius; x += 1) if (x * x + y * y <= radius * radius + radius * 0.6) this.set(cx + x, cy + y, gray);
    }
  }

  outdoors(x, y, width, height, isOpen) {
    for (let b = Math.max(0, y); b < Math.min(this.height, y + height); b += 1) {
      for (let a = Math.max(0, x); a < Math.min(this.width, x + width); a += 1) this.open[b * this.width + a] = isOpen ? 1 : 0;
    }
  }
}
