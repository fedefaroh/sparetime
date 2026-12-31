// A picture made of light, for Night Drive. Everything adds up as brightness from 0 to 1, so a
// headlight can fall on whatever is there, and only at the end becomes Sparetime's nine grays and the ones halfway between them. No React.
const NINE = [13, 30, 52, 84, 122, 163, 204, 232, 247];
export const TONES = NINE.flatMap((tone, i) => (i ? [Math.round((NINE[i - 1] + tone) / 2), tone] : [tone]));
const WEAVE = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (value) => (value + 0.5) / 16);
const GRAY = Uint32Array.from(TONES, (tone) => 0xff000000 | (tone << 16) | (tone << 8) | tone);

export const FONT = {
  0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7],
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], P: [6, 5, 6, 4, 4], Q: [7, 5, 5, 7, 1], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5], Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
};

export class Light {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.level = new Float32Array(width * height);
    this.strip(0, width);
  }

  /** From here on only these columns are drawn, `right` not included, so several workers can share one picture. */
  strip(left, right) {
    [this.left, this.right] = [Math.max(0, left), Math.min(this.width, right)];
    return this;
  }

  set(x, y, value) {
    const [column, row] = [Math.floor(x), Math.floor(y)];
    if (column >= this.left && row >= 0 && column < this.right && row < this.height) this.level[row * this.width + column] = value;
  }

  add(x, y, value) {
    const [column, row] = [Math.floor(x), Math.floor(y)];
    if (column >= this.left && row >= 0 && column < this.right && row < this.height) this.level[row * this.width + column] += value;
  }

  /** `value` is a brightness, or works one out for a pixel. Nothing is drawn at or below the row `floor`. */
  rect(x, y, width, height, value, floor = Infinity) {
    const right = Math.min(this.right, Math.ceil(x + width));
    if (right <= this.left || x >= right) return;
    const bottom = Math.min(this.height, floor, Math.ceil(y + height));
    for (let row = Math.max(0, Math.floor(y)); row < bottom; row += 1) {
      for (let column = Math.max(this.left, Math.floor(x)); column < right; column += 1) {
        this.level[row * this.width + column] = typeof value === "function" ? value(column, row) : value;
      }
    }
  }

  disc(x, y, radius, value) {
    for (let row = Math.floor(y - radius); row <= y + radius; row += 1) {
      for (let column = Math.floor(x - radius); column <= x + radius; column += 1) {
        if ((column - x) ** 2 + (row - y) ** 2 <= radius * radius + 0.4) this.set(column, row, value);
      }
    }
  }

  glow(x, y, radius, value, floor = Infinity) {
    if (x + radius <= this.left || x - radius >= this.right) return;
    const bottom = Math.min(this.height, floor, y + radius);
    for (let row = Math.max(0, Math.floor(y - radius)); row < bottom; row += 1) {
      for (let column = Math.max(this.left, Math.floor(x - radius)); column < Math.min(this.right, x + radius); column += 1) {
        const away = Math.hypot(column - x, row - y) / radius;
        if (away < 1) this.level[row * this.width + column] += value * (1 - away) ** 2;
      }
    }
  }

  line(fromX, fromY, toX, toY, value) {
    const steps = Math.min(600, Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1));
    for (let i = 0; i <= steps; i += 1) this.set(Math.round(fromX + ((toX - fromX) * i) / steps), Math.round(fromY + ((toY - fromY) * i) / steps), value);
  }

  /** Any flat shape with no dents: [[x, y], …]. */
  shape(points, value, floor = Infinity) {
    let [top, bottom, first, final] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, y] of points) {
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      first = Math.min(first, x);
      final = Math.max(final, x);
    }
    if (final < this.left || first > this.right) return;
    const last = Math.min(this.height - 1, floor - 1, Math.floor(bottom));
    for (let row = Math.max(0, Math.floor(top)); row <= last; row += 1) {
      const middle = row + 0.5;
      let [left, right] = [Infinity, -Infinity];
      for (let i = 0; i < points.length; i += 1) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if (ay <= middle === by <= middle) continue;
        const x = ax + ((middle - ay) / (by - ay)) * (bx - ax);
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
      const end = Math.min(this.right, Math.round(right));
      for (let column = Math.max(this.left, Math.round(left)); column < end; column += 1) {
        this.level[row * this.width + column] = typeof value === "function" ? value(column, row) : value;
      }
    }
  }

  text(x, y, words, value, scale = 1) {
    [...words].forEach((letter, index) => FONT[letter]?.forEach((row, down) => {
      for (let bit = 0; bit < 3; bit += 1) if (row & (4 >> bit)) this.rect(x + (index * 4 + bit) * scale, y + down * scale, scale, scale, value);
    }));
  }

  /** Which of the grays each pixel ends up. */
  tones() {
    this.toned ??= new Uint8Array(this.level.length);
    const [{ level, toned }, most] = [this, TONES.length - 1];
    for (let y = 0, i = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1, i += 1) {
        const seen = level[i];
        // 0.9999 less the weave is a whole tone up wherever what's left over is more than the weave.
        toned[i] = (seen > 0 ? (seen < 0.999 ? seen : 0.999) : 0) * most + (0.999999 - WEAVE[(y & 3) * 4 + (x & 3)]);
      }
    }
    return this.toned;
  }

  /** Puts it on a canvas the same size. */
  show(context) {
    this.image ??= context.createImageData(this.width, this.height);
    this.onto(new Uint32Array(this.image.data.buffer));
    context.putImageData(this.image, 0, 0);
  }

  /** Only the columns `from` up to `to`, as pixels: a piece of a picture several are drawing. */
  cut(from, to, out) {
    const [{ level, width, height }, most] = [this, TONES.length - 1];
    for (let y = 0, put = 0; y < height; y += 1) {
      for (let x = from, i = y * width + from; x < to; x += 1, i += 1, put += 1) {
        const seen = level[i];
        out[put] = GRAY[((seen > 0 ? (seen < 0.999 ? seen : 0.999) : 0) * most + (0.999999 - WEAVE[(y & 3) * 4 + (x & 3)])) | 0];
      }
    }
  }

  /** The same, onto a picture's pixels. */
  onto(out) {
    const tones = this.tones();
    for (let i = 0; i < out.length; i += 1) out[i] = GRAY[tones[i]];
  }
}

/** A picture seen through a magnifier: what's drawn on it comes out `by` times the size on `light`, with its curves and slants as fine as `light` is and its letters `by` pixels to a dot. */
export class Magnified {
  constructor(light, by) {
    Object.assign(this, { light, by, width: Math.ceil(light.width / by), height: Math.ceil(light.height / by) });
  }

  told(value) {
    const { by } = this;
    return typeof value === "function" ? (column, row) => value(column / by, row / by) : value;
  }

  rect(x, y, width, height, value) {
    const { by } = this;
    const [left, top] = [Math.round(x * by), Math.round(y * by)];
    this.light.rect(left, top, Math.max(1, Math.round((x + width) * by) - left), Math.max(1, Math.round((y + height) * by) - top), this.told(value));
  }

  set(x, y, value) {
    this.rect(Math.floor(x), Math.floor(y), 1, 1, value);
  }

  disc(x, y, radius, value) {
    const { by } = this;
    this.light.disc((x + 0.5) * by, (y + 0.5) * by, (radius + 0.4) * by, value);
  }

  /** A drop of water on glass: darker at the top, with the light from below caught in the bottom of it. */
  drop(x, y, radius) {
    const { light, by } = this;
    const [middle, centre, size] = [x * by, y * by, radius * by];
    for (let row = -Math.ceil(size); row <= size; row += 1) for (let column = -Math.ceil(size); column <= size; column += 1) {
      const away = Math.hypot(column, row) / size;
      if (away <= 1) light.add(middle + column, centre + row, away < 0.4 && row < 0 ? 0.3 : (row / size) * 0.24);
    }
  }

  glow(x, y, radius, value) {
    this.light.glow(x * this.by, y * this.by, radius * this.by, value);
  }

  shape(points, value) {
    this.light.shape(points.map(([x, y]) => [x * this.by, y * this.by]), this.told(value));
  }

  /** `thick` is in this picture's own pixels. */
  line(fromX, fromY, toX, toY, value, thick = 0.8) {
    const long = Math.hypot(toX - fromX, toY - fromY) || 1;
    const [x, y] = [(((toY - fromY) / long) * thick) / 2, ((-(toX - fromX) / long) * thick) / 2];
    this.shape([[fromX + x, fromY + y], [toX + x, toY + y], [toX - x, toY - y], [fromX - x, fromY - y]].map(([a, b]) => [a + 0.5, b + 0.5]), value);
  }

  text(x, y, words, value, scale = 1) {
    [...words].forEach((letter, index) => FONT[letter]?.forEach((row, down) => {
      for (let bit = 0; bit < 3; bit += 1) if (row & (4 >> bit)) this.rect(x + (index * 4 + bit) * scale, y + down * scale, scale, scale, value);
    }));
  }
}

export const MOST_TONES = TONES.length;
/** How bright one of the grays is, from 0 to 1. */
export const toneLevel = (tone) => tone / (TONES.length - 1);
export const toneGray = (tone) => TONES[tone];
/** A picture kept as its grays, put on a canvas the same size. */
export function showTones(context, { width, height, tones }) {
  const image = context.createImageData(width, height);
  new Uint32Array(image.data.buffer).forEach((_, i, out) => { out[i] = GRAY[tones[i]]; });
  context.putImageData(image, 0, 0);
}
