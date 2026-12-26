// App Store search: plain word matching over what each app's page says.
const words = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Programs matching every word of the query, those matching by name first. An empty query matches everything. */
export function searchApps(programs, query) {
  const wanted = words(query);
  if (!wanted) return programs;
  const terms = wanted.split(" ");
  const joined = wanted.replaceAll(" ", "");
  const scored = [];
  for (const program of programs) {
    const name = words(program.name);
    const byName = name.replaceAll(" ", "").includes(joined) || terms.every((term) => name.includes(term));
    const text = words([program.name, program.category, program.blurb, ...program.details, ...program.steps].join(" "));
    // Longer text matches from the start of a word, so "art" doesn't find "start".
    if (byName) scored.push([0, program]);
    else if (terms.every((term) => ` ${text}`.includes(` ${term}`))) scored.push([1, program]);
  }
  return scored.sort((a, b) => a[0] - b[0]).map(([, program]) => program);
}
