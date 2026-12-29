// The view at home: Sparetime's own four-pane mark as a real window, with its sill, and
// under it the top of the cabinet where the name stands. Artwork, so it keeps its own grays in Light and Dark. No React.
import { NAME, drawBoards, drawName, drawPlank } from "./home-cabinet.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { LIGHT, drawValley } from "./valley-view.js";

export const FRAME_MS = 110;
const NOTE = 35; // drawn pixels kept under the name's shelf in a small space, for the note

/**
 * How the view fits a space, in CSS pixels: how large one drawn pixel is, the
 * small arrangement for narrow spaces, and where the sill sits so the name and the note
 * below it always have room. The name stands at `ledge`, on a shelf `lip` deep. With `row`, a small space also keeps room under the
 * sill for the radio's controls.
 */
export function sceneSize(width, height, row = false) {
  const small = width < 560;
  const scale = width < 760 || height < 520 ? 2 : width >= 1600 ? 4 : 3;
  const words = small ? (row ? 194 : 140) : Math.max(150, Math.min(230, height * 0.28));
  const h = Math.max(1, Math.ceil(height / scale));
  const lip = small ? 6 : 11;
  return { small, scale, width: Math.max(1, Math.ceil(width / scale)), height: h, lip, ledge: h - lip - (small ? NOTE : 0), sill: Math.max(Math.round(h * 0.3), Math.round((height - words) / scale)) };
}

export function drawMug(p, x, sill, gray) {
  p.rect(x - 1, sill - 10, 12, 10, 13);
  p.rect(x + 10, sill - 8, 4, 7, 13);
  p.rect(x, sill - 9, 10, 9, gray);
  p.rect(x + 10, sill - 7, 3, 1, gray);
  p.rect(x + 12, sill - 7, 1, 5, gray);
  p.rect(x + 10, sill - 3, 3, 1, gray);
  p.rect(x + 1, sill - 9, 8, 1, 30);
  return { x: x + 4, y: sill - 12 };
}

const LEAVES = [[-9, -26], [-4, -34], [4, -38], [10, -34], [16, -27], [20, -19], [-12, -18]];

export function drawPlant(p, x, sill, pot, leaf) {
  for (let j = 0; j < 10; j += 1) p.rect(x + (j >> 2), sill - 10 + j, 15 - 2 * (j >> 2), 1, pot);
  p.rect(x - 1, sill - 12, 17, 3, pot);
  const x0 = x + 7;
  const y0 = sill - 12;
  LEAVES.forEach(([a, b], index) => {
    const side = Math.abs(a) > 6;
    for (let t = 0; t <= 1; t += 0.03) {
      const half = Math.sin(t * 3.1) * 2.6;
      for (let c = -half; c <= half; c += 1) p.set(x0 + a * t + (side ? 0 : c), y0 + (b + 12) * t - Math.sin(t * 3.1) * 4 + (side ? c : 0), leaf);
    }
    p.line(x0, y0, x0 + a * 0.9, y0 + (b + 12) * 0.9, index % 2 ? pot : leaf);
  });
}

/** Where the radio stands: its left edge, in line with the wordmark under it. */
export const radioAt = ({ small }) => (small ? 9 : 11);

export function drawRadio(p, x, sill, edge, face, mesh) {
  p.line(x + 38, sill - 26, x + 48, sill - 42, edge);
  p.rect(x, sill - 26, 46, 24, edge);
  p.rect(x + 1, sill - 25, 44, 22, face);
  p.rect(x + 3, sill - 2, 5, 2, edge);
  p.rect(x + 38, sill - 2, 5, 2, edge);
  for (let j = 0; j < 16; j += 2) for (let i = (j & 2) / 2; i < 18; i += 2) p.set(x + 4 + i, sill - 22 + j, mesh);
  p.rect(x + 26, sill - 22, 16, 7, edge);
  p.rect(x + 27, sill - 21, 14, 5, 232);
  p.line(x + 33, sill - 21, x + 33, sill - 17, 30);
  p.disc(x + 29, sill - 9, 3, edge);
  p.disc(x + 38, sill - 9, 3, edge);
}

function drawFrame(p, w, sill, small, part) {
  const edge = small ? 4 : 6;
  const bar = small ? 3 : 5;
  const bright = part === "day" || part === "morning";
  const wood = bright ? 52 : 30;
  const shine = { night: 52, evening: 84 }[part] ?? 122;
  const cx = Math.round(w / 2 - bar / 2);
  const cy = Math.round(sill * 0.5);
  for (const [x, y, a, b] of [[0, 0, w, edge], [0, 0, edge, sill], [w - edge, 0, edge, sill], [cx, 0, bar, sill], [0, cy, w, bar]]) {
    p.rect(x, y, a, b, wood);
    p.outdoors(x, y, a, b, false);
  }
  const right = w - edge - cx - bar;
  const low = sill - cy - bar;
  for (const [x, y, a, b] of [[edge, edge, cx - edge, cy - edge], [cx + bar, edge, right, cy - edge], [edge, cy + bar, cx - edge, low], [cx + bar, cy + bar, right, low]]) {
    p.rect(x, y, a, 1, 13);
    p.rect(x, y, 1, b, 13);
    p.rect(x + a - 1, y, 1, b, shine);
    p.rect(x, y + b - 1, a, 1, shine);
  }
}

/** Which letters the name is in, where it starts, and how much room (in CSS pixels) it leaves beside it for the note. */
export function nameIn({ width, sill, ledge, scale }) {
  // The largest that stand clear of the sill, with room for the note.
  const name = [NAME.huge, NAME.large].find(({ wide, base }) => width - wide >= 390 / scale && ledge - sill - base >= 12) ?? NAME.small;
  const x = Math.round(12 / scale) + Math.round(16 / scale);
  return { name, x, room: (width - x - name.wide) * scale - 54 };
}

/** Below the sill: the boards, the shelf the name stands on, and the cabinet's sides. */
function drawCabinet(p, w, h, sill, ledge, lip, scale) {
  drawBoards(p, 0, sill, w, ledge - sill, Math.round(78 / scale), 12);
  if (h > ledge + lip) drawBoards(p, 0, ledge + lip, w, h - ledge - lip, Math.round(78 / scale));
  drawPlank(p, 0, ledge, w, lip);
  const side = Math.round(12 / scale);
  for (const x of [0, w - side]) {
    p.rect(x, sill, side, h - sill, 52);
    p.rect(x ? x : side - 1, sill, 1, h - sill, 13);
  }
  const { name, x: from } = nameIn({ width: w, sill, ledge, scale });
  drawName(p, from, ledge, name, name === NAME.small ? 2 : 3);
}

/** Draws the whole still picture: { picture, beacon, steam }. */
export function drawHome({ width, height, sill, small, ledge, lip, scale }, part) {
  const p = new PixelBuffer(width, height);
  const night = part === "night";
  const beacon = drawValley(p, width, sill, part);
  drawFrame(p, width, sill, small, part);
  drawCabinet(p, width, height, sill, ledge, lip, scale);
  p.rect(0, sill, width, 1, 163);
  p.rect(0, sill + 1, width, small ? 2 : 3, 84);
  p.outdoors(0, sill, width, height - sill, false);
  const radio = radioAt({ small });
  drawRadio(p, radio, sill, night ? 84 : 13, night ? 30 : 84, night ? 122 : 204);
  p.outdoors(radio - 1, sill - 27, 49, 27, false);
  if (small) return { picture: p, beacon, steam: drawMug(p, width - 24, sill, 204) };
  drawPlant(p, width - 62, sill, night ? 84 : 30, night ? 52 : 13);
  const steam = drawMug(p, width - 92, sill, part === "day" || part === "morning" ? 247 : 163);
  p.outdoors(width - 94, sill - 40, 80, 40, false);
  return { picture: p, beacon, steam };
}

const gray = (value) => (255 << 24) | (value << 16) | (value << 8) | value;

/**
 * The living picture. `frame(target, n)` fills a Uint32Array with frame n: the still
 * picture, the rain over whatever is outdoors, the mast light and the mug's steam.
 * With `still` the rain hangs in place and the light stays on. `radio` is what the radio
 * is doing: { on, place, level }, its place on the dial and how loud it is from 0 to 1.
 */
export function createHome(size, part) {
  const { picture, beacon, steam } = drawHome(size, part);
  const { width: w, height: h, pixels, open } = picture;
  const base = Uint32Array.from(pixels, gray);
  const random = seeded(9);
  const drops = Array.from({ length: Math.round((w * h) / 330) }, () => ({ x: (random() * w) | 0, y: random() * h, speed: 2.4 + random() * 2.2, long: 2 + ((random() * 3) | 0) }));
  const rain = gray(LIGHT[part].rain);
  const lamp = gray(247);
  const x = radioAt(size);
  const { sill } = size;
  const lit = part === "day" || part === "morning" ? { off: 122, mesh: 163, wave: 232, spill: [247, 204] } : { off: 52, mesh: part === "night" ? 84 : 163, wave: 163, spill: [204, 163] };
  const vapor = gray(part === "day" || part === "morning" ? 232 : 122);

  return {
    width: w,
    height: h,
    frame(target, n, still = false, radio = null) {
      target.set(base);
      const time = still ? 0 : n;
      const put = (x, y, value) => {
        if (x >= 0 && y >= 0 && x < w && y < h) target[y * w + x] = value;
      };
      for (const { x, y, speed, long } of drops) {
        const top = (y + time * speed) % h | 0;
        for (let j = top; j < top + long && j < h; j += 1) if (open[j * w + x]) target[j * w + x] = rain;
      }
      if ((still || n % 24 < 12) && open[beacon.y * w + beacon.x]) {
        for (let a = -beacon.size; a <= beacon.size; a += 1) for (let b = -beacon.size; b <= beacon.size; b += 1) put(beacon.x + a, beacon.y + b, lamp);
      }
      for (let j = 0; j < 9; j += 1) {
        if ((j + (time >> 2)) % 3) put(Math.round(steam.x + Math.sin((j + time * 0.35) * 0.8) * 1.6), steam.y - j, vapor);
      }
      // The radio: its dial and needle, the speaker, and while it's on its light along the sill.
      const on = Boolean(radio?.on);
      for (let j = 0; j < 5; j += 1) for (let i = 0; i < 14; i += 1) put(x + 27 + i, sill - 21 + j, gray(on ? 247 : lit.off));
      if (on) for (let i = 1; i < 14; i += 3) put(x + 27 + i, sill - 17, gray(122));
      for (let j = 0; j < 5; j += 1) put(x + 28 + Math.round((radio?.place ?? 0) * 11), sill - 21 + j, gray(on ? 13 : 30));
      const reach = 0.45 + (radio?.level ?? 0) * 0.5;
      for (let j = 0; j < 16; j += 2) {
        for (let i = (j & 2) / 2; i < 18; i += 2) {
          const wave = on && Math.sin(time * 0.55 - Math.hypot(i - 8.5, j - 7.5) * 0.8) * 0.5 + 0.5 > 1 - reach;
          put(x + 4 + i, sill - 22 + j, gray(wave ? 247 : on ? lit.wave : lit.mesh));
        }
      }
      if (on) {
        for (let i = 21; i < 47; i += 2) put(x + i, sill + 1, gray(lit.spill[0]));
        for (let i = 26; i < 44; i += 2) put(x + i, sill + 2, gray(lit.spill[1]));
      }
    },
  };
}
