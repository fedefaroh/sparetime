// Lamplight's rules. A house is a square of rooms and walls. A lamp lights its own room and every
// room in line with it as far as the next wall. Light every room, never let two lamps shine on
// each other, and a wall with a number has exactly that many lamps beside it.
// Plain JavaScript, no React, so the Node tests and the house maker can use it.
export const ROOM = ".";
export const LAMP = "o";
export const NONE = "x"; // marked: no lamp here
const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** A house as { size, plan }: `plan` is one letter a square, "." a room, "#" a wall, 0 to 4 a wall with a number. */
export function openHouse(plan) {
  const size = Math.sqrt(plan.length);
  const isRoom = (at) => plan[at] === ROOM;
  const walk = (at, [dx, dy], once) => {
    const seen = [];
    let [x, y] = [at % size, Math.floor(at / size)];
    for (;;) {
      x += dx;
      y += dy;
      if (x < 0 || y < 0 || x >= size || y >= size || !isRoom(y * size + x)) return seen;
      seen.push(y * size + x);
      if (once) return seen;
    }
  };
  const squares = Array.from(plan, (_, at) => at);
  const rooms = squares.filter(isRoom);
  const sees = squares.map((at) => (isRoom(at) ? STEPS.flatMap((step) => walk(at, step, false)) : []));
  const beside = squares.map((at) => (isRoom(at) ? [] : STEPS.flatMap((step) => walk(at, step, true))));
  const numbers = squares.filter((at) => plan[at] >= "0" && plan[at] <= "4").map((at) => ({ at, need: Number(plan[at]), rooms: beside[at] }));
  return { size, plan, rooms, sees, numbers };
}
export const emptyHouse = ({ plan }) => ROOM.repeat(plan.length);
export const isMarks = ({ plan }, marks) => typeof marks === "string" && marks.length === plan.length && [...marks].every((mark, at) => mark === ROOM || (plan[at] === ROOM && (mark === LAMP || mark === NONE)));
export const setMark = (marks, at, mark) => marks.slice(0, at) + mark + marks.slice(at + 1);
/** What pressing a room does: a lamp, then a mark, then nothing again. */
export const NEXT = { [ROOM]: LAMP, [LAMP]: NONE, [NONE]: ROOM };

/** How a house stands: { lit, dark, clashes, over, solved }, by square. */
export function lookAt({ plan, rooms, sees, numbers }, marks) {
  const lit = new Set();
  const clashes = new Set();
  for (const at of rooms) {
    if (marks[at] !== LAMP) continue;
    lit.add(at);
    for (const other of sees[at]) {
      lit.add(other);
      if (marks[other] === LAMP) clashes.add(at);
    }
  }
  const lamps = (list) => list.filter((at) => marks[at] === LAMP).length;
  const done = new Set(numbers.filter(({ need, rooms: near }) => lamps(near) === need).map(({ at }) => at));
  const over = new Set(numbers.filter(({ need, rooms: near }) => lamps(near) > need).map(({ at }) => at));
  const dark = rooms.length - lit.size;
  return { lit, dark, clashes, done, over, solved: plan.length > 0 && !dark && !clashes.size && done.size === numbers.length };
}

/** What can be told from what is known, or why it can't be right. `known` has a letter for each square. */
function stand({ rooms, sees, numbers }, known) {
  const lit = new Set();
  for (const at of rooms) if (known[at] === LAMP) for (const one of [at, ...sees[at]]) lit.add(one);
  const open = (at) => known[at] === ROOM && !lit.has(at);
  const tallies = numbers.map((number) => ({ ...number, lamps: number.rooms.filter((at) => known[at] === LAMP).length, open: number.rooms.filter(open) }));
  const dark = rooms.filter((at) => !lit.has(at)).map((at) => ({ at, from: [at, ...sees[at]].filter(open) }));
  const short = tallies.find(({ need, lamps, open: left }) => lamps > need || lamps + left.length < need);
  const never = dark.find(({ from }) => !from.length);
  return { tallies, dark, open, wrong: short ? { why: "number", at: short.at } : never ? { why: "dark", at: never.at } : null };
}

/**
 * The next thing that must be true, by reasoning alone: { squares, mark, why, at }.
 * "full" a number has all its lamps; "enough" it has only just enough rooms left; "only" a dark room
 * can be lit from one place; "number" and "dark" say what a lamp there would spoil, one step ahead.
 */
export function nextStep(house, known, ahead = true) {
  const { tallies, dark, open, wrong } = stand(house, known);
  if (wrong) return null;
  for (const { at, need, lamps, open: left } of tallies) if (left.length && lamps === need) return { squares: left, mark: NONE, why: "full", at };
  for (const { at, need, lamps, open: left } of tallies) if (left.length && lamps + left.length === need) return { squares: left, mark: LAMP, why: "enough", at };
  for (const { at, from } of dark) if (from.length === 1) return { squares: from, mark: LAMP, why: "only", at };
  if (!ahead) return null;
  for (const at of house.rooms) {
    if (!open(at)) continue;
    const spoiled = stand(house, setMark(known, at, LAMP)).wrong;
    if (spoiled) return { squares: [at], mark: NONE, why: spoiled.why, at: spoiled.at };
  }
  return null;
}

/** Solves a house without ever guessing: { marks, solved, ahead }, `ahead` being the steps that looked ahead. */
export function solve(house, { ahead = true } = {}) {
  let marks = emptyHouse(house);
  let looks = 0;
  for (let step = nextStep(house, marks, ahead); step; step = nextStep(house, marks, ahead)) {
    if (step.why === "number" || step.why === "dark") looks += 1;
    for (const at of step.squares) marks = setMark(marks, at, step.mark);
  }
  return { marks, solved: lookAt(house, marks).solved, ahead: looks };
}

/** Help from where someone is: a lamp that is wrong, or the next thing they could work out and why. */
export function hintFrom(house, answer, marks) {
  const wrong = house.rooms.find((at) => marks[at] === LAMP && answer[at] !== LAMP);
  if (wrong !== undefined) return { squares: [wrong], mark: ROOM, why: "wrong", at: wrong };
  // A mark that isn't right is left out of the reasoning.
  let known = [...marks].map((mark, at) => (mark === NONE && answer[at] === LAMP ? ROOM : mark)).join("");
  for (let step = nextStep(house, known); step; step = nextStep(house, known)) {
    if (step.why !== "full" && step.squares.some((at) => marks[at] !== step.mark)) return step;
    for (const at of step.squares) known = setMark(known, at, step.mark);
  }
  return null;
}
