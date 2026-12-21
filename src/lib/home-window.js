import { MORE_PROGRAMS, RESERVED_PROGRAMS, SETTINGS_PROGRAM, TEST_ACCESS_PROGRAMS, TEST_PROGRAM } from "./programs.js";

// The Shelf: the 12 main programs in their usual order.
export const SHELF_PROGRAMS = [...RESERVED_PROGRAMS, MORE_PROGRAMS, SETTINGS_PROGRAM];

// Your programs: owned programs, plus the development ones when test access is on. No duplicates.
export function yourPrograms(owned, testAccess) {
  const list = testAccess ? [...owned, TEST_PROGRAM, ...TEST_ACCESS_PROGRAMS] : owned;
  const seen = new Set();
  return list.filter((program) => !seen.has(program.id) && seen.add(program.id));
}

// Rain falls only while the icons load in, and never with reduced motion.
export function rainFalls({ loading, reduceMotion }) {
  return Boolean(loading) && !reduceMotion;
}