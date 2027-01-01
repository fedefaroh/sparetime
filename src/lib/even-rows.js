/**
 * How to lay a set of keys in rows that all reach both sides: for each label, how many twelfths of the width its key takes. Every key in a row
 * is the same width, the rows are as alike as they can be, and long words get more room.
 */
export function evenRows(labels) {
  const longest = Math.max(...labels.map((label) => String(label).length));
  const most = longest > 15 ? 2 : longest > 9 ? 3 : 4;
  const rows = Math.ceil(labels.length / most);
  const [each, over] = [Math.floor(labels.length / rows), labels.length % rows];
  return Array.from({ length: rows }, (_, row) => each + (row < over ? 1 : 0)).flatMap((count) => Array(count).fill(12 / count));
}
