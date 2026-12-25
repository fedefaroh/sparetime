// Drawing tools for Last Kick's pixel art. Everything lands on whole art pixels.
const R = Math.round;

/** Which pixels a shade covers: 1 all, 2 a checker, and from 3 up an even, ever sparser grain. */
function grain(x, y, gap) {
  if (gap === 1) return true;
  if (gap === 2) return (x + y) % 2 === 0;
  const rows = gap <= 4 ? 2 : 4;
  const across = [2, 4, 4, 8][Math.min(gap, 6) - 3];
  return y % rows === 0 && (x + ((y / rows) % 2) * (across / 2)) % across === 0;
}

export function makePen(ctx, c) {
  const rect = (x, y, w, h, color = c.fg) => {
    ctx.fillStyle = color;
    ctx.fillRect(R(x), R(y), R(w), R(h));
  };
  const line = (x1, y1, x2, y2, color = c.fg, size = 1) => {
    ctx.fillStyle = color;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
    for (let i = 0; i <= n; i++) ctx.fillRect(R(x1 + ((x2 - x1) * i) / n), R(y1 + ((y2 - y1) * i) / n), size, size);
  };
  /** Every pixel for which `inside` is true, in the shade `gap`. */
  const fill = (x, y, w, h, color, gap = 1, inside = null) => {
    ctx.fillStyle = color;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = R(x) + i;
      const py = R(y) + j;
      if (grain(px, py, gap) && (!inside || inside(i, j))) ctx.fillRect(px, py, 1, 1);
    }
  };
  const oval = (cx, cy, rx, ry, color, gap = 1) =>
    fill(cx - rx, cy - ry, rx * 2 + 1, ry * 2 + 1, color, gap, (i, j) => ((i - rx) / (rx + 0.3)) ** 2 + ((j - ry) / (ry + 0.3)) ** 2 <= 1);
  const sprite = (rows, x, y, color = c.fg) => {
    ctx.fillStyle = color;
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === "X") ctx.fillRect(R(x) + i, R(y) + j, 1, 1);
    });
  };

  /**
   * A person `h` pixels tall, standing with their feet at (x, y).
   * pose: stand, ready, run, kick, cheer, sad, sit, or dive (with `lean` -1 or 1).
   */
  const person = (x, y, h, { pose = "stand", shirt = "dark", lean = 0, stride = 0, back = false, scarf = false } = {}) => {
    const u = h / 26;
    const limb = Math.max(1, R(u * 1.9));
    const head = Math.max(1, R(u * 2.6));
    const wide = Math.max(3, R(u * 7));
    if (pose === "dive") {
      const bodyY = y;
      const from = x - lean * h * 0.42;
      line(from, bodyY + u * 3, x, bodyY, c.fg, limb); // legs
      line(from + lean * u * 2, bodyY + u * 6, x, bodyY + u, c.fg, limb);
      line(x, bodyY, x + lean * u * 9, bodyY - u * 2, c.fg, R(u * 5));
      oval(x + lean * u * 14, bodyY - u, head, head, c.fg);
      line(x + lean * u * 9, bodyY - u * 2, x + lean * u * 20, bodyY - u * 5, c.fg, limb); // arms
      rect(x + lean * u * 20 - 1, bodyY - u * 6, limb + 1, limb + 1, c.on);
      return;
    }
    const sit = pose === "sit" ? h * 0.24 : 0;
    const hip = y - h * 0.42 + sit;
    const shoulder = y - h * 0.8 + sit;
    const top = shoulder - head;
    const step = pose === "run" ? Math.sin(stride) * u * 5 : 0;
    const spread = pose === "ready" || pose === "cheer" ? u * 4 : u * 2.2;
    // Legs, then boots.
    if (pose === "sit") {
      line(x - u * 2, hip, x - u * 2, y, c.fg, limb);
      line(x + u * 2, hip, x + u * 2, y, c.fg, limb);
    } else if (pose === "kick") {
      line(x - u, hip, x - u * 3, y - limb, c.fg, limb);
      line(x + u, hip, x + u * 8, y - u * 7, c.fg, limb);
      rect(x + u * 8, y - u * 8, limb + 1, limb, c.fg);
    } else {
      line(x - u, hip, x - spread - step, y - limb, c.fg, limb);
      line(x + u, hip, x + spread + step, y - limb - Math.abs(step) * 0.3, c.fg, limb);
      rect(x - spread - step - 1, y - limb, limb + 1, limb, c.fg);
      rect(x + spread + step, y - limb - Math.abs(step) * 0.3, limb + 1, limb, c.fg);
    }
    // Shorts and shirt. A light shirt is outlined, so it reads on any ground.
    const bodyH = hip - shoulder;
    rect(x - wide / 2, hip - u * 2, wide, u * 5, c.fg);
    rect(x - wide / 2, shoulder, wide, bodyH, c.fg);
    if (shirt !== "dark" && wide > 3) {
      rect(x - wide / 2 + 1, shoulder + 1, wide - 2, bodyH - 2, c.on);
      if (shirt === "stripe") for (let i = 2; i < wide - 1; i += 2) rect(x - wide / 2 + i, shoulder + 1, 1, bodyH - 2, c.fg);
    }
    if (back && wide > 6) { // the number seven
      const ink = shirt === "dark" ? c.on : c.fg;
      rect(x - 1, shoulder + bodyH * 0.25, 3, 1, ink);
      line(x + 1, shoulder + bodyH * 0.25, x, shoulder + bodyH * 0.65, ink);
    }
    const ax = wide / 2 + (h > 30 ? 1 : 0); // a sliver of light between arm and body
    const arm = (side, dx, dy) => line(x + side * ax - (side > 0 ? 0 : limb - 1), shoulder, x + side * (ax + dx), shoulder + dy, c.fg, limb);
    if (pose === "cheer") [-1, 1].forEach((side) => arm(side, u * 4, -u * 8));
    else if (pose === "sad") [-1, 1].forEach((side) => { arm(side, u * 3, -u * 2); line(x + side * (ax + u * 3), shoulder - u * 2, x + side * head, top + head, c.fg, limb); });
    else if (pose === "ready") [-1, 1].forEach((side) => { arm(side, u * 5, u * 4); rect(x + side * (ax + u * 5), shoulder + u * 4, limb + 1, limb + 1, c.on); });
    else if (pose === "kick" || pose === "run") { arm(-1, u * 5, u * 4); arm(1, u * 4, -u + step * 0.4); }
    else [-1, 1].forEach((side) => arm(side, u, bodyH * 0.9));
    oval(x, top + (pose === "sad" ? 1 : 0), head, head, c.fg);
    if (!back && head > 1) rect(x - head + 1, top, head * 2 - 1, Math.max(1, head - 1), c.on);
    if (scarf) { rect(x - head - 1, shoulder - 1, head * 2 + 3, limb, c.mid); rect(x + head - 1, shoulder, limb, u * 6, c.mid); }
  };

  return { ctx, c, rect, line, fill, oval, sprite, person };
}
