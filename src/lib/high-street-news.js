// What's going on in town. Something that changes the hour comes round every other hour; the rest is only news.
export const BIG = [
  { say: "The number four has broken down by the green. Everyone’s staying for supper, so food shops charge double.", twice: ["honey", "bakery", "cheese", "tea"], sky: "clear" },
  { say: "Rain. Nobody’s stopping long, so every shop charges half.", quiet: true, sky: "rain" },
  { say: "The painter’s in town and wants the work. Doing up is half price.", paint: true },
  { say: "Fog down to the pavement. You can only walk one of your dice, not both.", short: true, sky: "fog" },
  { say: "The council’s swept out the empty shops. Opening one is $8 less.", cheap: true },
  { say: "Vera’s been up the tower and the clock’s striking twice. Passing it pays double.", chimes: true },
  { say: "Somebody’s left the church roof money to the whole street. $10 each.", gift: 10 },
  { say: "Alder Street’s reading out letters, about parcels and wirelesses mostly. The post office and the radio mender’s charge double.", twice: ["post", "radio"] },
  { say: "There’s a wedding at the hotel. Hats and haircuts cost double.", twice: ["hats", "barber"] },
  { say: "Snow, and it’s settling. You can only walk one of your dice, not both.", short: true, sky: "snow" },
  { say: "The Regal’s got a new film, and there’s a queue past the tea rooms. They both charge double.", twice: ["regal", "tea"] },
  { say: "Early closing at the school. Books and secondhand things charge double.", twice: ["books", "finch"] },
  { say: "School’s out over the line. The toy shop, the sweet shop and the bicycles charge double.", twice: ["toys", "sweets", "bikes"] },
  { say: "It’s the Friday dance on Station Road. Music, shoes and the tailor’s charge double.", twice: ["music", "shoes", "tailor"] },
];
export const SMALL = [
  "Nothing much. One glove’s been found, a left one.",
  "Captain Wen’s parrot is on the post office roof.",
  "Sid’s singing again. You can hear it from the bus stop.",
  "The Marsh baby has a tooth.",
  "Somebody’s put a scarf on the statue.",
  "Felix would like his ladder back.",
  "The accordion’s been mended, unfortunately.",
  "Gus is up the mast. He waves, if you wave.",
  "There’s a cat in the baker’s window and nobody’s moving it.",
  "Odile has the windows open. It’s the second act.",
  "Colonel Lunn has asked everyone to keep left.",
  "Two of Hal’s bees have been seen on the bus.",
];
// A saved street keeps its news by number, so new lines go at the end of a list, and none is taken out.
const QUIET = SMALL.map((say) => ({ say }));
export const newsNumber = (news) => (BIG.includes(news) ? BIG.indexOf(news) : 100 + QUIET.indexOf(news));
/** The news with that number, or undefined. */
export const newsAt = (number) => (number < 100 ? BIG[number] : QUIET[number - 100]);
const shuffled = (list, random) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
/** One for every hour. The first is always a quiet one. */
export function makeNews(hours, random = Math.random) {
  const [big, small] = [shuffled(BIG, random), shuffled(QUIET, random)];
  return Array.from({ length: hours }, (_, i) => (i % 2 ? big[(i >> 1) % big.length] : small[(i >> 1) % small.length]));
}
