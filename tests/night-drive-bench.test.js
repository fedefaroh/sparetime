import test from "node:test";
import assert from "node:assert/strict";
import { MOST_STEPS, benchText, clearCar, differs, emptyBench, fit, isFull, onBench, parseBench, redo, saveCar, startCar, undo } from "../src/lib/night-drive-bench.js";
import { FIRST, MOST_CARS, MOST_EARLIER, earlierOf, garageText, parseGarage, parsePlan } from "../src/lib/night-drive-garage.js";

const on = (bench, cars = []) => onBench(bench, cars).find(({ id }) => id === bench.on);
const put = (bench, plan, cars) => fit(bench, on(bench, cars), { plan });

test("a new car isn't in the Garage until it's saved, and then it is", () => {
  const bench = startCar(emptyBench(), []);
  const work = on(bench);
  assert.deepEqual([work.id, work.saved], [1, false]);
  const cars = saveCar([], work, 1000);
  assert.deepEqual(cars, [{ id: 1, name: work.name, plan: parsePlan({}), at: 1000 }]);
  assert.equal(on(bench, cars).saved, true);
  assert.deepEqual(parseGarage(garageText(cars)), cars);
  assert.equal(saveCar(cars, work, 2000), cars, "nothing new to save");
});

test("fitting parts leaves the saved car alone, and undo and redo go over every step", () => {
  const cars = saveCar([], on(startCar(emptyBench(), [])), 1000);
  const before = JSON.stringify(cars);
  let bench = { ...emptyBench(), on: 1 };
  for (const plan of [{ shape: "van" }, { engine: "big" }, { tyres: "rally" }]) bench = put(bench, plan, cars);
  assert.equal(JSON.stringify(cars), before);
  assert.equal(on(bench, cars).saved, false);
  assert.equal(put(bench, { tyres: "rally" }, cars), bench, "fitting what's there is no step");
  const last = on(bench, cars).plan;
  for (let i = 0; i < 3; i += 1) bench = undo(bench, on(bench, cars));
  assert.deepEqual(on(bench, cars).plan, cars[0].plan);
  assert.equal(on(bench, cars).saved, true, "undone all the way, it's the saved car again");
  assert.equal(undo(bench, on(bench, cars)), bench);
  for (let i = 0; i < 3; i += 1) bench = redo(bench, on(bench, cars));
  assert.deepEqual(on(bench, cars).plan, last);
  bench = put(undo(bench, on(bench, cars)), { shade: "white" }, cars);
  assert.equal(on(bench, cars).next.length, 0, "something new, so there's nothing to redo");
});

test("typing a number or a plate is one step, and names are steps too", () => {
  let bench = startCar(emptyBench(), []);
  for (const plate of ["M", "MO", "MOT", "MOTH"]) bench = put(bench, { plate });
  assert.equal(on(bench).past.length, 1);
  bench = fit(bench, on(bench), { name: "The Moth" });
  assert.deepEqual(differs(on(bench), on(bench).past.at(-1)), ["name"]);
  assert.equal(on(undo(bench, on(bench))).plan.plate, "MOTH");
  for (let i = 0; i < MOST_STEPS * 2; i += 1) bench = put(bench, { shade: i % 2 ? "white" : "black" });
  assert.equal(on(bench).past.length, MOST_STEPS);
});

test("each car has its own draft, and they're all there after it's closed", () => {
  let cars = saveCar([], on(startCar(emptyBench(), [])), 1000);
  let bench = put({ ...emptyBench(), on: 1, tab: "paint" }, { mark: "flames" }, cars);
  bench = put(startCar(bench, cars, { ...FIRST, shape: "long" }), { tyres: "chains" }, cars);
  bench = undo(bench, on(bench, cars));
  const back = parseBench(benchText(bench, cars));
  assert.deepEqual(back, bench);
  assert.equal(onBench(back, cars).find(({ id }) => id === 1).plan.mark, "flames");
  assert.equal(on(redo(back, on(back, cars)), cars).plan.tyres, "chains");
  // Saving one leaves the other as it was.
  cars = saveCar(cars, on(bench, cars), 2000);
  assert.deepEqual(onBench(bench, cars).map(({ saved }) => saved), [false, true]);
  assert.equal(parseBench(benchText({ ...bench, on: 1 }, cars)).works.length, 1, "a saved car that's off the bench leaves nothing behind");
});

test("damage to the bench is put right, and never reaches the saved cars", () => {
  for (const raw of [null, "", "{", "[]", '{"version":9}', '{"version":1,"works":4}', '{"version":1,"on":"x","tab":"toString","works":[null,{"id":0},{"id":2,"plan":{}},{"id":3,"name":"A"}]}']) assert.deepEqual(parseBench(raw), emptyBench(), String(raw));
  const { works: [work, ...rest] } = parseBench('{"version":1,"works":[{"id":3,"name":"A","plan":{"engine":"nope"},"past":[null,{"name":"B","plan":{}}],"next":"x"},{"id":3,"name":"C","plan":{}}]}');
  assert.equal(rest.length, 0);
  assert.deepEqual(work, { id: 3, name: "A", plan: parsePlan({}), past: [{ name: "B", plan: parsePlan({}) }], next: [] });
});

test("twelve cars at most, saved or not, and a car taken apart leaves the one beside it", () => {
  let [bench, cars] = [emptyBench(), []];
  for (let i = 0; i < 20; i += 1) {
    bench = startCar(bench, cars);
    if (i % 2) cars = saveCar(cars, on(bench, cars), i + 1);
  }
  const all = onBench(bench, cars);
  assert.equal(all.length, MOST_CARS);
  assert.equal(new Set(all.map(({ id }) => id)).size, MOST_CARS);
  assert.equal(new Set(all.map(({ name }) => name)).size, MOST_CARS);
  assert.ok(isFull(bench, cars));
  const [first, second] = all;
  const left = cars.filter(({ id }) => id !== first.id);
  const cleared = clearCar({ ...bench, on: first.id }, cars, first.id);
  assert.equal(cleared.on, second.id);
  assert.ok(!onBench(cleared, left).some(({ id }) => id === first.id));
  assert.equal(clearCar(startCar(emptyBench(), []), [], 1).on, null);
});

test("each time it's saved, how it was before is kept", () => {
  const car = (number) => ({ id: 1, name: "A", plan: parsePlan({ number }) });
  let cars = saveCar([], car(1), 1000);
  cars = saveCar(cars, { ...car(1), name: "B" }, 1500);
  assert.deepEqual([cars[0].name, earlierOf(cars[0])], ["B", []], "a new name is the same car");
  cars = saveCar(cars, car(2), 2000);
  assert.deepEqual(earlierOf(cars[0]), [{ at: 1000, plan: car(1).plan }]);
  cars = saveCar(cars, car(1), 3000);
  assert.deepEqual(earlierOf(cars[0]).map(({ at }) => at), [2000]);
  for (let i = 3; i < 23; i += 1) cars = saveCar(cars, car(i), 3000 + i);
  assert.equal(cars[0].earlier.length, MOST_EARLIER);
  assert.deepEqual(parseGarage(garageText(cars)), cars);
  // One from before there was a Save button, which was remembered when it was taken out.
  const [old] = parseGarage(JSON.stringify({ version: 1, cars: [{ ...car(5), earlier: [{ at: 700, plan: car(5).plan }] }] }));
  assert.deepEqual(earlierOf(saveCar([old], car(6), 9000)[0]), [{ at: 700, plan: car(5).plan }]);
});
