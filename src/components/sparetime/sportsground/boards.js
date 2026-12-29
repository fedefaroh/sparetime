import { Light } from "@/lib/night-drive-light";
import { speck } from "@/lib/sports-ground-people";

/** Boards with nails in them, `each` rows deep, as a picture for CSS. */
function planks(tone, each) {
  const [wide, high] = [160, 96];
  const p = new Light(wide, high);
  const pale = tone > 0.5;
  p.rect(0, 0, wide, high, (x, y) => {
    const [row, edge] = [Math.floor(y / each), y % each];
    if (edge < 2) return tone * (edge ? 1.22 : 0.45);
    return tone + (speck(x >> 3, y) + speck(x >> 5, (y >> 1) + row * 9)) * 0.03 * (pale ? 1.6 : 1) - (speck(x, y) > 0.985 ? 0.05 : 0);
  });
  for (let row = 0; row < high / each; row += 1) {
    const x = (row * 67 + 11) % wide;
    for (const y of [5, 11]) p.set(x, row * each + y, pale ? 0.35 : 0.42);
    if (each < high) for (let y = 1; y < each; y += 1) p.set((row * 101 + 60) % wide, row * each + y, tone * 0.6); // where one board stops and the next starts
  }
  const canvas = document.createElement("canvas");
  canvas.width = wide;
  canvas.height = high;
  p.show(canvas.getContext("2d"));
  return `url(${canvas.toDataURL()})`;
}

let made = null;
/** What everything wooden here is made of. The plain ones have no joins, for anything with a word on it. */
export const boards = () => (made ??= {
  "--tar": planks(0.14, 16), "--lime": planks(0.82, 16), "--fence": planks(0.27, 16), "--limed": planks(0.84, 96), "--plain": planks(0.24, 96),
});
