import { useEffect, useRef } from "react";
import { BODIES } from "@/lib/plot-bodies";

const [SIZE, LEAN] = [60, 0.34];
/** What one looks like, standing a little side on. */
export default function Beast({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext("2d");
    const { body, head, legs = [], arms = [] } = BODIES[id];
    const boxes = [...body.map((box) => [box, [0, 0, 0]]), ...[head, ...legs, ...arms].filter(Boolean).flatMap((limb) => limb.boxes.map((box) => [box, limb.at]))]
      .map(([[v, x, y, z, a, b, c], [p, q, r]]) => ({ v, x: x + p, y: y + q, z: z + r, a, b, c }));
    const corners = boxes.flatMap(({ x, y, z, a, b, c }) => [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [-1, 1].map((k) => [x + (i * a) / 2 + (z + (k * c) / 2) * LEAN, y + (j * b) / 2 + (z + (k * c) / 2) * LEAN * 0.6]))));
    const [left, right] = [Math.min(...corners.map(([x]) => x)), Math.max(...corners.map(([x]) => x))];
    const [low, high] = [Math.min(...corners.map(([, y]) => y)), Math.max(...corners.map(([, y]) => y))];
    const k = (SIZE - 6) / Math.max(right - left, high - low);
    const at = (x, y, z) => [Math.round(SIZE / 2 + (x + z * LEAN - (left + right) / 2) * k), Math.round(SIZE - 3 - (y + z * LEAN * 0.6 - low) * k)];
    const face = (tone, points) => {
      const v = Math.round(Math.max(0.05, Math.min(1, tone ** 0.62)) * 255);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      points.forEach((point) => ctx.lineTo(...at(...point)));
      ctx.fill();
    };
    ctx.clearRect(0, 0, SIZE, SIZE);
    boxes.sort((p, q) => (q.z - q.c / 2) - (p.z - p.c / 2) || p.y - q.y);
    for (const { v, x, y, z, a, b, c } of boxes) {
      const [x0, x1, y0, y1, z0, z1] = [x - a / 2, x + a / 2, y - b / 2, y + b / 2, z - c / 2, z + c / 2];
      const dark = v > 1 ? 1 : 0.62;
      face(v * dark, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]);
      face(v > 1 ? 1 : v * 1.25, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]);
      face(v, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]]);
    }
  }, [id]);
  return <canvas ref={ref} width={SIZE} height={SIZE} aria-hidden="true" className="st-plot-beast" />;
}
