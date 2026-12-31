// Things to do with the person in Sparetime Chat. Each takes what's said and where the game is, and gives back what they say
// and where it is now (null once it's over). No React.
export const GAMES = [
  ["twenty", "Twenty questions", "They think of something. You find out what."],
  ["story", "Tell a story", "A line each, until it ends."],
  ["rather", "Would you rather", "Small choices, nothing serious."],
  ["minutes", "A spare ten minutes", "They’ll find you something to do."],
];

// What each thing is, for the questions people ask. A word that isn't here is one they can't answer.
const ASKS = [
  ["alive", /\b(alive|living|live)\b/], ["animal", /\banimal|creature|pet\b/], ["big", /\b(big|bigger|large|huge|tall)\b/], ["small", /\b(small|smaller|little|tiny)\b/], ["hold", /\b(hold|hand|carry|pick it up|pocket|lift)\b/], ["inside", /\b(inside|indoors|house|home|room)\b/], ["kitchen", /\bkitchen|cook\b/],
  ["outside", /\b(outside|outdoors|garden|street)\b/], ["metal", /\b(metal|iron|steel|silver)\b/], ["wood", /\b(wood|wooden)\b/], ["paper", /\bpaper\b/], ["electric", /\b(electric|electricity|plug|battery|power)\b/], ["noise", /\b(noise|sound|loud|hear|noisy)\b/], ["light", /\b(light|bright|glow|shine)\b/], ["wet", /\b(water|wet|liquid|hot)\b/],
  ["eat", /\b(eat|food|edible|drink)\b/], ["old", /\b(old|older|ancient)\b/], ["moves", /\b(move|moves|wheels|travel)\b/], ["wear", /\b(wear|clothes|clothing)\b/], ["round", /\b(round|circle)\b/], ["everyday", /\b(every day|everyday|daily|often|common|use it|used)\b/],
];
const THINGS = [
  ["a kettle", /\bkettle\b/, "hold inside kitchen metal electric noise wet everyday"], ["an umbrella", /\bumbrella\b/, "hold outside metal wet"], ["a lighthouse", /\blighthouse\b/, "big outside light old round"], ["a clock", /\bclock\b/, "hold inside noise old round moves everyday"],
  ["a cat", /\bcat\b/, "alive animal small hold inside outside noise moves"], ["a letter", /\bletter\b/, "small hold inside paper moves"], ["a bicycle", /\b(bicycle|bike)\b/, "outside metal moves everyday"], ["a candle", /\bcandle\b/, "small hold inside light round old wet"],
];
const STORY = [
  "It was the last train of the night, and there was one other person on it. Your line.",
  "They had a small wooden box on their knees, and it was humming. What next?",
  "The lights went out for one tunnel. When they came back, the box was open.",
  "And there it was, smaller than either of us expected. Go on.",
  "The train stopped at a station that isn’t on any map. The door slid open by itself.",
  "Someone on the platform had been waiting for that box for thirty years. They knew your name, too.",
];
const RATHER = [["a cabin in the snow", "a hut by the sea"], ["always early", "never in a hurry"], ["soup for a week", "toast for a week"], ["talk to birds", "read any map"], ["know how it ends", "forget it and see it fresh"], ["the window seat", "the whole row"]];
const BUSY = { quiet: [["lamplight", "Lamplight. One dark house, lit by thinking"], ["windowsill", "Windowsill. Go and see what’s come up"], ["music-box", "Music Box. Pick a strip and turn the handle"], ["pixel-draw", "Pixel Draw. Something small, badly, on purpose"]], busy: [["falcon", "Falcon. Down the valley and back to the glove"], ["dice", "Dice. Five of them, and nobody watching"], ["night-drive", "Night Drive. Once round the hill"], ["tic-tac-toe", "Tic-Tac-Toe. Over before the bus comes"]] };
const STOPS = /\b(stop|give up|quit|enough|end (it|the game)|i give in)\b/;

export function begin(id, turn) {
  if (id === "twenty") return { say: "I’ve thought of something. Ask me anything with a yes or a no in it.", game: { id, at: turn % THINGS.length, left: 20 } };
  if (id === "story") return { say: STORY[0], game: { id, at: 1, left: 0 } };
  if (id === "rather") { const at = turn % RATHER.length; return { say: `Would you rather have ${RATHER[at][0]}, or ${RATHER[at][1]}?`.replace("have always", "be always").replace("have talk", "talk").replace("have know", "know"), game: { id, at, left: 3 } }; }
  return { say: "Ten minutes is plenty. Do you want something quiet, or something quick?", game: { id: "minutes", at: turn % 4, left: 0 } };
}

export function play(game, text) {
  const { id, at, left } = game, over = STOPS.test(text);
  if (id === "twenty") {
    const [name, guess, is] = THINGS[at];
    if (over) return { say: `It was ${name}. You were closer than you think.`, game: null };
    if (guess.test(text)) return { say: `${name[0].toUpperCase()}${name.slice(1)}. Got it, with ${left - 1} to spare.`, mood: "grin", game: null };
    const asked = ASKS.find(([, words]) => words.test(text)), now = left - 1, wrong = THINGS.some((one) => one[1].test(text)) || (!asked && /\bis it (a|an|the|your|my) \w+/.test(text));
    if (wrong && now > 0) return { say: `Not that. ${now === 1 ? "One question" : `${now} questions`} left.`, game: { id, at, left: now } };
    if (!asked && !wrong) return { say: "I can’t do that one with a yes or a no. Try asking how big it is, or where you’d find it.", mood: "small", game };
    if (now === 0) return { say: `That was twenty. It was ${name}.`, game: null };
    return { say: `${is.split(" ").includes(asked[0]) ? "Yes" : "No"}. ${now === 1 ? "One question" : `${now} questions`} left.`, game: { id, at, left: now } };
  }
  if (id === "story") return over || at >= STORY.length ? { say: "And that’s where we’ll leave them, on the platform, with the box closed. I liked your parts best.", mood: "grin", game: null } : { say: STORY[at], game: { id, at: at + 1, left } };
  if (id === "rather") {
    if (over || left <= 1) return { say: "That’s enough hard decisions for one sitting. I’d have said the same.", game: null };
    const next = (at + 1) % RATHER.length, [a, b] = RATHER[next]; return { say: `Fair. I’d have gone the other way. Now: ${a}, or ${b}?`, game: { id, at: next, left: left - 1 } };
  }
  if (over) return { say: "Nothing at all is a good choice too.", game: null };
  const list = BUSY[/\b(quick|fast|busy|loud|second)\b/.test(text) ? "busy" : "quiet"], [open, words] = list[at % list.length];
  return { say: `${words}. It’ll keep if you’re called away.`, open, game: null };
}
