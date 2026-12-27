// The cars themselves, as solid shapes that can be turned any way and seen from anywhere.
// Points are [right, up, forward] in metres from the middle of the car, on the ground. No React.

// Seen from the side, back to front: [forward, up]. The cabin leans in as it rises.
const BODIES = {
  wren: {
    lower: [[-1.66, 0.3], [-1.72, 0.52], [-1.68, 0.9], [0.78, 0.92], [1.5, 0.78], [1.68, 0.6], [1.68, 0.3]],
    cabin: [[-1.62, 0.9], [-1.26, 1.4], [0.02, 1.42], [0.76, 0.92]],
    half: 0.78, foot: 0.71, roof: 0.57, axles: [-1.1, 1.06], tyre: 0.31, paint: 0.36,
  },
};
const REAR = -1.73;

/** Draws a car. `eye`: { middle, horizon, reach, up }. `pose`: { x, z, ground, yaw, roll, pitch, steer, light, braking, lamps }. */
export function drawBody(p, id, eye, pose) {
  const body = BODIES[id];
  const { x: carX, z: carZ, ground, yaw, roll, pitch, light } = pose;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const place = ([right, up, forward], still = false) => {
    const leant = still ? up : up + right * roll * 0.5 + forward * pitch;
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

  const { half, foot, roof, tyre } = body;
  flat([[-half - 0.25, 0, -1.9], [half + 0.25, 0, -1.9], [half + 0.2, 0, 1.8], [-half - 0.2, 0, 1.8]], 0.012, true);
  const wheel = (right, forward, turn, tone) => {
    const [ts, tc] = [Math.sin(turn), Math.cos(turn)];
    const round = (inset, size) => Array.from({ length: 10 }, (_, i) => {
      const angle = (i / 10) * Math.PI * 2;
      const along = Math.cos(angle) * size;
      return [right + inset * tc + along * ts, tyre + Math.sin(angle) * size, forward + along * tc - inset * ts];
    });
    for (const inset of [-0.09, -0.03, 0.03, 0.09]) flat(round(inset, tyre), 0.03, true);
    if (tone) flat(round(Math.sign(right) * 0.1, tyre * 0.62), tone, true);
  };
  const wheels = body.axles.flatMap((forward, axle) => [-1, 1].map((side) => [side * (half - 0.1), forward, axle ? pose.steer : 0]));
  for (const [right, forward, turn] of wheels) wheel(right, forward, turn);

  const paint = body.paint * (0.35 + light);
  const tone = (base) => ([, up, back]) => 0.03 + base * (0.5 + Math.max(0, up) * 0.75 + Math.max(0, -back) * 0.3);
  solid(extrude(body.lower, half, half - 0.02), [0, 0.6, 0], tone(paint));
  // The wheels nearest this side stand in front of the paint.
  const facing = sin * carZ - cos * carX;
  const near = Math.sign(facing);
  if (Math.abs(facing) > half) for (const [right, forward, turn] of wheels) if (Math.sign(right) === near) wheel(right, forward, turn, 0.28 + light * 0.4);
  const cabin = extrude(body.cabin, foot, roof);
  solid(cabin, [0, 1.1, -0.4], tone(paint * 0.95));
  // Glass: each side of the cabin again, drawn in from its edges.
  const inside = (face) => {
    const middle = [0, 1, 2].map((axis) => face.reduce((sum, point) => sum + point[axis], 0) / face.length);
    return face.map((point) => point.map((part, axis) => middle[axis] + (part - middle[axis]) * 0.84));
  };
  const glass = cabin.filter((face, i) => i < 2 || Math.min(...face.map(([, up]) => up)) < 1 && Math.max(...face.map(([, up]) => up)) > 1.3);
  solid(glass.map(inside), [0, 1.1, -0.4], () => (x, y) => 0.045 + light * 0.1 + ((x + y) % 9 < 2 ? 0.05 : 0));

  if (Math.cos(yaw) * carZ + Math.sin(yaw) * carX < 0.6) return;
  const panel = (left, right, low, high, value) => flat([[left, low, REAR], [right, low, REAR], [right, high, REAR], [left, high, REAR]], value);
  panel(-half + 0.02, half - 0.02, 0.32, 0.44, 0.06);
  panel(-half + 0.06, half - 0.06, 0.85, 0.9, paint * 1.5 + 0.06);
  panel(-0.25, 0.25, 0.5, 0.64, 0.5 + light * 0.4);
  panel(-0.19, 0.19, 0.55, 0.59, 0.05);
  for (const side of [-1, 1]) {
    const middle = side * (half - 0.22);
    panel(middle - 0.19, middle + 0.19, 0.57, 0.82, 0.02);
    panel(middle - 0.15, middle + 0.15, 0.61, 0.78, pose.braking ? 1.3 : 0.88);
    const [x, y] = seen(place([middle, 0.7, REAR]));
    const reach = eye.reach / carZ;
    p.glow(x, y, reach * (pose.braking ? 0.95 : 0.55), pose.braking ? 0.75 : 0.35);
  }
}
