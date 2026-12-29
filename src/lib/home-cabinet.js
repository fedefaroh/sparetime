// The cabinet under the window at home: its boards, its shelves, and Sparetime's name in solid letters
// standing on the top one. scripts/art/build.mjs draws the shelves below it with the same wood. No React.

// The wordmark's own lettering (Anybody, wide and heavy) as pixels, in three sizes. Each row is its runs, as
// start.length in base 36. `base` is the row the letters stand on: only the p goes below it.
const cut = (wide, base, text) => ({ wide, base, rows: text.split("|").map((row) => row.split(" ").filter(Boolean).map((run) => run.split(".").map((n) => parseInt(n, 36)))) });
export const NAME = {
  huge: cut(380, 34, "77.a|77.a|6e.a 77.a|6e.a 77.a|h.6 6e.a 77.a|9.l 6e.a 77.a|6.s 6e.a|4.w 6e.a|3.y 1u.6 2y.7 4b.5 5d.8 6d.b 87.6 8v.5 9w.8|2.10 1a.9 1p.g 2r.k 3r.9 46.f 58.i 64.x 77.a 7p.9 83.d 8r.d 9r.i|1.12 1a.a 1n.k 2n.r 3r.9 44.j 55.o 64.x 77.a 7p.a 81.h 8p.h 9o.o|0.g n.h 1a.a 1l.o 2k.w 3r.a 42.m 53.s 64.x 77.a 7p.a 80.k 8n.k 9m.s|0.b r.d 1a.10 2j.z 3r.y 52.u 64.x 77.a 7p.w 8m.m 9l.u|0.a t.b 1a.11 2k.z 3r.z 50.x 64.x 77.a 7p.1j 9j.y|0.b u.a 1a.12 2n.w 3r.z 4z.h 5i.g 64.x 77.a 7p.1k 9i.h a1.h|0.h 1a.i 1x.f 2p.7 37.d 3r.h 4c.f 4z.c 5n.c 64.w 77.a 7p.g 89.j 8w.d 9i.c a6.c|0.r 1a.f 20.d 2r.2 39.b 3r.e 4f.c 4y.b 5p.b 6e.a 77.a 7p.e 8b.f 8y.c 9h.b a8.b|1.w 1a.d 21.c 3a.a 3r.d 4g.b 4y.a 5q.a 6e.a 77.a 7p.c 8b.e 8z.b 9h.a a9.a|2.y 1a.c 22.b 2v.q 3r.c 4g.b 4x.13 6e.a 77.a 7p.c 8c.c 8z.b 9g.14|3.z 1a.b 23.a 2p.w 3r.b 4h.a 4x.14 6e.a 77.a 7p.b 8c.b 8z.b 9g.14|5.y 1a.b 23.a 2m.z 3r.b 4h.a 4x.14 6e.a 77.a 7p.b 8c.b 90.a 9g.14|9.v 1a.b 23.a 2k.11 3r.b 4h.a 4x.14 6e.a 77.a 7p.b 8c.b 90.a 9g.14|g.o 1a.b 23.a 2j.12 3r.b 4x.14 6e.a 77.a 7p.b 8c.b 90.a 9g.14|r.d 1a.b 22.b 2j.12 3r.b 4x.14 6e.a 77.a 7p.b 8c.b 90.a 9g.14|0.b u.a 1a.c 22.b 2i.b 3a.b 3r.b 4x.b 6e.a 77.a 7p.b 8c.b 90.a 9g.b|0.c u.a 1a.e 21.c 2i.b 39.c 3r.b 4y.a 6e.a 77.a 7p.b 8c.b 90.a 9h.a|0.e s.c 1a.g 1z.e 2i.b 37.e 3r.b 4y.c 5q.2 6e.b 77.a 7p.b 8c.b 90.a 9h.c a9.2|1.13 1a.12 2i.c 35.g 3r.b 4z.d 5n.7 6e.c 6w.2 77.a 7p.b 8c.b 90.a 9i.e a6.7|2.11 1a.11 2i.13 3r.b 50.v 6e.k 77.a 7p.b 8c.b 90.a 9j.w|2.10 1a.11 2j.12 3r.b 51.w 6e.k 77.a 7p.b 8c.b 90.a 9k.x|4.x 1a.10 2k.11 3r.b 52.x 6f.j 77.a 7p.b 8c.b 90.a 9l.x|5.v 1a.b 1m.m 2l.o 3b.a 3r.b 54.t 6g.i 77.a 7p.b 8c.b 90.a 9n.t|8.p 1a.b 1o.i 2n.k 3b.a 3r.b 56.p 6h.h 77.a 7p.b 8c.b 90.a 9p.p|c.h 1a.b 1r.c 2p.f 3b.a 3r.b 5a.h 6k.e 77.a 7p.b 8c.b 90.a 9t.h|1a.b|1a.b|1a.b|1a.b|1a.b|1a.b|1a.b|1a.b|1a.b|1b.a"),
  large: cut(240, 22, "|4k.6|41.7 4k.6|8.9 41.7 4k.6|4.h 41.7 4k.6|2.l 41.7|1.n t.6 13.a 1q.e 2d.6 2n.9 3b.b 3v.l 4k.6 4v.6 54.8 5j.8 66.b|0.p t.6 10.f 1n.j 2d.6 2l.d 38.h 3v.l 4k.6 4v.6 52.c 5h.c 63.h|0.7 h.8 t.n 1m.l 2d.m 36.k 3v.l 4k.6 4v.z 61.k|0.7 j.6 t.o 1n.l 2d.m 35.m 3v.l 4k.6 4v.z 60.m|0.d t.b 18.9 1p.4 21.8 2d.a 2r.9 35.7 3l.7 41.7 4k.6 4v.a 58.b 5m.9 60.7 6g.7|1.k t.8 1a.8 22.7 2d.8 2t.7 34.7 3m.7 41.7 4k.6 4v.8 59.9 5o.7 5z.7 6h.7|1.n t.7 1b.7 1q.j 2d.8 2t.7 34.p 41.7 4k.6 4v.7 5a.7 5o.7 5z.p|3.m t.7 1b.7 1n.m 2d.7 2u.6 34.p 41.7 4k.6 4v.7 5a.6 5o.7 5z.p|8.h t.7 1b.7 1m.n 2d.7 34.p 41.7 4k.6 4v.7 5a.6 5o.7 5z.p|0.7 i.7 t.7 1b.7 1l.9 22.7 2d.7 34.p 41.7 4k.6 4v.7 5a.6 5o.7 5z.p|0.7 j.6 t.9 1a.8 1l.7 22.7 2d.7 34.7 41.7 4k.6 4v.7 5a.6 5o.7 5z.7|0.b g.9 t.b 18.9 1l.7 20.9 2d.7 35.8 3l.3 41.7 4k.6 4v.7 5a.6 5o.7 60.8 6g.3|1.o t.o 1l.o 2d.7 35.l 41.d 4k.6 4v.7 5a.6 5o.7 60.l|2.m t.n 1m.n 2d.7 36.l 42.c 4k.6 4v.7 5a.6 5o.7 61.m|3.j t.l 1n.f 23.6 2d.7 38.j 43.b 4k.6 4v.7 5a.6 5o.7 63.j|7.c t.7 13.9 1p.b 23.6 2d.7 3b.d 44.a 4k.6 4v.7 5a.6 5o.7 66.d|t.7|t.7|t.7|t.7|t.7|t.7"),
  small: cut(146, 14, "|2r.5|2g.4 2r.5|2.b 2g.4|1.e i.3 o.5 12.8 1g.3 1m.5 20.7 2d.c 2s.3 2z.3 34.5 3d.5 3r.7|0.5 a.5 i.d z.d 1g.d 1y.b 2d.c 2r.5 2y.c 3b.8 3p.b|0.4 c.3 i.e 10.d 1g.d 1x.d 2d.c 2r.5 2y.m 3o.d|0.c i.5 s.5 19.4 1g.5 1p.5 1w.5 27.4 2g.4 2r.5 2y.5 37.5 3g.4 3n.4 3x.5|1.e i.4 t.4 11.c 1g.4 1q.4 1w.f 2g.4 2r.5 2y.5 37.5 3g.4 3n.f|5.a i.4 t.4 z.e 1g.4 1w.f 2g.4 2r.5 2y.5 37.4 3g.4 3n.f|0.4 b.4 i.5 s.5 z.4 19.4 1g.4 1w.5 2g.4 2r.5 2y.5 37.4 3g.4 3n.4|0.f i.e z.4 17.6 1g.4 1x.5 26.3 2g.6 2n.1 2r.5 2y.5 37.4 3g.4 3n.6 3w.3|1.d i.e z.e 1g.4 1y.c 2h.7 2r.5 2y.5 37.4 3g.4 3o.d|3.9 i.4 n.7 11.7 1a.3 1g.4 20.9 2i.6 2r.5 2y.5 37.4 3g.4 3q.9|i.4|i.4|i.4|i.4"),
};

const grain = (a, b) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** Upright boards at the back, `wide` apart, in the shade at the top where something's over them. */
export function drawBoards(p, x, y, width, height, wide, shade = 7) {
  p.wash(x, y, width, height, (i, j) => {
    const board = Math.floor(i / wide);
    const at = i % wide;
    if (at === 0) return 0;
    if (at === 1) return 0.2;
    const wave = Math.sin((j + board * 31) / 13 + grain(board, 3) * 6) * 1.6;
    const line = grain(Math.round(at + wave), board) > 0.84 ? -0.07 : 0;
    return 0.125 + line - Math.max(0, 1 - j / shade) * 0.14;
  });
}

/** A shelf from the front: the light along its top, its face, and its underside. */
export function drawPlank(p, x, y, width, height, top = 2) {
  p.rect(x, y, width, top, 122);
  p.rect(x, y, width, 1, 163);
  p.wash(x, y + top, width, height - top - 1, (i, j) => 0.25 + (grain(Math.floor(i / 9 + grain(j, 1) * 9), j) > 0.8 ? -0.06 : 0) );
  p.rect(x, y + height - 1, width, 1, 13);
}

/** The name, standing with its feet at `y` and lit from the window: a front, an edge, and a shadow on the boards. */
export function drawName(p, x, y, { base, rows }, deep) {
  const every = (dx, dy, tone, most = rows.length) => rows.slice(0, most).forEach((runs, j) => runs.forEach(([from, long]) => p.rect(x + from + dx, y - base + j + dy, long, 1, tone)));
  for (let d = deep + 4; d > deep; d -= 1) every(d, -1, 13, base);
  for (let d = deep; d > 0; d -= 1) every(d, -d, d === deep ? 122 : 84);
  every(1, 1, 13); // where the front meets the shelf, and the p's leg in front of it
  every(0, 0, 247);
}
