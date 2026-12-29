/** Each gun from the side, small: rows of [from, how many] in its own dots, pointing right. */
const SIDES = {
  rifle: { wide: 34, rows: [[[23, 1]], [[9, 11], [22, 2]], [[0, 5], [7, 27]], [[0, 26]], [[0, 9], [10, 3], [15, 4]], [[0, 5], [10, 2], [15, 4]], [[10, 2], [16, 3]]] },
  smg: { wide: 28, rows: [[[8, 2], [19, 1]], [[6, 15]], [[0, 28]], [[0, 1], [6, 16]], [[0, 1], [8, 3], [15, 3]], [[0, 1], [8, 2], [15, 3]], [[15, 3]], [[15, 3]]] },
  shotgun: { wide: 34, rows: [[[32, 1]], [[8, 26]], [[4, 13], [19, 9]], [[0, 16], [19, 9]], [[0, 7], [10, 3]], [[0, 4]]] },
  long: { wide: 38, rows: [[[11, 9]], [[12, 1], [18, 1], [33, 1]], [[8, 30]], [[0, 26]], [[0, 9], [11, 2], [15, 4]], [[0, 5]]] },
  pistol: { wide: 17, rows: [[[1, 1], [15, 1]], [[1, 16]], [[1, 15]], [[1, 14]], [[1, 4], [8, 1]], [[0, 5], [6, 2]], [[0, 4]], [[0, 4]]] },
  revolver: { wide: 20, rows: [[[0, 2], [18, 1]], [[1, 19]], [[2, 17]], [[1, 11]], [[1, 4], [6, 5]], [[0, 4], [7, 2]], [[0, 4]], [[0, 3]]] },
  stub: { wide: 26, rows: [[[7, 1], [24, 1]], [[6, 20]], [[4, 22]], [[2, 15]], [[1, 6], [8, 3]], [[0, 5]], [[0, 3]]] },
};

export default function GunMark({ kind, on = false }) {
  const { wide, rows } = SIDES[kind];
  const high = rows.length;
  const dots = (grow) => rows.map((row, y) => row.map(([x, w]) => <rect key={`${x} ${y}`} x={x - grow} y={y - grow} width={w + grow * 2} height={1 + grow * 2} />));
  return (
    <svg viewBox={`-1 -1 ${wide + 2} ${high + 2}`} width={(wide + 2) * 2} height={(high + 2) * 2} shapeRendering="crispEdges" className="st-gun-mark" data-on={on ? "true" : undefined}>
      <g fill="#000">{dots(0.75)}</g>
      <g>{dots(0)}</g>
    </svg>
  );
}
