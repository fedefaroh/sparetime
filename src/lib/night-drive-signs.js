// The names on the front of Night Drive, as things standing in its pictures: lit letters over the canal, and a sign by the coast road. No React.
/** Five squares by seven to a letter. */
const TALL = {
  N: ["10001","11001","11101","10111","10011","10001","10001"], I: ["111","010","010","010","010","010","111"], G: ["01110","10001","10000","10111","10001","10001","01110"],
  H: ["10001","10001","10001","11111","10001","10001","10001"], T: ["11111","00100","00100","00100","00100","00100","00100"], S: ["01111","10000","10000","01110","00001","00001","11110"],
  F: ["11111","10000","10000","11110","10000","10000","10000"], J: ["00111","00010","00010","00010","00010","10010","01100"], U: ["10001","10001","10001","10001","10001","10001","01110"],
  D: ["11110","10001","10001","10001","10001","10001","11110"], R: ["11110","10001","10001","11110","10100","10010","10001"], V: ["10001","10001","10001","10001","10001","01010","00100"], E: ["11111","10000","10000","11110","10000","10000","11111"],
};
const wide = (word) => [...word].reduce((sum, letter) => sum + TALL[letter][0].length + 1, -1);
/** Puts a word up: `put(u, v)` gets each square, from the left and from the top. */
function squares(word, put) {
  let left = 0;
  for (const letter of word) {
    TALL[letter].forEach((row, v) => [...row].forEach((on, u) => on === "1" && put(left + u, v)));
    left += TALL[letter][0].length + 1;
  }
}

/** Two rows of lit letters on an iron frame, from one side of the canal to the other. */
export function banner(p, to, g, glows) {
  const z = 13;
  const [left, right, top, one] = [-5, 3, 7.35, 0.262];
  const box = (x, y, w, h, tone) => {
    const [ax, ay] = to(x, y, z);
    const [bx, by] = to(x + w, y - h, z);
    p.rect(ax, ay, Math.max(1, bx - ax), Math.max(1, by - ay), tone);
  };
  const iron = 0.07;
  for (const x of [left, right]) {
    box(x - 0.13, top + 0.25, 0.26, top + 0.25, iron);
    box(x - 0.13, top + 0.25, 0.07, top + 0.25, 0.26);
    box(x - 0.3, 0.5, 0.6, 0.5, iron);
    box(x - 0.25, top + 0.5, 0.5, 0.25, iron);
  }
  for (const y of [top + 0.12, top - 7.6 * one, top - 15.8 * one]) box(left, y, right - left, 0.11, iron);
  for (let k = 1; k < 9; k += 1) box(left + (k * (right - left)) / 9, top, 0.05, 15.8 * one, 0.09);
  ["NIGHT", "SHIFT"].forEach((word, row) => {
    const from = (left + right) / 2 - (wide(word) * one) / 2;
    const head = top - 0.12 - row * 8.2 * one;
    if (glows) {
      const [cx, cy, s] = to((left + right) / 2, head - 3.5 * one, z);
      p.glow(cx, cy, 3.6 * s, 0.2);
    }
    // A dark tin edge behind each letter, then the letter, then a bulb in every square of it.
    squares(word, (u, v) => box(from + (u - 0.22) * one, head - (v - 0.22) * one, 1.44 * one, 1.44 * one, 0.03));
    squares(word, (u, v) => box(from + u * one, head - v * one, one * 1.04, one * 1.04, 0.86));
    squares(word, (u, v) => {
      const [x, y, s] = to(from + (u + 0.5) * one, head - (v + 0.5) * one, z);
      if (one * s > 4) p.rect(x - 0.05 * s, y - 0.05 * s, Math.max(1, 0.1 * s), Math.max(1, 0.1 * s), 1.2);
    });
  });
}

/** A road sign past the fence, facing you, with your headlamps on it. */
export function roadSign(p, to) {
  const z = 19;
  const [middle, foot, w, h, base] = [-6.3, -1.6, 7.5, 4.75, 2.3];
  const box = (x, y, across, down, tone) => {
    const [ax, ay] = to(x, y, z);
    const [bx, by] = to(x + across, y - down, z);
    p.rect(ax, ay, Math.max(1, bx - ax), Math.max(1, by - ay), tone);
  };
  const top = base + h;
  for (const x of [middle - 2.4, middle + 2.2]) {
    box(x, base + 0.2, 0.2, base + 0.2 - foot, 0.3);
    box(x, base + 0.2, 0.06, base + 0.2 - foot, 0.55);
  }
  box(middle - w / 2 - 0.05, top + 0.05, w + 0.1, h + 0.1, 0.03);
  box(middle - w / 2, top, w, h, 0.92);
  box(middle - w / 2 + 0.17, top - 0.17, w - 0.34, h - 0.34, 0.13);
  ["JUST", "DRIVE"].forEach((word, row) => {
    const one = 0.246;
    squares(word, (u, v) => box(middle - w / 2 + 0.55 + u * one, top - 0.48 - row * 8.1 * one - v * one, one * 1.04, one * 1.04, 1));
  });
}
