// Who lives in the valley's thirty houses: the same houses that Lamplight lights. Night Post shows
// all of this, so nothing needed to place a letter is ever hidden. No React.
import { HOUSES } from "./lamplight-houses.js";

/** Each house: who the post is for, and facts as [tag, words that follow "someone there"].
 *  A fact that a letter changes also has the night it changed, and what is true after it. */
const PEOPLE = {
  "cottages-1": ["Miss Ada Perry", ["taught", "taught at the school for forty years"], ["ferns", "grows ferns in the bath"], ["cat", "has a cat"]],
  "cottages-2": ["Mr Tom Perrin", ["keys", "looks after spare keys"], ["stick", "walks with a stick"], ["alone", "has never married"]],
  "cottages-3": ["Joan and Bill Marsh", ["baby", "has a new baby"], ["flood", "is flooded every spring"], ["accordion", "plays the accordion"]],
  "cottages-4": ["Mr Eli Marsh", ["seeds", "saves seeds in old tins"], ["brother", "isn’t speaking to a brother", 6, "has a chair at a brother’s table"], ["cat", "has a cat"]],
  "cottages-5": ["Mrs Dora Finlay", ["sailor", "has a son at sea"], ["piano", "has a piano"], ["prompt", "answers every letter the day it comes"]],
  "cottages-6": ["Miss Una Dell", ["loom", "works a loom"], ["glasses", "wears very thick glasses"]],
  "street-1": ["Mr Otto Renn", ["early", "is up at three every morning"], ["cake", "bakes every cake in the valley"], ["twins", "has twin girls"]],
  "street-2": ["Mrs Vera Tull", ["clocks", "mends clocks"], ["glasses", "wears very thick glasses"], ["late", "has never once been late"]],
  "street-3": ["Mrs Ines Holm", ["stamps", "collects stamps"], ["bicycle", "goes everywhere by bicycle"]],
  "street-4": ["Mr Sid Fenn", ["hair", "cuts hair"], ["sings", "sings at work"], ["cat", "has a cat"]],
  "street-5": ["Rosa and Leo Bright", ["tea", "brews the tea"], ["lost", "keeps a box of lost gloves"]],
  "street-6": ["Miss Clare Tulloch", ["crossword", "does the crossword in ink"], ["quiet", "asks for quiet"]],
  "farm-1": ["Mrs Nell Harrow", ["cows", "milks forty cows"], ["cheese", "wins prizes for cheese"], ["son", "has a son at the forge"]],
  "farm-2": ["Mr Jack Harrow", ["iron", "works iron"], ["burned", "burns a thumb most weeks"]],
  "farm-3": ["Mr Amos Reed", ["flour", "grinds flour"], ["bus", "lives by the number four bus stop"]],
  "farm-4": ["Captain Wen Reed", ["boats", "mends boats"], ["parrot", "has a parrot"]],
  "farm-5": ["Mrs Peg Orchard", ["dance", "holds the Friday dance"], ["accordion", "plays the accordion"]],
  "farm-6": ["Mr Hal Barnes", ["bees", "keeps bees"], ["apples", "grows apples"], ["deaf", "never hears the door"]],
  "hill-1": ["Mr Ivor Penn", ["school", "teaches the whole school"], ["piano", "has a piano"]],
  "hill-2": ["Reverend Ruth Ames", ["harmonium", "plays the harmonium"], ["roof", "has a roof that leaks"]],
  "hill-3": ["Dr Ida Ames", ["medicine", "gives out the medicine"], ["bicycle", "goes everywhere by bicycle"]],
  "hill-4": ["Dr Noor Vance", ["stars", "watches the stars"], ["sleeps", "sleeps all day"]],
  "hill-5": ["Mr Felix Vane", ["books", "looks after the old books"], ["typewriter", "has a typewriter with no letter Q"], ["roof", "has a roof that leaks"]],
  "hill-6": ["Mr Gus Alder", ["mast", "climbs the mast"], ["noon", "is still asked about the missing noon"], ["sleeps", "sleeps all day"]],
  "hotel-1": ["Mr Bram Coles", ["boiler", "looks after the boiler"], ["cat", "has a cat"]],
  "hotel-2": ["Miss Greta Lund", ["desk", "runs the front desk"], ["languages", "speaks five languages"], ["keys", "looks after spare keys"]],
  "hotel-3": ["Colonel Hugh Lunn", ["medals", "wears medals to breakfast"], ["stick", "walks with a stick"], ["deaf", "never hears the door"]],
  "hotel-4": ["Madame Odile Faure", ["sings", "sings with the window open"], ["hats", "has thirty hats"], ["piano", "has a piano"]],
  "hotel-5": ["Nora and Sam Lake", ["married", "was married on Saturday"], ["dance", "met at a Friday dance"]],
  "hotel-6": ["Mr Theo Lake", ["paints", "paints pictures"], ["rent", "is behind with the rent"], ["cat", "has a cat"]],
};

export const HOLES = HOUSES.map(({ id, name, place }) => ({ id, name, place, who: PEOPLE[id][0], facts: PEOPLE[id].slice(1) }));
export const holeOf = (id) => HOLES.find((hole) => hole.id === id);
/** "Taught at the school for forty years. Has a cat.", as it stands on a night. */
export const aboutHole = ({ facts }, night) => facts.map(([, words, until, after]) => (night > until ? after : words)).map((words) => `${words[0].toUpperCase()}${words.slice(1)}.`).join(" ");
