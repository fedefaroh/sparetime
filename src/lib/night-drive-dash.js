// The inside of the car: the pillars, the wipers, the dials, the wheel in your hands, and the radio. No React.
import { carOf, milesAnHour } from "./night-drive.js";

/** Where things sit on the dashboard, in the picture's own pixels. The radio's keys are laid over it. */
export function dashParts(width, height) {
  const small = width < 250;
  const tight = width < 176; // the narrowest phones: the wheel moves over for the radio
  // A phone held upright has the height for the radio to sit above the wheel, not beside it.
  const lift = small && height > 190 ? 40 : 0;
  const box = small ? { width: 78, height: 30 } : { width: 96, height: 28 };
  const radio = { ...box, x: width - box.width - (small ? 6 : Math.round(width * 0.08)), y: height - box.height - 9 - lift, next: small ? 24 : 22 };
  return {
    lift,
    wheel: lift ? { x: Math.round(width * 0.36), y: height + 8, radius: 38 } : { x: tight ? 22 : small ? 46 : Math.round(width * 0.23), y: height + 10, radius: tight ? 34 : small ? 40 : 46 },
    dials: small ? [] : [Math.round(width * 0.23) + 68, Math.round(width * 0.23) + 104].filter((x) => x < radio.x - 20),
    radio,
  };
}

export function drawDash(p, drive, { radio, still, passing = 0, air }) {
  const { width, height } = p;
  const { wheel, dials, lift, radio: box } = dashParts(width, height);
  const body = 0.045;
  const edge = height - lift; // where the dashboard would end if the radio weren't above the wheel
  const top = edge - 47;
  p.shape([[0, 0], [width * 0.045, 0], [0, height * 0.4]], body * 0.7);
  p.shape([[width, 0], [width * 0.955, 0], [width, height * 0.4]], body * 0.7);
  p.rect(width / 2 - 26, 2, 52, 15, 0.02);
  p.rect(width / 2 - 24, 4, 48, 11, 0.1);
  drawMirror(p, width / 2, 4, drive);
  const charm = carOf(drive.car).body?.fitted.charm ?? "nothing";
  if (charm !== "nothing") drawCharm(p, width / 2, 17, charm, drive, still);

  // Drops gather, and the wipers take them away.
  const falling = Math.min(1.6, air.rain + air.snow * 0.7);
  const sweep = still || falling < 0.1 ? 0 : (drive.ticks % 96) / 96;
  const swing = sweep < 0.5 ? sweep * 2 : 2 - sweep * 2;
  if (!still) for (let i = 0; i < Math.round(40 * falling); i += 1) {
    const seed = Math.sin(i * 91.7 + Math.floor((drive.ticks + i * 7) / 48) * 3.1) * 43758.5;
    const [x, y] = [(seed - Math.floor(seed)) * width, (((i * 37) % 100) / 100) * (top - 6)];
    if (p.drop) p.drop(x, y, 0.7 + ((i * 13) % 10) * 0.07);
    else {
      p.disc(x, y, 1, 0.12);
      p.set(x, y, 0.6);
    }
  }
  const long = Math.min(80, width * 0.25);
  for (const foot of [width * 0.27, width * 0.62]) {
    const angle = Math.PI * (1.02 + swing * 0.62);
    const [x, y] = [foot + Math.cos(angle) * -long, top + Math.sin(angle) * long];
    p.line(foot, top, x, Math.min(top, y), 0.02);
    p.line(foot + 1, top, x + 1, Math.min(top, y), 0.13);
  }

  // The bonnet, with whatever light there is lying along it.
  if (height > 150 && !carOf(drive.car).snub) {
    p.shape([[width * 0.03, top + 4], [width * 0.1, top - 4], [width * 0.3, top - 8], [width * 0.62, top - 8], [width * 0.88, top - 4], [width * 0.97, top + 4]], 0.07 + passing * 0.12);
    p.line(width * 0.3, top - 8, width * 0.62, top - 8, 0.3 + passing * 0.4);
    p.line(width * 0.1, top - 4, width * 0.3, top - 8, 0.2 + passing * 0.3);
    p.line(width * 0.62, top - 8, width * 0.88, top - 4, 0.2 + passing * 0.3);
  }

  if (carOf(drive.car).block) {
    // An engine this big stands in the view.
    const [x, shake] = [width * 0.47, still || !drive.moved ? 0 : drive.ticks % 4 < 2 ? 1 : 0];
    p.rect(x - 25, top - 19 + shake, 50, 13, 0.1 + passing * 0.15);
    p.rect(x - 28, top - 21 + shake, 56, 3, 0.42 + passing * 0.3);
    for (let k = 0; k < 4; k += 1) {
      p.rect(x - 22 + k * 12, top - 29 + shake, 8, 8, 0.3 + passing * 0.3);
      p.rect(x - 21 + k * 12, top - 29 + shake, 6, 2, 0.02);
    }
  }

  p.shape([[0, edge - 41], [width * 0.13, edge - 49], [width * 0.45, edge - 54], [width * 0.82, edge - 50], [width, edge - 43], [width, height], [0, height]], (x, y) => body + passing * 0.05 + (y < edge - 45 ? 0.05 : 0));
  // Air vents at either end, and the seam along the front.
  if (!lift) for (const x of [4, width - 18]) for (let k = 0; k < 4; k += 1) p.rect(x, edge - 34 + k * 3, 14, 1, 0.13);
  p.line(0, edge - (lift ? 4 : 12), width, edge - (lift ? 4 : 12), 0.02);

  const miles = milesAnHour(drive);
  dials.forEach((x, index) => {
    const y = height - 28;
    p.disc(x, y, 17, 0.015);
    p.glow(x, y, 23, 0.12);
    const hand = (share, from, to, tone) => {
      const angle = 2.4 + share * 4.6;
      p.line(x + Math.cos(angle) * from, y + Math.sin(angle) * from, x + Math.cos(angle) * to, y + Math.sin(angle) * to, tone);
    };
    for (let i = 0; i < 11; i += 1) hand(i / 10, 14, 16.5, 0.85);
    hand(index ? drive.revs * 0.92 : Math.min(1, miles / 120), 0, 13, 1);
    p.disc(x, y, 2, 0.8);
    p.text(x - 5, y + 9, index ? "RPM" : "MPH", 0.6);
  });
  // The gear between the dials, and a warning when a lamp is out.
  if (dials.length === 2) p.text((dials[0] + dials[1]) / 2 - 1, height - 43, drive.ahead < -0.3 ? "R" : String(drive.gear + 1), 0.9);
  if (dials.length && drive.lamps.includes(false)) p.text((dials[0] + dials.at(-1)) / 2 - 7, height - 7, "LAMP", 1);
  if (!dials.length) {
    const words = String(miles);
    const size = lift ? 3 : 2;
    const [x, y] = [box.x + box.width - words.length * size * 4, lift ? height - 24 : box.y - 14];
    if (!lift) {
      // It sits up above the radio, so it has a hood of its own to be read against.
      const [left, right] = [box.x + box.width - 32, box.x + box.width + 3];
      p.shape([[left - 4, y + 13], [left, y - 5], [right, y - 5], [right + 4, y + 13]], body);
      p.line(left, y - 5, right, y - 5, 0.3 + passing * 0.4);
    }
    p.text(x + 1, y + 1, words, 0.02, size);
    p.text(x, y, words, 1, size);
  }

  if (radio) drawRadio(p, box, radio);
  drawWheel(p, wheel, drive.steer * 0.95 + drive.wheel * 0.5);
}

/** What hangs from the mirror, swinging out as you turn. */
function drawCharm(p, x, y, charm, drive, still) {
  const lean = still ? 0 : Math.max(-9, Math.min(9, drive.turning * drive.ahead * 0.55 + Math.sin(drive.ticks * 0.07) * Math.min(1, drive.ahead / 12)));
  const [middle, foot] = [x + lean, y + 13];
  p.line(x, y, middle, foot, 0.3);
  if (charm === "dice") for (const [dx, dy, dots] of [[-5, 0, [[1, 1], [4, 4]]], [2, 3, [[1, 1], [4, 1], [1, 4], [4, 4]]]]) {
    p.rect(middle + dx - 1, foot + dy - 1, 9, 9, 0.02);
    p.rect(middle + dx, foot + dy, 7, 7, 0.72);
    for (const [a, b] of dots) p.rect(middle + dx + a, foot + dy + b, 2, 2, 0.02);
  } else if (charm === "pine") {
    p.rect(middle - 2, foot + 13, 5, 5, 0.02);
    p.rect(middle - 1, foot + 13, 3, 4, 0.6);
    p.shape([[middle + 0.5, foot - 2], [middle + 9.5, foot + 15], [middle - 8.5, foot + 15]], 0.02);
    for (const [top, wide, tall] of [[8, 7, 6], [4, 5.5, 6], [0, 4, 5]]) p.shape([[middle + 0.5, foot + top], [middle + 0.5 + wide, foot + top + tall], [middle + 0.5 - wide, foot + top + tall]], top % 8 ? 0.62 : 0.8);
  } else {
    for (let dy = -7; dy <= 7; dy += 1) for (let dx = -7; dx <= 7; dx += 1) if (Math.hypot(dx, dy) < 7 && Math.hypot(dx - 3, dy + 2) > 5.6) p.set(middle + dx, foot + 7 + dy, 0.85);
  }
}

/** What's behind you: the road going away, and red on it when you brake. */
function drawMirror(p, middle, y, drive) {
  const [red, foot] = [drive.braking && drive.moved ? 0.3 : 0.07, y + 11];
  for (let j = 4; j < 11; j += 1) p.rect(middle - 2 - (j - 4) * 2.6, y + j, 4 + (j - 4) * 5.2, 1, 0.06 + red * (j / 10));
  for (let k = 0; k < 4; k += 1) {
    const near = 1 - ((((drive.at + k * 9) % 36) + 36) % 36) / 36;
    const out = 3 + near ** 3 * 21;
    for (const side of [-1, 1]) if (out < 23) p.rect(middle + side * out, foot - 7 + near ** 3 * 4, 1, 1 + near ** 3 * 2, 0.35 + near * 0.3);
  }
}

function drawRadio(p, { x, y, width, height, next }, { on, name, dial }) {
  const face = width - next - 2;
  p.rect(x - 1, y - 1, width + 2, height + 2, 0.01);
  p.rect(x, y, face, height, 0.09);
  p.rect(x + face + 2, y, next, height, 0.09);
  p.rect(x, y, face, 1, 0.2);
  p.rect(x + face + 2, y, next, 1, 0.2);
  p.rect(x + 4, y + 4, face - 8, 9, on ? 0.92 : 0.2);
  for (let i = 0; i < (face - 10) / 6; i += 1) p.rect(x + 6 + i * 6, y + 4, 1, i % 3 ? 2 : 4, on ? 0.1 : 0.45);
  p.rect(x + 5 + dial * (face - 12), y + 4, 2, 9, on ? 0.02 : 0.6);
  const words = on ? name.toUpperCase() : "RADIO";
  p.text(x + 4, y + height - 10, words, on ? 0.95 : 0.5);
  const middle = x + face + 2 + Math.floor(next / 2);
  for (let k = 0; k < 4; k += 1) p.rect(middle - 4 + k, y + height / 2 - 4 + k, 1, 8 - k * 2, 0.85);
  p.rect(middle + 2, y + height / 2 - 4, 2, 8, 0.85);
  if (on) p.glow(x + face / 2, y + 8, face * 0.6, 0.07);
}

function drawWheel(p, { x, y, radius }, turn) {
  for (const spoke of [Math.PI, 0, Math.PI / 2]) {
    const angle = spoke + turn;
    for (let k = -2; k < 3; k += 1) p.line(x, y + k, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius + k, 0.11);
  }
  p.disc(x, y, 12, 0.09);
  if (p.light) {
    // Fine enough for a smooth rim: dark round the outside, lit along its middle, in shadow on the inside.
    const turns = 72;
    const at = (i, r) => [x + 0.5 + Math.cos((i / turns) * Math.PI * 2) * r * 1.08, y + 0.5 + Math.sin((i / turns) * Math.PI * 2) * r];
    for (const [from, to, tone] of [[-3.6, 3, 0.02], [-3, 1, 0.17], [-1.4, 0.8, 0.44], [0, 0.6, 0.6]]) {
      for (let i = turns / 2; i < turns; i += 1) p.shape([at(i, radius + from), at(i + 1.05, radius + from), at(i + 1.05, radius + to), at(i, radius + to)], tone);
    }
  } else for (let angle = 0; angle < Math.PI * 2; angle += 0.012) {
    for (let r = radius - 3; r <= radius + 2; r += 1) p.set(x + Math.cos(angle) * r * 1.08, y + Math.sin(angle) * r, r > radius ? 0.02 : r > radius - 2 ? 0.44 : 0.17);
  }
  for (const side of [-0.62, 0.62]) {
    const angle = -Math.PI / 2 + turn + side;
    const [handX, handY] = [x + Math.cos(angle) * radius * 1.08, y + Math.sin(angle) * radius];
    const elbow = side < 0 ? -11 : 5;
    p.shape([[handX - 6, handY + 2], [handX + 6, handY + 2], [x + side * 34 + elbow + 14, p.height + 1], [x + side * 34 + elbow, p.height + 1]], 0.13);
    p.disc(handX, handY, 7, 0.02);
    p.disc(handX, handY, 6, 0.4);
    for (let k = -1; k < 2; k += 1) p.line(handX + k * 3, handY - 6, handX + k * 3, handY - 1, 0.08);
  }
}
