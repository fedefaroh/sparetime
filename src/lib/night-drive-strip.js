// The top of your own dashboard, along the bottom of the picture when you're outside the car: the road from the
// side, how far you've come or how long is left, and your speed. No React.
import { findRoad } from "./night-drive-roads.js";

/** How many of the picture's rows it takes. */
export const stripTall = (g) => Math.round(Math.max(24, 21 * g));

/**
 * `speed` is in miles an hour, `flag` where a job goes next in metres or null, and `reading` what the middle says: a
 * number and a word after it, ["2:33", "left"]. With `only` it's just the speed, on a piece of the dashboard its own size.
 */
export function drawStrip(p, drive, { speed, flag = null, reading, only = false, g }) {
  const tall = stripTall(g);
  const [wide, top, one] = [p.width, p.height - tall, Math.max(1, Math.round(g))];
  const small = Math.max(1, Math.round(one * 0.75));
  const digit = Math.max(3, Math.floor((tall - one * 6) / 5));
  const [y, high] = [top + Math.round((tall - digit * 5 - one * 4) / 2), digit * 5 + one * 4];
  const edge = Math.round(7 * g);
  const right = wide - edge - 12 * small - one * 3; // where the speed ends, and MPH begins
  const speedWide = digit * 11 + one * 4;
  // It curves away a little at each side, and its edge catches the light from the road.
  for (let x = only ? right - speedWide - edge : 0; x < wide; x += 1) {
    const from = top - one * 3 + Math.round(((x / wide) * 2 - 1) ** 4 * 4 * g);
    p.rect(x, from, 1, p.height - from, 0.055);
    p.rect(x, from, 1, one, 0.36);
    p.rect(x, from + one, 1, one, 0.16);
  }
  const well = (x, across) => {
    p.rect(x - one, y - one, across + one * 2, high + one * 2, 0.02);
    p.rect(x - one, y + high, across + one * 2, one, 0.24);
    p.rect(x, y, across, high, 0.015);
  };
  well(right - speedWide, speedWide);
  const miles = String(speed);
  p.text(right - one * 2 - miles.length * digit * 4 + digit, y + one * 2, miles, 1, digit);
  p.text(right + one * 3, y + high - 5 * small, "MPH", 0.55, small);
  if (only) return;

  // How far, or how long is left, on wheels that turn.
  const [number, word] = [[...reading[0]], reading[1].toUpperCase()];
  const less = Math.max(2, digit - one);
  const wheel = less * 3 + one * 3;
  const between = less + one * 2; // a point or a colon
  const isDigit = (mark) => /\d/.test(mark);
  const across = number.reduce((sum, mark) => sum + (isDigit(mark) ? wheel : between), 0);
  const gap = Math.round(8 * g);
  const from = right - speedWide - gap - across - word.length * 4 * small - one * 3;
  p.rect(from - one, y - one, across + one, high + one * 2, 0.02);
  let x = from;
  for (const mark of number) {
    if (isDigit(mark)) {
      p.rect(x, y, wheel - one, high, 0.13);
      p.rect(x, y, wheel - one, one, 0.05);
      p.rect(x, y + high - one, wheel - one, one, 0.05);
      p.text(x + one, y + Math.round((high - less * 5) / 2), mark, 0.96, less);
      x += wheel;
    } else {
      for (const down of mark === ":" ? [0.34, 0.66] : [0.8]) p.rect(x + one * 0.5, y + high * down - less / 2, less, less, 0.8);
      x += between;
    }
  }
  p.text(x + one * 2, y + high - 5 * small, word, 0.55, small);

  // The road from the side, as a lit line in a window of its own, with where you are and where you're going.
  const road = findRoad(drive.road);
  const [left, room] = [edge, from - gap - edge];
  if (room < 30) return;
  well(left, room);
  const share = (metres) => (((metres % road.length) + road.length) % road.length) / road.length;
  // On the road with no end it's the road that goes by, and you're always in the middle of it.
  const by = road.endless ? share(drive.at) - 0.5 : 0;
  const now = (road.endless ? 0.5 : share(drive.at)) * (room - 1);
  const rise = (k) => ((road.height[(Math.min(road.count - 1, Math.floor((k / room) * road.count)) + Math.round(by * road.count) + road.count) % road.count] - road.low) / Math.max(20, road.high - road.low)) * (high - one * 6);
  for (let k = 0; k < room; k += 1) {
    const up = Math.round(rise(k));
    p.rect(left + k, y + high - one * 2 - up, 1, up + one * 2, k <= now ? 0.3 : 0.1);
    p.rect(left + k, y + high - one * 3 - up, 1, one, k <= now ? 0.95 : 0.45);
  }
  if (flag !== null) {
    const there = Math.round(share(flag) * (room - 1 - one * 4));
    p.rect(left + there, y + one, one, high - one * 2, 0.75);
    p.rect(left + there, y + one, one * 4, one * 3, 1);
  }
  const spot = one * 5;
  const [here, up] = [Math.max(left, Math.min(left + room - spot, left + now - spot / 2)), y + high - one * 3 - rise(Math.floor(now))];
  p.rect(here - one, up - spot / 2 - one, spot + one * 2, spot + one * 2, 0.02);
  p.rect(here, up - spot / 2, spot, spot, 1);
}
