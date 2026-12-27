// What's been fitted to a car in the Garage: engines that don't fit, pipes, bars, lamps and luggage.
// Drawn in four goes, so the car hides what it should. No React.

/** How high the body is at a place along it. */
export function upAt(lower, forward) {
  let up = 0;
  lower.forEach(([from, a], i) => {
    const [to, b] = lower[(i + 1) % lower.length];
    if (from !== to && Math.min(from, to) <= forward && forward <= Math.max(from, to)) up = Math.max(up, a + ((b - a) * (forward - from)) / (to - from));
  });
  return up;
}
/** Where the engine is, for drawing it and for pressing on it: [forward, up]. */
export function bonnetOf({ cabin, lower }) {
  const forward = (Math.max(...cabin.map(([at]) => at)) + Math.max(...lower.map(([at]) => at))) / 2 - 0.05;
  return [forward, upAt(lower, forward)];
}

/** `when` is "behind", "on the side", "before the cabin", "on the roof" or "in front". The rest is drawBody's own tools. */
export function drawFittings(when, p, body, { flat, solid, extrude, beside, seen, place, pose, paint, half, belt, top, sill, rear, nose, seenSide, frontOn, metre }) {
  const { engine, pipes, top: carried, bars, row, stripe, checks, moon, flames, behind, lift } = body.fitted;
  const lit = 0.35 + pose.light;
  const shade = (tone) => ([, up, back]) => 0.02 + tone * lit * (0.6 + Math.max(0, up) * 0.6 + Math.max(0, -back) * 0.2);
  const box = (left, right, low, high, from, to, tone) => {
    const faces = extrude([[from, low], [from, high], [to, high], [to, low]], 1, 1).map((face) => face.map(([side, up, forward]) => [side < 0 ? left : right, up, forward]));
    solid(faces, [(left + right) / 2, (low + high) / 2, (from + to) / 2], shade(tone));
  };
  const tick = pose.tick ?? null;
  const roofLine = body.cabin.filter(([, up]) => up > top - 0.12).map(([forward]) => forward);
  const [roofFrom, roofTo] = [Math.min(...roofLine), Math.max(...roofLine)];
  // The end you can't see is drawn first.
  const [far, near] = [when === "behind", when === "in front"];
  const atNose = frontOn ? near : far;
  const atTail = frontOn ? far : near;

  if (far && lift > 0.12) {
    // Up on its springs.
    for (const axle of body.axles) for (const side of [-1, 1]) {
      box(side * (half - 0.32) - 0.05, side * (half - 0.32) + 0.05, body.tyre, sill + 0.1, axle - 0.05, axle + 0.05, 0.75);
      box(-half + 0.2, half - 0.2, body.tyre - 0.05, body.tyre + 0.05, axle - 0.05, axle + 0.05, 0.3);
    }
  }
  if (atNose && bars) {
    for (const side of [-0.62, -0.2, 0.2, 0.62]) box(side * half - 0.03, side * half + 0.03, sill - 0.04, sill + 0.5, nose + 0.06, nose + 0.12, 0.85);
    for (const up of [sill + 0.02, sill + 0.24, sill + 0.48]) box(-half * 0.8, half * 0.8, up - 0.03, up + 0.03, nose + 0.07, nose + 0.13, 0.95);
  }
  if (atTail && (pipes === "quiet" || pipes === "twin")) {
    for (const side of pipes === "twin" ? [-0.5, -0.34, 0.34, 0.5] : [0.44]) {
      const size = pipes === "twin" ? 0.055 : 0.035;
      box(side - size, side + size, sill - 0.09, sill - 0.09 + size * 2, rear - 0.07, rear + 0.2, 0.55);
      if (!frontOn) flat([[side - size * 0.6, sill - 0.09 + size * 0.4, rear - 0.08], [side + size * 0.6, sill - 0.09 + size * 0.4, rear - 0.08], [side + size * 0.6, sill - 0.09 + size * 1.6, rear - 0.08], [side - size * 0.6, sill - 0.09 + size * 1.6, rear - 0.08]], 0.02);
    }
  }
  if (atTail && behind === "spare") {
    const [up, size] = [Math.max(sill + 0.62, belt + 0.02), 0.31];
    const round = (radius, at) => Array.from({ length: 12 }, (_, i) => [Math.cos(i * 0.5236) * radius, up + Math.sin(i * 0.5236) * radius, at]);
    for (const at of frontOn ? [rear - 0.2, rear - 0.11, rear - 0.02] : [rear - 0.02, rear - 0.11, rear - 0.2]) flat(round(size, at), 0.04);
    const face = frontOn ? rear - 0.01 : rear - 0.21;
    flat(round(size * 0.94, face), 0.09);
    flat(round(size * 0.6, face), 0.5 * lit);
    flat(round(size * 0.18, face), 0.04);
  }
  if (atTail && behind === "bicycle") {
    // Strapped across the back, a wheel either side.
    const [at, up] = [rear - 0.14, belt + 0.02];
    const to = (side, high) => seen(place([side, up + high, at]));
    const bar = (from, end, value) => { for (const thick of [0, 0.02]) p.line(...to(from[0], from[1] + thick), ...to(end[0], end[1] + thick), value); };
    for (const side of [-0.44, 0.44]) for (let i = 0; i < 14; i += 1) bar([side + Math.cos(i * 0.4488) * 0.29, Math.sin(i * 0.4488) * 0.29], [side + Math.cos((i + 1) * 0.4488) * 0.29, Math.sin((i + 1) * 0.4488) * 0.29], 0.62 * lit);
    const [back, front, crank, seat, head] = [[-0.44, 0], [0.44, 0], [-0.06, -0.04], [-0.16, 0.34], [0.3, 0.36]];
    for (const [from, end] of [[back, crank], [back, seat], [seat, crank], [seat, head], [crank, head], [head, front]]) bar(from, end, 0.95 * lit);
    bar([-0.24, 0.4], [-0.08, 0.4], 0.95 * lit);
    bar([0.22, 0.44], [0.38, 0.44], 0.95 * lit);
  }
  if (when === "on the side") {
    if (moon) {
      // A thin moon on the door, and two stars.
      const [at, up, size] = [(body.doors[0] + body.doors[1]) / 2, (sill + belt) / 2 + 0.04, 0.24];
      const round = (forward, high, radius) => Array.from({ length: 12 }, (_, i) => [forward + Math.cos(i * 0.5236) * radius, high + Math.sin(i * 0.5236) * radius]);
      const pale = body.paint > 0.45 ? 0.03 : 0.95 * lit;
      beside(round(at, up, size), pale);
      beside(round(at + 0.12, up + 0.04, size * 0.84), paint + 0.02);
      for (const [on, over] of [[0.24, 0.12], [0.36, -0.06]]) beside([[at + on - 0.03, up + over - 0.03], [at + on + 0.03, up + over - 0.03], [at + on + 0.03, up + over + 0.03], [at + on - 0.03, up + over + 0.03]], pale);
    }
    if (flames) {
      const hot = body.paint > 0.45 ? 0.03 : 0.92 * lit;
      // From behind the front wheel, back along the doors.
      const [root, low, high] = [body.axles[1] - body.tyre - 0.14, sill + 0.09, belt - 0.12];
      const long = root - rear;
      for (const [from, to, tip, share] of [[0, 0.44, 0.24, 0.42], [0.26, 0.76, 0.56, 0.62], [0.6, 1, 0.94, 0.46]]) {
        beside([[root, low + (high - low) * from], [root, low + (high - low) * to], [root - long * share, low + (high - low) * tip]], hot);
      }
    }
    if (stripe) for (const [low, high] of [[0.13, 0.22], [0.26, 0.29]]) beside([[rear + 0.08, belt - high], [nose - 0.2, belt - high - 0.02], [nose - 0.2, belt - low - 0.02], [rear + 0.08, belt - low]], paint > 0.4 * lit ? 0.03 : 0.9 * lit);
    if (checks) for (let i = 0; i * 0.15 < nose - rear - 0.5; i += 1) for (const line of [0, 1]) {
      const from = rear + 0.15 + i * 0.15;
      beside([[from, belt - 0.2 - line * 0.1], [from + 0.15, belt - 0.2 - line * 0.1], [from + 0.15, belt - 0.1 - line * 0.1], [from, belt - 0.1 - line * 0.1]], (i + line) % 2 ? 0.03 : 0.85 * lit);
    }
  }
  if (when === "before the cabin" && body.bed) {
    // Open at the back, with its sides standing up round it.
    const [from, to] = body.bed;
    const rim = belt + 0.02;
    flat([[-half + 0.1, rim, from], [half - 0.1, rim, from], [half - 0.1, rim, to], [-half + 0.1, rim, to]], 0.02);
    flat([[-half + 0.1, rim, to - 0.35], [half - 0.1, rim, to - 0.35], [half - 0.1, rim, to], [-half + 0.1, rim, to]], 0.05 + paint * 0.2);
  }
  if (when === (frontOn ? "in front" : "before the cabin")) {
    const [at, up] = bonnetOf(body);
    if (engine === "middling") {
      // Vents, to let it breathe.
      for (const side of [-0.34, 0.34]) for (const forward of [-0.2, 0, 0.2]) {
        const [from, to] = [at + forward - 0.05, at + forward + 0.05];
        flat([[side - 0.15, upAt(body.lower, from) + 0.015, from], [side + 0.15, upAt(body.lower, from) + 0.015, from], [side + 0.15, upAt(body.lower, to) + 0.015, to], [side - 0.15, upAt(body.lower, to) + 0.015, to]], 0.02);
      }
    }
    if (engine === "diesel") {
      // A long hump down the middle, for something tall.
      const [from, to] = [at - 0.4, at + 0.4];
      box(-0.2, 0.2, up - 0.1, up + 0.07, from, to, body.paint * 1.35);
      box(-0.15, 0.15, up + 0.06, up + 0.075, from + 0.1, from + 0.22, 0.02);
    }
    if (engine === "big") {
      box(-0.24, 0.24, up - 0.08, up + 0.13, at - 0.3, at + 0.22, body.paint * 1.1);
      if (frontOn) flat([[-0.19, up, at + 0.23], [0.19, up, at + 0.23], [0.19, up + 0.09, at + 0.23], [-0.19, up + 0.09, at + 0.23]], 0.02);
    }
    if (engine === "enormous") {
      const shake = tick === null ? 0 : (tick % 4 < 2 ? 0.008 : -0.008);
      box(-0.3, 0.3, up - 0.1, up + 0.2 + shake, at - 0.34, at + 0.34, 0.42);
      box(-0.34, 0.34, up + 0.2 + shake, up + 0.26 + shake, at - 0.37, at + 0.37, 1);
      for (const forward of frontOn ? [-0.24, -0.08, 0.08, 0.24] : [0.24, 0.08, -0.08, -0.24]) for (const side of [-0.16, 0.16]) box(side - 0.06, side + 0.06, up + 0.26 + shake, up + 0.42 + shake, at + forward - 0.055, at + forward + 0.055, 0.8);
    }
  }
  if (when === "on the roof") {
    // The lamp catches the edges of the roof, so a black car can still be seen.
    const rails = [[-body.roof, roofFrom], [body.roof, roofFrom], [body.roof, roofTo], [-body.roof, roofTo]].map(([side, forward]) => seen(place([side, top, forward])));
    rails.forEach((from, i) => p.line(...from, ...rails[(i + 1) % 4], (0.12 + (body.roofPaint ?? body.paint)) * lit));
    if (pipes === "stacks") for (const side of [-1, 1]) {
      const at = body.cabin[0][0] + (body.hatch ? 0.5 : 0.08);
      box(side * (half + 0.02) - 0.05, side * (half + 0.02) + 0.05, sill + 0.1, top + 0.22, at - 0.05, at + 0.05, 1);
      const [x, y] = seen(place([side * (half + 0.02), top + 0.28, at]));
      if (tick !== null) for (let k = 0; k < 4; k += 1) {
        const age = (tick * 0.03 + k * 0.25 + (side > 0 ? 0.12 : 0)) % 1;
        p.glow(x + Math.sin(k * 2.1 + tick * 0.02) * 0.1 * metre, y - age * 0.55 * metre, (0.05 + age * 0.16) * metre, 0.22 * (1 - age) * lit);
      }
    }
    if (carried === "luggage") {
      for (const at of [roofFrom + 0.12, roofTo - 0.12]) box(-body.roof, body.roof, top + 0.04, top + 0.08, at - 0.03, at + 0.03, 0.8);
      const long = roofTo - roofFrom - 0.1;
      const cases = [[-0.5, 0.42, 0.34, 0.06, 0.52, 0.42], [-0.34, 0.5, 0.22, 0.56, 0.98, 0.62]];
      for (const [left, right, high, from, to, tone] of frontOn ? cases : cases.toReversed()) box(left, right, top + 0.08, top + 0.08 + high, roofFrom + 0.05 + long * from, roofFrom + 0.05 + long * to, tone);
    }
    if (carried === "ladder") {
      for (const at of [roofFrom + 0.12, roofTo - 0.12]) box(-body.roof, body.roof, top + 0.03, top + 0.07, at - 0.03, at + 0.03, 0.8);
      const [from, to] = [roofFrom - 0.55, roofTo + 0.45];
      for (let k = 0; k < 9; k += 1) box(0.02, 0.4, top + 0.08, top + 0.11, from + 0.1 + ((to - from - 0.2) * k) / 8, from + 0.14 + ((to - from - 0.2) * k) / 8, 0.75);
      for (const side of [0, 0.4]) box(side - 0.02, side + 0.03, top + 0.07, top + 0.14, from, to, 0.95);
    }
    if (carried === "tent") {
      // Up on the roof, with a lantern left on in it.
      const [from, to] = [roofFrom - 0.05, roofTo + 0.12];
      box(-body.roof - 0.06, body.roof + 0.06, top + 0.03, top + 0.09, from, to, 0.2);
      solid(extrude([[from + 0.02, top + 0.09], [from + 0.08, top + 0.62], [to - 0.08, top + 0.62], [to - 0.02, top + 0.09]], body.roof, 0.05), [0, top + 0.3, (from + to) / 2], (normal) => 0.3 + shade(0.42)(normal));
      const end = frontOn ? to - 0.03 : from + 0.03;
      flat([[-0.2, top + 0.1, end], [0.2, top + 0.1, end], [0, top + 0.5, end]], 0.95);
      const [x, y] = seen(place([0, top + 0.28, end]));
      p.glow(x, y, metre * 0.55, 0.16);
    }
    if (carried === "canoe") {
      const middle = (roofFrom + roofTo) / 2;
      for (const at of [roofFrom + 0.1, roofTo - 0.1]) box(-body.roof, body.roof, top + 0.03, top + 0.07, at - 0.03, at + 0.03, 0.8);
      solid(extrude([[middle - 1.5, top + 0.07], [middle - 1.05, top + 0.28], [middle + 1.05, top + 0.28], [middle + 1.5, top + 0.07]], 0.36, 0.14), [0, top + 0.16, middle], shade(0.5));
    }
    if (carried === "wing") {
      // On the boot, or on the roof of a car without one.
      const [at, up] = body.hatch ? [body.cabin[1][0] + 0.1, top] : [rear + 0.22, body.lower[2][1]];
      for (const side of [-0.45, 0.45]) box(side - 0.025, side + 0.025, up - 0.02, up + 0.24, at - 0.06, at + 0.08, 0.5);
      box(-half + 0.02, half - 0.02, up + 0.24, up + 0.29, at - 0.16, at + 0.16, Math.max(0.5, body.paint * 1.2));
      for (const side of [-1, 1]) box(side * half - 0.02, side * half + 0.02, up + 0.17, up + 0.34, at - 0.18, at + 0.18, 0.3);
    }
    if (row) for (const side of [-0.42, -0.14, 0.14, 0.42]) {
      const at = roofTo - 0.06;
      box(side - 0.09, side + 0.09, top + 0.01, top + 0.19, at - 0.09, at + 0.05, 0.12);
      const [x, y] = seen(place([side, top + 0.1, at + 0.06]));
      if (frontOn) {
        p.disc(x, y, 0.085 * metre, pose.dark ? 0.5 : 1.3);
        if (!pose.dark) p.glow(x, y, metre * 0.5, 0.3);
      } else if (!pose.dark) p.glow(x, y, metre * 0.22, 0.2);
    }
  }
  if (atNose && body.lamp.popup) {
    const at = nose - 0.26;
    const up = upAt(body.lower, at);
    for (const side of [-1, 1]) {
      const middle = side * (half - body.lamp.out);
      box(middle - 0.14, middle + 0.14, up - 0.04, up + 0.19, at - 0.16, at + 0.06, body.paint * 1.1);
      if (!frontOn) continue;
      const on = !pose.dark && (pose.lamps?.[side > 0 ? 1 : 0] ?? true);
      flat([[middle - 0.11, up + 0.02, at + 0.065], [middle + 0.11, up + 0.02, at + 0.065], [middle + 0.11, up + 0.16, at + 0.065], [middle - 0.11, up + 0.16, at + 0.065]], on ? 1.4 : 0.35);
      const [x, y] = seen(place([middle, up + 0.09, at + 0.07]));
      if (on) p.glow(x, y, metre * 0.7, 0.38);
    }
  }
  if (near && seenSide && stripe) {
    // And over the end you're looking at.
    const at = frontOn ? nose + 0.01 : rear - 0.01;
    for (const side of [-0.17, 0.17]) flat([[side - 0.07, belt - 0.2, at], [side + 0.07, belt - 0.2, at], [side + 0.07, belt - 0.06, at], [side - 0.07, belt - 0.06, at]], paint > 0.4 * lit ? 0.03 : 0.9 * lit);
  }
}
