import { fineArches, fineBack, fineGlass, fineLens, fineRoof, fineRound, fineSide, fineWheel } from "./night-drive-close.js";
import { drawFittings, upAt } from "./night-drive-fittings.js";

// The cars themselves, as solid shapes that can be turned any way and seen from anywhere.
// Points are [right, up, forward] in metres from the middle of the car, on the ground. No React.

// Seen from the side: `lower` and `cabin` are [forward, up] round the outline, and the cabin leans in
// from `foot` to `roof` as it rises. `glass` is the side windows, `doors` where the doors meet, `back`
// and `lamp` what each end has on it. `paint` is how light the car is.
const BODIES = {
  wren: {
    lower: [[-1.66, 0.3], [-1.72, 0.52], [-1.68, 0.9], [0.78, 0.92], [1.5, 0.78], [1.68, 0.6], [1.68, 0.3]],
    cabin: [[-1.62, 0.9], [-1.26, 1.4], [0.02, 1.42], [0.76, 0.92]],
    glass: [[[-1.4, 0.96], [-1.14, 1.34], [-0.46, 1.35], [-0.46, 0.96]], [[-0.34, 0.96], [-0.34, 1.35], [-0.02, 1.35], [0.56, 0.96]]],
    doors: [0.64, -0.4], half: 0.78, foot: 0.71, roof: 0.57, axles: [-1.1, 1.06], tyre: 0.31, paint: 0.56, chrome: 0.62,
    back: { low: 0.57, high: 0.82, out: 0.22, wide: 0.19 }, lamp: { up: 0.62, out: 0.24, size: 0.13, square: true },
  },
  alderman: {
    lower: [[-2.3, 0.32], [-2.36, 0.55], [-2.28, 0.86], [-1.5, 0.93], [0.8, 0.95], [2.1, 0.88], [2.3, 0.62], [2.3, 0.32]],
    cabin: [[-1.6, 0.92], [-1.12, 1.4], [0.1, 1.45], [0.74, 0.94]],
    glass: [[[-1.3, 0.98], [-1.02, 1.34], [-0.42, 1.37], [-0.42, 0.98]], [[-0.32, 0.98], [-0.32, 1.37], [0.02, 1.38], [0.56, 0.98]]],
    doors: [0.7, -0.38, -1.2], half: 0.9, foot: 0.8, roof: 0.62, axles: [-1.45, 1.42], tyre: 0.34, paint: 0.21, chrome: 0.62,
    back: { low: 0.5, high: 0.84, out: 0.16, wide: 0.1 }, lamp: { up: 0.66, out: 0.24, size: 0.14, twin: 0.3 },
  },
  magpie: {
    lower: [[-1.86, 0.24], [-1.94, 0.5], [-1.86, 0.84], [-0.9, 0.84], [0.5, 0.78], [1.7, 0.6], [1.94, 0.46], [1.94, 0.24]],
    cabin: [[-1.5, 0.83], [-0.72, 1.17], [-0.14, 1.19], [0.72, 0.76]],
    glass: [[[-0.86, 0.85], [-0.6, 1.12], [-0.16, 1.13], [0.42, 0.85]]],
    doors: [0.5, -0.7], half: 0.88, foot: 0.74, roof: 0.52, axles: [-1.18, 1.2], tyre: 0.32, paint: 0.62, stripe: true, wing: true,
    back: { low: 0.58, high: 0.7, out: 0.32, wide: 0.27 }, lamp: { up: 0.52, out: 0.24, size: 0.1, square: true },
  },
  parcel: {
    lower: [[-1.98, 0.34], [-2.02, 0.6], [-2.0, 1.0], [1.24, 1.0], [1.86, 0.9], [2.0, 0.66], [2.0, 0.34]],
    cabin: [[-1.98, 1.0], [-1.92, 2.08], [0.62, 2.12], [1.26, 1.0]],
    glass: [[[-0.02, 1.08], [-0.02, 1.72], [0.7, 1.72], [1.06, 1.08]]],
    doors: [1.0, -0.1], half: 0.86, foot: 0.84, roof: 0.76, axles: [-1.3, 1.3], tyre: 0.33, paint: 0.62, sign: "LOAF", blank: true,
    back: { low: 0.62, high: 0.94, out: 0.1, wide: 0.08 }, lamp: { up: 0.74, out: 0.22, size: 0.14 },
  },
  badger: {
    lower: [[-1.76, 0.36], [-1.82, 0.6], [-1.78, 0.93], [0.76, 0.95], [1.62, 0.82], [1.82, 0.62], [1.82, 0.36]],
    cabin: [[-1.7, 0.92], [-1.18, 1.41], [0.02, 1.44], [0.74, 0.94]],
    glass: [[[-1.44, 0.98], [-1.08, 1.35], [-0.5, 1.37], [-0.5, 0.98]], [[-0.38, 0.98], [-0.38, 1.37], [-0.02, 1.37], [0.54, 0.98]]],
    doors: [0.62, -0.44], half: 0.84, foot: 0.74, roof: 0.6, axles: [-1.18, 1.18], tyre: 0.34, paint: 0.5, number: "17", flaps: true, spots: true,
    back: { low: 0.62, high: 0.86, out: 0.19, wide: 0.15 }, lamp: { up: 0.66, out: 0.22, size: 0.13 },
  },
  cab: {
    lower: [[-2.02, 0.34], [-2.1, 0.58], [-2.02, 0.94], [0.7, 0.98], [1.66, 0.92], [2.0, 0.66], [2.0, 0.34]],
    cabin: [[-1.72, 0.94], [-1.4, 1.52], [0.16, 1.58], [0.7, 0.97]],
    glass: [[[-1.44, 1.0], [-1.24, 1.46], [-0.56, 1.49], [-0.56, 1.0]], [[-0.46, 1.0], [-0.46, 1.49], [0.1, 1.5], [0.54, 1.0]]],
    doors: [0.62, -0.5, -1.36], half: 0.86, foot: 0.78, roof: 0.66, axles: [-1.4, 1.38], tyre: 0.34, paint: 0.25, chrome: 0.45, hire: true,
    back: { low: 0.6, high: 0.86, out: 0.17, wide: 0.11 }, lamp: { up: 0.72, out: 0.2, size: 0.15 },
  },
};
export const BODY_IDS = Object.keys(BODIES);

export const bodyOf = (car) => (typeof car === "string" ? BODIES[car] : car.body);
/** Where to look out over a car's bonnet from: so many metres behind its middle, and up. */
export function seatOver(car) {
  const { cabin } = bodyOf(car);
  const [front, belt] = cabin.at(-1);
  return { back: 1.3 - front, up: belt + 0.58 };
}
/** The outline of what's in front of a place along the car. */
function ahead(lower, from) {
  const top = lower.filter(([, up], i) => i > 1 && up > lower[0][1]);
  const after = top.findIndex(([forward]) => forward > from);
  const [[a, low], [b, high]] = [top[after - 1], top[after]];
  return [[from, lower[0][1]], [from, low + ((high - low) * (from - a)) / (b - a)], ...lower.slice(lower.indexOf(top[after]))];
}

/** Draws one of the six by its id, or a car from the Garage. `eye`: { middle, horizon, reach, up }. `pose`: { x, z, ground, yaw, roll, pitch, heave, steer, light, braking, reversing, lamps, dark, tick }. `heave` is how far it has risen on its springs. `dark` leaves its lamps off. `fine` draws it in more detail, for standing close, `empty` leaves nobody in it, and `soft` leaves its shadow to whoever's drawing the floor. `over` draws only the bonnet, seen from that many metres behind the middle. */
export function drawBody(p, car, eye, pose) {
  const whole = bodyOf(car);
  const body = pose.over === undefined ? whole : { ...whole, lower: ahead(whole.lower, 0.16 - pose.over) };
  const { x: carX, z: carZ, ground, yaw, roll, pitch, light, heave = 0 } = pose;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const place = ([right, up, forward], still = false) => {
    const leant = still ? up : up + heave + right * roll * 0.5 + forward * pitch;
    const over = still ? right : right + up * roll;
    return [carX + over * cos + forward * sin, ground + leant, carZ + forward * cos - over * sin];
  };
  const seen = ([x, y, z]) => [eye.middle + (x * eye.reach) / z, eye.horizon - ((y - eye.up) * eye.reach) / z];
  const flat = (points, value, still) => p.shape(points.map((point) => seen(place(point, still))), value);

  // Which faces of a solid look this way, and how much light each takes.
  const solid = (faces, middle, shade) => {
    const centre = place(middle);
    for (const face of faces) {
      const at = face.map((point) => place(point));
      const [a, b, c] = at;
      let normal = [
        (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
        (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
        (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
      ];
      const size = Math.hypot(...normal) || 1;
      const outward = Math.sign(normal[0] * (a[0] - centre[0]) + normal[1] * (a[1] - centre[1]) + normal[2] * (a[2] - centre[2])) || 1;
      normal = normal.map((part) => (part * outward) / size);
      if (normal[0] * a[0] + normal[1] * (a[1] - eye.up) + normal[2] * a[2] >= 0) continue;
      p.shape(at.map(seen), shade(normal, face));
    }
  };
  const extrude = (profile, low, high) => {
    const [bottom, top] = [Math.min(...profile.map(([, up]) => up)), Math.max(...profile.map(([, up]) => up))];
    const wide = (up) => low + ((high - low) * (up - bottom)) / (top - bottom);
    const edge = (side) => profile.map(([forward, up]) => [side * wide(up), up, forward]);
    return [edge(-1), edge(1), ...profile.map(([forward, up], i) => {
      const [nextForward, nextUp] = profile[(i + 1) % profile.length];
      return [[-wide(up), up, forward], [wide(up), up, forward], [wide(nextUp), nextUp, nextForward], [-wide(nextUp), nextUp, nextForward]];
    })];
  };

  const { half, foot, roof, tyre, lower } = body;
  const ends = lower.map(([forward]) => forward);
  const [rear, nose] = [Math.min(...ends) - 0.01, Math.max(...ends) + 0.01];
  const [belt, top] = [Math.min(...body.cabin.map(([, up]) => up)), Math.max(...body.cabin.map(([, up]) => up))];
  const sill = lower[0][1];
  const badge = (sill + belt) / 2 + 0.02;
  const disc = body.fitted ? 0.27 : 0.23; // the round patch the number is painted on
  if (pose.over === undefined && !pose.soft) flat([[-half - 0.1, 0, rear - 0.04], [half + 0.1, 0, rear - 0.04], [half + 0.12, 0, nose + 0.12], [-half - 0.12, 0, nose + 0.12]], 0.03, true);
  const { tread = 0.09, rim } = body;
  const wheel = (right, forward, turn, tone) => {
    if (pose.fine) {
      fineWheel({ flat, seen, place, p, body }, right, forward, turn, tone);
      return;
    }
    const [ts, tc] = [Math.sin(turn), Math.cos(turn)];
    const round = (inset, size) => Array.from({ length: 10 }, (_, i) => {
      const angle = (i / 10) * Math.PI * 2;
      const along = Math.cos(angle) * size;
      return [right + inset * tc + along * ts, tyre + Math.sin(angle) * size, forward + along * tc - inset * ts];
    });
    for (const inset of [-1, -0.33, 0.33, 1]) flat(round(inset * tread, tyre), 0.03, true);
    if (!tone) return;
    const face = Math.sign(right) * (tread + 0.01);
    if (rim === "wire") {
      flat(round(face, tyre * 0.76), 0.08, true);
      const spokes = round(face, tyre * 0.74).map((point) => seen(place(point, true)));
      for (let i = 0; i < 5; i += 1) p.line(...spokes[i], ...spokes[i + 5], tone * 1.3);
    } else flat(round(face, tyre * (rim === "truck" || rim === "rally" ? 0.48 : 0.62)), tone * (rim === "wide" ? 1.5 : 1), true);
    // The wheels that push have a bright middle.
    if (rim === "chains") {
      // Links across the tyre, all the way round.
      const [outer, inner] = [round(face, tyre * 0.99), round(face, tyre * 0.74)].map((ring) => ring.map((point) => seen(place(point, true))));
      for (let i = 0; i < 10; i += 1) {
        p.line(...outer[i], ...inner[i], tone * 1.3);
        p.line(...inner[i], ...inner[(i + 1) % 10], tone * 0.8);
      }
    }
    if (body.driven && (body.driven === "all" || (forward > 0) === (body.driven === "front"))) flat(round(face * 1.05, tyre * 0.2), 0.95, true);
    else if (body.driven) flat(round(face * 1.05, tyre * 0.16), 0.03, true);
  };
  const wheels = body.axles.flatMap((forward, axle) => [-1, 1].map((side) => [side * (half - 0.1 + Math.max(0, tread - 0.1)), forward, axle ? pose.steer : 0]));
  for (const [right, forward, turn] of wheels) wheel(right, forward, turn);

  const paint = body.paint * (0.35 + light);
  const facing = sin * carZ - cos * carX;
  const near = Math.sign(facing);
  const seenSide = Math.abs(facing) > half;
  const beside = (points, value, out = half) => flat(points.map(([forward, up]) => [near * (out + 0.005), up, forward]), value);
  const fit = (when) => body.fitted && drawFittings(when, p, body, { flat, solid, extrude, beside, seen, place, pose, paint, half, belt, top, sill, rear, nose, near, seenSide, frontOn, metre: eye.reach / carZ });
  const frontOn = Math.cos(yaw) * carZ + Math.sin(yaw) * carX < 0;
  const tone = (base) => ([, up, back]) => 0.03 + base * (0.5 + Math.max(0, up) * 0.75 + Math.max(0, -back) * 0.3);
  if (pose.over === undefined) fit("behind");
  solid(extrude(body.lower, half, half - 0.02), [0, (sill + belt) / 2, pose.over === undefined ? 0 : (rear + nose) / 2], pose.over === undefined ? tone(paint) : (normal) => {
    // Whatever light there is lies along the far end of it.
    const shade = tone(paint)(normal);
    const [far, near] = [seen(place([0, belt, nose]))[1], p.height];
    return (_, y) => shade * (1.05 - 0.35 * Math.max(0, Math.min(1, (y - far) / (near - far || 1))));
  });
  if (pose.over !== undefined) {
    // The pressed lines along it, the light on its front edge, and whatever's painted or fitted there.
    const run = body.lower.slice(1, -2);
    const line = (from, to, value) => run.slice(1).forEach(([forward, up], i) => flat([[from, run[i][1] + 0.004, run[i][0]], [to, run[i][1] + 0.004, run[i][0]], [to, up + 0.004, forward], [from, up + 0.004, forward]], value));
    for (const side of [-1, 1]) {
      line(side * (half - 0.03), side * half, paint * 1.7 + 0.08);
      line(side * half * 0.62 - 0.012, side * half * 0.62 + 0.012, paint * 0.45);
      if (body.stripe || body.fitted?.stripe) line(side * 0.17 - 0.07, side * 0.17 + 0.07, paint > 0.4 * (0.35 + light) ? 0.03 : 0.85 * (0.35 + light));
    }
    const [edge, rise] = run.at(-1);
    flat([[-half, rise + 0.005, edge - 0.05], [half, rise + 0.005, edge - 0.05], [half, rise + 0.005, edge], [-half, rise + 0.005, edge]], paint * 1.7 + 0.08);
    if (body.fitted?.flames) for (const out of [-0.66, -0.33, 0, 0.33, 0.66]) {
      const tip = run[0][0] + (edge - run[0][0]) * (out ? 0.45 : 0.25);
      const [side, wide] = [out * half, 0.15 * half];
      flat([[side - wide, rise + 0.006, edge - 0.04], [side + wide, rise + 0.006, edge - 0.04], [side, upAt(body.lower, tip) + 0.006, tip]], paint > 0.4 * (0.35 + light) ? 0.03 : 0.9 * (0.35 + light));
    }
    fit("before the cabin");
    return;
  }
  // The side that's turned to you: its arches, its door, and the wheels standing in front of the paint.
  if (seenSide && pose.fine) fineSide({ beside, body, sill, rear, nose, paint });
  if (seenSide && body.panel && body.panel !== "same") {
    const [low, high, lit] = [sill + 0.06, sill + (belt - sill) * 0.56, 0.35 + light];
    const run = [[rear + 0.05, low], [nose - 0.08, low], [nose - 0.1, high], [rear + 0.05, high]];
    beside(run, body.panel === "wood" ? 0.46 * lit : (body.panel === "white" ? 0.8 : 0.07) * lit);
    if (body.panel === "wood") {
      // Planks, in a pale frame.
      for (let k = 1; k < 4; k += 1) beside([[rear + 0.05, low + ((high - low) * k) / 4 - 0.012], [nose - 0.09, low + ((high - low) * k) / 4 - 0.012], [nose - 0.09, low + ((high - low) * k) / 4 + 0.012], [rear + 0.05, low + ((high - low) * k) / 4 + 0.012]], 0.24 * lit);
      for (const up of [low, high - 0.04]) beside([[rear + 0.05, up], [nose - 0.09, up], [nose - 0.09, up + 0.04], [rear + 0.05, up + 0.04]], 0.72 * lit);
    }
  }
  if (seenSide) {
    for (const forward of body.axles) beside(Array.from({ length: 9 }, (_, i) => [forward + Math.cos((i / 8) * Math.PI) * (tyre + 0.1), tyre + Math.sin((i / 8) * Math.PI) * (tyre + 0.1)]), 0.02);
    if (pose.fine) fineArches({ beside, body, paint });
    beside([[rear + 0.12, sill], [nose - 0.1, sill], [nose - 0.1, sill + 0.07], [rear + 0.12, sill + 0.07]], 0.03);
    for (const at of body.doors) beside([[at - 0.02, sill + 0.08], [at + 0.02, sill + 0.08], [at + 0.02, belt - 0.02], [at - 0.02, belt - 0.02]], paint * 0.35);
    const handle = body.doors[1];
    beside([[handle + 0.06, belt - 0.14], [handle + 0.24, belt - 0.14], [handle + 0.24, belt - 0.1], [handle + 0.06, belt - 0.1]], paint * 1.8 + 0.1);
    beside([[rear + 0.12, belt - 0.06], [body.cabin.at(-1)[0] + 0.4, belt - 0.06], [body.cabin.at(-1)[0] + 0.4, belt - 0.03], [rear + 0.12, belt - 0.03]], body.chrome ? body.chrome * (0.4 + light) : paint * 1.5 + 0.05);
    if (body.stripe) beside([[rear + 0.1, 0.42], [nose - 0.25, 0.36], [nose - 0.25, 0.44], [rear + 0.1, 0.54]], 0.03);
    fit("on the side");
    if (body.number) beside(Array.from({ length: 10 }, (_, i) => [0.1 + Math.cos(i * 0.628) * disc, badge + Math.sin(i * 0.628) * disc]), 0.5 + light * 0.5);
  }
  if (seenSide) for (const [right, forward, turn] of wheels) if (Math.sign(right) === near) wheel(right, forward, turn, 0.28 + light * 0.4);
  fit("before the cabin");
  const cabin = extrude(body.cabin, foot, roof);
  const inside = body.cabin.reduce((sum, [forward]) => sum + forward, 0) / body.cabin.length;
  solid(cabin, [0, (belt + top) / 2, inside], tone(body.roofPaint === undefined ? paint * 0.95 : body.roofPaint * (0.35 + light)));
  // Glass: the front and the back drawn in from their edges, and the windows down the side.
  const pane = (x, y) => 0.045 + light * 0.1 + ((x + y) % 9 < 2 ? 0.05 : 0);
  const drawnIn = (face, share = 0.84) => {
    const middle = [0, 1, 2].map((axis) => face.reduce((sum, point) => sum + point[axis], 0) / face.length);
    return face.map((point) => point.map((part, axis) => middle[axis] + (part - middle[axis]) * share));
  };
  const rising = cabin.slice(2).filter((face) => Math.min(...face.map(([, up]) => up)) < belt + 0.1 && Math.max(...face.map(([, up]) => up)) > top - 0.1);
  const drawn = rising.filter((face) => !body.blank || face[0][2] > 0 || face[2][2] > 0);
  solid(drawn.map((face) => drawnIn(face, 0.91)), [0, (belt + top) / 2, inside], () => paint * 0.4); // its frame
  solid(drawn.map((face) => drawnIn(face)), [0, (belt + top) / 2, inside], () => pane);
  const wall = (up) => foot + ((roof - foot) * (up - belt)) / (top - belt);
  const onCabin = (points, value) => flat(points.map(([forward, up]) => [near * (wall(up) + 0.01), up, forward]), value);
  if (seenSide) for (const window of body.glass) {
    if (pose.fine) fineGlass({ onCabin, light, paint, body }, window);
    else onCabin(window, pane);
  }
  if (seenSide && pose.fine) fineRoof({ onCabin, body, top, light, paint });
  if (seenSide && body.sign) {
    onCabin([[-1.72, 1.24], [-0.3, 1.24], [-0.3, 1.78], [-1.72, 1.78]], 0.04 + paint * 0.2);
    const [from, to] = [-1.72, -0.3].map((forward) => seen(place([near * (wall(1.5) + 0.01), 1.5, forward])));
    if (Math.abs(to[0] - from[0]) > 30) p.text((from[0] + to[0]) / 2 - 8, (from[1] + to[1]) / 2 - 2, body.sign, 0.5 + light * 0.5);
  }
  if (seenSide && body.number) {
    const [x, y] = seen(place([near * half, badge, 0.1]));
    const wide = Math.abs(seen(place([near * half, badge, 0.1 + disc]))[0] - seen(place([near * half, badge, 0.1 - disc]))[0]);
    const size = wide >= 18 ? 2 : 1;
    if (eye.reach / carZ > 22) p.text(Math.round(x + (0.5 - body.number.length * 2) * size), Math.round(y - 2.5 * size), body.number, 0.03, size);
  }
  if (body.hire) {
    flat([[-0.24, top + 0.01, -0.5], [0.24, top + 0.01, -0.5], [0.24, top + 0.17, -0.5], [-0.24, top + 0.17, -0.5]], 0.95);
    if (seenSide) flat([[near * 0.24, top + 0.01, -0.62], [near * 0.24, top + 0.01, -0.4], [near * 0.24, top + 0.17, -0.4], [near * 0.24, top + 0.17, -0.62]], 0.8);
    const [x, y] = seen(place([0, top + 0.1, -0.5]));
    p.glow(x, y, (eye.reach / carZ) * 0.6, 0.3);
    if (eye.reach / carZ > 40) p.text(x - 7, y - 2, "TAXI", 0.04);
  }
  // Mirrors, and an aerial that leans back.
  const [mirror, hang] = [body.cabin.at(-1)[0] - 0.24, belt + 0.03];
  for (const side of [-1, 1]) flat([[side * half, hang, mirror], [side * (half + 0.17), hang, mirror - 0.02], [side * (half + 0.17), hang + 0.12, mirror - 0.02], [side * half, hang + 0.12, mirror]], paint * 0.9 + 0.05);
  const aerial = body.aerial ?? (body.hire ? "none" : "usual");
  const [wireFoot, wireTop] = [seen(place([0.4, top - 0.01, -0.1])), seen(place([0.42, top + 0.5, -0.5]))];
  if (aerial === "usual") p.line(...wireFoot, ...wireTop, 0.16 + light * 0.2);
  const metre = eye.reach / carZ;
  if (aerial === "flag") {
    // A long one on the back corner, with a flag that streams behind.
    const [side, at, up] = [half - 0.1, rear + 0.22, top + 0.72];
    p.line(...seen(place([side, belt, at])), ...seen(place([side, up, at])), 0.3 + light * 0.3);
    const wave = pose.tick === undefined || pose.tick === null ? 0 : Math.sin(pose.tick * 0.16) * 0.07;
    flat([[side, up, at], [side + wave * 1.4 - 0.12, up - 0.12 + wave, at - 0.42], [side, up - 0.26, at]], 0.75 * (0.35 + light));
  }
  fit("on the roof");
  drawEnds();
  fit("in front");

  function drawEnds() {
    // The front, when it's the front you see: grille, plate and lamps.
    if (Math.cos(yaw) * carZ + Math.sin(yaw) * carX < -0.6) {
      const front = (left, right, low, high, value) => flat([[left, low, nose], [right, low, nose], [right, high, nose], [left, high, nose]], value);
      const { up, out, size, square, twin } = body.lamp;
      const reach = half - out - size - 0.07;
      front(-half + 0.02, half - 0.02, sill, sill + 0.12, body.chrome ? body.chrome * (0.4 + light) : 0.06);
      if (body.fitted?.engine === "electric") front(-reach, reach, up - 0.015, up + 0.015, pose.dark ? 0.4 : 1.1);
    else front(-reach, reach, up - size * 0.8, up + size * 0.8, 0.02);
      if (body.fitted?.engine !== "electric") for (let bar = 0; bar < 3; bar += 1) front(-reach, reach, up - size * 0.5 + bar * size * 0.45, up - size * 0.36 + bar * size * 0.45, body.chrome ? 0.4 : 0.14);
      front(-0.25, 0.25, sill + 0.02, sill + 0.13, 0.5 + light * 0.4);
      const lens = (right, high, round, on) => {
        const [x, y] = seen(place([right, high, nose + 0.01]));
        if (pose.fine && square) fineLens({ front, light }, right, high, round);
        if (square) front(right - round * 1.3, right + round * 1.3, high - round * 0.8, high + round * 0.8, on ? 1.4 : 0.35);
        else if (pose.fine) fineRound({ flat, nose, light }, right, high, round, on);
        else p.disc(x, y, round * metre, on ? 1.4 : 0.35);
        if (on) p.glow(x, y, metre * 0.7, 0.38);
      };
      for (const side of [-1, 1]) {
        const on = !pose.dark && (pose.lamps?.[side > 0 ? 1 : 0] ?? true);
        if (!body.lamp.popup) lens(side * (half - out), up, size, on);
        if (twin) lens(side * (half - out - twin), up, size * 0.8, on);
        if (body.fitted?.fogs) lens(side * (half - 0.3), sill + 0.17, 0.075, on);
        if (body.spots) lens(side * 0.24, up + 0.25, 0.1, false);
      }
      return;
    }
    if (Math.cos(yaw) * carZ + Math.sin(yaw) * carX < 0.6) return;
    const panel = (left, right, low, high, value) => flat([[left, low, rear], [right, low, rear], [right, high, rear], [left, high, rear]], value);
    // Whoever's driving, against the light of the dials, and the wiper on the back window.
    const glassAt = body.cabin[0][0];
    if (body.blank) {
      // Two doors, each with a small window.
      const door = (left, right, low, high, value) => flat([[left, low, glassAt - 0.03], [right, low, glassAt - 0.03], [right, high, glassAt + 0.02], [left, high, glassAt + 0.02]], value);
      door(-0.01, 0.01, belt, top - 0.08, 0.03);
      for (const side of [-1, 1]) door(side > 0 ? 0.12 : -0.58, side > 0 ? 0.58 : -0.12, belt + 0.42, top - 0.2, pane);
      panel(-0.01, 0.01, sill, belt, 0.03);
    } else {
      // Two seats, and somebody in one of them. From the side, the car's own sides hide them.
      if (Math.abs(yaw - Math.atan2(carX, carZ)) < 0.45) for (const seat of [-0.27, 0.27]) {
        const [seatX, seatY] = seen(place([seat, belt + 0.17, glassAt + 0.5]));
        if (pose.words) {
          // A headrest on its two posts, and the shoulders of the seat.
          const put = (points, value) => p.shape(points.map(([right, down]) => [seatX + right * metre, seatY + down * metre]), value);
          put([[-0.08, -0.12], [0.08, -0.12], [0.1, -0.09], [0.1, 0.01], [0.08, 0.03], [-0.08, 0.03], [-0.1, 0.01], [-0.1, -0.09]], 0.05);
          put([[-0.08, -0.12], [0.08, -0.12], [0.1, -0.09], [-0.1, -0.09]], 0.13);
          for (const post of [-0.05, 0.035]) put([[post, 0.03], [post + 0.015, 0.03], [post + 0.015, 0.07], [post, 0.07]], 0.16);
          put([[-0.13, 0.07], [0.13, 0.07], [0.17, 0.12], [0.18, 0.22], [-0.18, 0.22], [-0.17, 0.12]], 0.04);
          put([[-0.13, 0.07], [0.13, 0.07], [0.15, 0.09], [-0.15, 0.09]], 0.1);
        } else p.rect(seatX - 0.12 * metre, seatY - 0.1 * metre, 0.24 * metre, 0.27 * metre, 0.035);
      }
      if (!pose.empty) {
        const [headX, headY] = seen(place([-0.27, belt + 0.22, glassAt + 0.32]));
        p.glow(headX, headY + 0.06 * metre, 0.36 * metre, 0.16);
        p.disc(headX, headY, 0.115 * metre, 0.012);
        p.shape([[-0.13, 0.2], [0.13, 0.2], [0.1, 0.1], [-0.1, 0.1]].map(([dx, dy]) => [headX + dx * metre, headY + dy * metre]), 0.012);
      }
      p.line(...seen(place([0.02, belt + 0.05, glassAt + 0.02])), ...seen(place([0.3, belt + 0.26, glassAt + 0.16])), 0.02);
    }
    const { low, high, out, wide } = body.back;
    const end = lower[2][1]; // the top edge of the boot
    const shine = body.chrome ? body.chrome * (0.4 + light) : 0.14 + light * 0.12;
    // The boot: a lit top edge, a pressed panel between the lamps, and dark underneath it all.
    panel(-half + 0.05, half - 0.05, sill - 0.1, sill + 0.03, 0.02);
    panel(-half + 0.03, half - 0.03, end - 0.035, end, paint * 1.35 + 0.05);
    panel(-half + 0.03, half - 0.03, end - 0.075, end - 0.06, paint * 0.45);
    panel(-half + 0.08, half - 0.08, low - 0.03, high + 0.02, paint * 0.5);
    panel(-half + 0.02, half - 0.02, sill + 0.14, sill + 0.17, paint * 0.3);
    if (pose.words) fineBack({ panel, half, sill, end, low, high, paint });
    // A bumper in two halves of light, with an upright at each end of the plate.
    panel(-half - 0.03, half + 0.03, sill + 0.0, sill + 0.13, shine * 0.55);
    panel(-half - 0.03, half + 0.03, sill + 0.07, sill + 0.13, shine * 1.35);
    for (const side of [-1, 1]) panel(side * 0.4 - 0.035, side * 0.4 + 0.035, sill - 0.03, sill + 0.17, shine * 1.1);
    if (body.fitted?.engine !== "electric" && !body.fitted?.pipes) for (const at of [-0.48]) {
      panel(at - 0.05, at + 0.05, sill - 0.09, sill - 0.01, shine);
      panel(at - 0.025, at + 0.025, sill - 0.07, sill - 0.03, 0.01);
    }
    panel(-0.1, 0.1, end - 0.16, end - 0.11, 0.04);
    if (pose.reversing) panel(0.28, 0.36, low + 0.03, high - 0.04, 1.2);
    const words = body.plate || (metre > 40 ? pose.words : "") || "";
    const [plateX, plateY] = seen(place([0, sill + 0.27, rear]));
    // Your own words, once it's near enough to read them.
    if (words && metre > 26) {
      const size = Math.max(1, Math.round(metre / 62));
      const long = (words.length * 4 - 1) * size;
      const [left, high] = [Math.round(plateX - long / 2), Math.round(plateY - 2.5 * size)];
      const wide = Math.max(long + 4 * size, pose.words ? 0.5 * metre : 0);
      if (pose.words) p.rect(plateX - wide / 2 - size, high - 3 * size, wide + 2 * size, 11 * size, 0.04);
      p.rect(plateX - wide / 2, high - 2 * size, wide, 9 * size, 0.62 + light * 0.4);
      p.text(left, high, words, 0.02, size);
    } else {
      panel(-0.25, 0.25, sill + 0.2, sill + 0.34, 0.5 + light * 0.4);
      panel(-0.19, 0.19, sill + 0.25, sill + 0.29, 0.05);
    }
    if (body.wing) flat([[-half + 0.04, end + 0.2, rear + 0.02], [half - 0.04, end + 0.2, rear + 0.02], [half - 0.04, end + 0.26, rear + 0.06], [-half + 0.04, end + 0.26, rear + 0.06]], paint * 0.9 + 0.1);
    if (body.wing) for (const side of [-1, 1]) panel(side * 0.5 - 0.03, side * 0.5 + 0.03, end, end + 0.2, paint * 0.5);
    for (const side of [-1, 1]) {
      const middle = side * (half - out);
      if (body.flaps) panel(side * (half - 0.14) - 0.12, side * (half - 0.14) + 0.12, 0.08, sill, 0.45 * (0.4 + light));
      const glows = pose.dark ? 0.2 : pose.braking ? 1.3 : 0.62;
      if (body.tails === "round") {
        const [roundX, roundY] = seen(place([middle, (low + high) / 2, rear]));
        p.disc(roundX, roundY, 0.13 * metre, 0.02);
        p.disc(roundX, roundY, 0.1 * metre, glows);
        p.disc(roundX, roundY, 0.035 * metre, glows * 0.45);
      } else if (body.tails === "bar") {
        if (side < 0) {
          panel(-half + 0.05, half - 0.05, high - 0.13, high, 0.02);
          panel(-half + 0.08, half - 0.08, high - 0.1, high - 0.03, glows);
        }
      } else {
        panel(middle - wide, middle + wide, low, high, 0.02);
        panel(middle - wide + 0.025, middle + wide - 0.025, low + 0.03, high - 0.03, glows);
        // Ribbed glass, and a paler piece for the reversing lamp.
        const [rib, inner] = [(high - low - 0.06) / 3, middle - side * wide * 0.72];
        for (const k of [1, 2]) panel(middle - wide + 0.025, middle + wide - 0.025, low + 0.03 + rib * k - 0.008, low + 0.03 + rib * k + 0.008, glows * 0.6);
        panel(inner - 0.03, inner + 0.03, low + 0.03, high - 0.03, 0.8);
      }
      if (pose.dark) continue;
      const [x, y] = seen(place([middle, (low + high) / 2, rear]));
      p.glow(x, y, metre * (pose.braking ? 0.95 : 0.55), pose.braking ? 0.75 : 0.2);
    }
  }
}
