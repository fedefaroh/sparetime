import assert from "node:assert/strict";
import test from "node:test";
import { drawCover } from "../src/lib/night-drive-covers.js";
import { createDrive } from "../src/lib/night-drive.js";
import { createCamera, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { Light } from "../src/lib/night-drive-light.js";
import { banner, roadSign } from "../src/lib/night-drive-signs.js";
import { drawStrip, stripTall } from "../src/lib/night-drive-strip.js";

const SIZES = [[320, 180], [440, 280], [173, 318], [188, 100], [560, 330]];
const grainOf = (width, height) => Math.max(1, Math.sqrt((width * height) / 57600));
const strip = (width, height, look, at = 900) => {
  const p = new Light(width, height);
  p.level.fill(-1); // so whatever's drawn on can be told apart
  drawStrip(p, createDrive("hill", "wren", at), { speed: 48, reading: ["2:33", "left"], g: grainOf(width, height), ...look });
  return p;
};
const columns = ({ level, width }) => new Set([...level.keys()].filter((i) => level[i] !== -1).map((i) => i % width));

test("the dashboard goes along the bottom at any size, and nowhere else", () => {
  for (const [width, height] of SIZES) {
    const p = strip(width, height, { flag: 1700 });
    assert.ok(p.level.every(Number.isFinite));
    const top = Math.floor([...p.level].findIndex((value) => value !== -1) / width);
    assert.ok(height - top <= stripTall(grainOf(width, height)) * 1.4, `${width} by ${height}: ${height - top} rows`);
    assert.equal(columns(p).size, width);
    const last = p.level.slice((height - 1) * width);
    assert.ok(last.every((value) => value !== -1), "no road shows under it");
  }
});

test("what it says can be told apart: the speed, the time, the place and where you're going", () => {
  for (const [width, height] of SIZES) {
    const usual = strip(width, height, {}).level.join();
    for (const look of [{ speed: 49 }, { reading: ["2:32", "left"] }, { reading: ["2:33", "late"] }]) assert.notEqual(strip(width, height, look).level.join(), usual, JSON.stringify(look));
  }
  const usual = strip(320, 180, {}).level.join();
  assert.notEqual(strip(320, 180, {}, 2400).level.join(), usual);
  assert.notEqual(strip(320, 180, { flag: 2400 }).level.join(), usual);
});

test("the longest readings still fit across the narrowest phone", () => {
  for (const reading of [["12:45", "left"], ["1234.5", "miles"], ["0:03", "late"]]) {
    const p = strip(150, 270, { speed: 128, reading });
    const digits = [...p.level.keys()].filter((i) => p.level[i] === Math.fround(0.96)).map((i) => i % 150);
    assert.ok(Math.min(...digits) > 2, `${reading}: ${Math.min(...digits)}`);
  }
});

test("just the speed leaves the rest of the road alone", () => {
  for (const [width, height] of SIZES) assert.ok(Math.min(...columns(strip(width, height, { only: true }))) > width * 0.5, `${width}`);
});

test("both names are whole in every picture on the front, wide or narrow", () => {
  for (const [width, height] of [[380, 214], [330, 390], [345, 290], [360, 150], [260, 420], [350, 690]]) {
    const reach = Math.min(Math.max(width / 420, height / 290) * 240, height * 1.13, width);
    for (const [sign, up, middle] of [[(p, to) => banner(p, to, reach / 200, false), [3.5, 0.4], 0.42], [roadSign, [3.5, 0.44], 0.54]]) {
      const p = new Light(width, height);
      p.level.fill(-1);
      sign(p, (x, y, z) => [width * middle + (x * reach) / z, height * up[1] + ((up[0] - y) * reach) / z, reach / z]);
      const lit = [...p.level.keys()].filter((i) => p.level[i] > 0.8);
      const [across, down] = [lit.map((i) => i % width), lit.map((i) => Math.floor(i / width))];
      assert.ok(Math.min(...across) > 0 && Math.max(...across) < width - 1 && Math.min(...down) > 0, `${width} by ${height}: ${Math.min(...across)} to ${Math.max(...across)}, from ${Math.min(...down)}`);
    }
    for (const which of ["town", "coast"]) {
      const p = new Light(width, height);
      drawCover(p, which, "wren");
      assert.ok(p.level.every(Number.isFinite));
    }
  }
});

test("held upright, the road at your feet has as fine a grain as the road ahead", () => {
  const [width, height] = [173, 318];
  const p = new Light(width, height);
  const drive = createDrive("hill", "wren", 1500);
  const camera = createCamera();
  follow(camera, drive, true);
  drawDrive(p, drive, camera, { still: true, shown: "nothing" });
  // How far down the picture one shade goes on, on average, in the last forty rows beside the car.
  let [runs, count] = [0, 0];
  for (let x = 20; x < 60; x += 1) for (let y = height - 40; y < height - 1; y += 1) {
    count += 1;
    if (Math.abs(p.level[y * width + x] - p.level[(y + 1) * width + x]) > 0.0005) runs += 1;
  }
  assert.ok(count / runs < 4, `${(count / runs).toFixed(1)} rows`);
});
