// Mothlight's routes, in course units. Every night starts on the same plain porch.
// Lights: x is the middle, y the landing surface, w the width; `sway` moves one up
// and down. Bats patrol up and down between lights. A breeze pushes the moth while
// it is between x and x + w: below 0 lifts it, above 0 presses it down.

export const START = { x: 14, y: 66, w: 26 };
export const ENDLESS = "morning";

export const NIGHTS = [
  {
    id: "porch",
    name: "The porch",
    about: "Six lights, close together.",
    lights: [
      { x: 58, y: 66, w: 28 }, { x: 110, y: 58, w: 22 }, { x: 168, y: 70, w: 18 },
      { x: 230, y: 52, w: 16 }, { x: 298, y: 68, w: 14 }, { x: 372, y: 56, w: 14 },
    ],
  },
  {
    id: "lane",
    name: "The long lane",
    about: "Longer flights between smaller lights.",
    lights: [
      { x: 74, y: 62, w: 22 }, { x: 140, y: 74, w: 18 }, { x: 212, y: 46, w: 18 }, { x: 286, y: 72, w: 16 },
      { x: 360, y: 40, w: 16 }, { x: 436, y: 70, w: 14 }, { x: 512, y: 54, w: 14 },
    ],
  },
  {
    id: "breeze",
    name: "The breeze",
    about: "The wind lifts you, or presses you down.",
    lights: [
      { x: 66, y: 60, w: 24 }, { x: 128, y: 64, w: 20 }, { x: 194, y: 50, w: 20 }, { x: 260, y: 70, w: 18 },
      { x: 328, y: 52, w: 18 }, { x: 396, y: 66, w: 16 }, { x: 466, y: 56, w: 16 },
    ],
    breezes: [
      { x: 84, w: 28, push: -11 }, { x: 150, w: 28, push: 9 }, { x: 214, w: 30, push: -13 },
      { x: 284, w: 30, push: 11 }, { x: 346, w: 34, push: -14 }, { x: 416, w: 34, push: 12 },
    ],
  },
  {
    id: "bats",
    name: "The bats",
    about: "Wait for your moment, then go.",
    lights: [
      { x: 64, y: 64, w: 24 }, { x: 128, y: 60, w: 20 }, { x: 196, y: 68, w: 20 }, { x: 264, y: 54, w: 18 },
      { x: 332, y: 66, w: 18 }, { x: 402, y: 52, w: 16 }, { x: 472, y: 64, w: 16 },
    ],
    bats: [
      { x: 96, y: 36, range: 16, period: 3.2 }, { x: 162, y: 44, range: 20, period: 3 }, { x: 230, y: 40, range: 22, period: 2.8 },
      { x: 298, y: 42, range: 22, period: 2.6 }, { x: 367, y: 40, range: 22, period: 2.6 }, { x: 437, y: 38, range: 24, period: 2.4 },
    ],
  },
  {
    id: "lanterns",
    name: "The lanterns",
    about: "Hanging lights that never keep still.",
    lights: [
      { x: 64, y: 62, w: 24, sway: { range: 5, period: 4 } }, { x: 128, y: 58, w: 22, sway: { range: 8, period: 4 } },
      { x: 194, y: 64, w: 20, sway: { range: 9, period: 3.6 } }, { x: 260, y: 58, w: 22, sway: { range: 5, period: 4 } },
      { x: 328, y: 60, w: 18, sway: { range: 8, period: 3.4 } }, { x: 398, y: 48, w: 18, sway: { range: 13, period: 3.4 } },
      { x: 468, y: 60, w: 16, sway: { range: 13, period: 3.2 } },
    ],
  },
  {
    id: "storm",
    name: "The storm",
    about: "Wind, bats and lanterns together, in the rain.",
    rain: true,
    lights: [
      { x: 66, y: 62, w: 22 }, { x: 132, y: 56, w: 20, sway: { range: 7, period: 3.6 } }, { x: 202, y: 68, w: 18 },
      { x: 270, y: 50, w: 18, sway: { range: 9, period: 3.4 } }, { x: 342, y: 66, w: 18 }, { x: 412, y: 54, w: 16, sway: { range: 10, period: 3.4 } },
      { x: 484, y: 70, w: 16 }, { x: 558, y: 50, w: 16 },
    ],
    breezes: [{ x: 86, w: 28, push: 9 }, { x: 292, w: 32, push: -12 }, { x: 434, w: 32, push: 10 }],
    bats: [{ x: 168, y: 42, range: 20, period: 2.8 }, { x: 236, y: 40, range: 20, period: 2.8 }, { x: 378, y: 40, range: 22, period: 2.6 }, { x: 522, y: 40, range: 22, period: 2.6 }],
  },
];

export const findNight = (id) => NIGHTS.find((night) => night.id === id) ?? null;

/** Adds the next light, and whatever lies before it, to an endless route. */
export function extendRoute(route, random = Math.random) {
  const count = route.lights.length;
  const last = route.lights.at(-1) ?? START;
  const hard = Math.min(1, count / 25); // 0 at the first light, 1 from the 25th
  const gap = 50 + hard * 14 + random() * 12;
  const light = {
    x: Math.round(last.x + gap),
    y: Math.round(Math.min(74, Math.max(44, last.y + (random() * 2 - 1) * 24))),
    w: Math.round(26 - hard * 11),
  };
  const middle = Math.round(last.x + gap / 2);
  const kind = count < 4 ? 1 : random();
  if (kind < 0.24) route.bats.push({ x: middle, y: 40, range: Math.round(16 + hard * 6), period: 3 - hard * 0.5 });
  else if (kind < 0.48) route.breezes.push({ x: middle - 14, w: 28, push: (random() < 0.5 ? -1 : 1) * Math.round(8 + hard * 4) });
  else if (kind < 0.72) light.sway = { range: Math.round(5 + hard * 7), period: 4 - hard * 0.6 };
  route.lights.push(light);
}
