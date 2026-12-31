// Things to do with the person in Sparetime Chat. Each takes what's said and where the game is, and gives back what they say
// and where it is now (null once it's over), with the replies you could tap. No React.
export const GAMES = [
  ["twenty", "Twenty questions", "They think of something. You find out what."],
  ["riddles", "Riddles", "Three of them, with a clue if you want one."],
  ["truths", "True or false", "Five things that might be so."],
  ["chain", "Word chain", "Start with the letter the last word ended on."],
  ["hands", "Rock, paper, scissors", "First to three."],
  ["story", "Tell a story", "A line each, until it ends."],
  ["rather", "Would you rather", "Small choices, nothing serious."],
  ["breathe", "Breathe with me", "In while they rise, out while they settle."],
  ["good", "One good thing", "They’ll write it on a slip for you to keep."],
  ["minutes", "A spare ten minutes", "They’ll find you something to do."],
];
const upper = (text) => text[0].toUpperCase() + text.slice(1), count = (n) => (n === 1 ? "One question" : `${n} questions`);

// What each thing is, for the questions people ask. A word that isn't here is one they can't answer.
const ASKS = [
  ["alive", /\b(alive|living|live)\b/], ["animal", /\b(animal|creature|pet)\b/], ["person", /\b(person|human|somebody|someone)\b/], ["big", /\b(big|bigger|large|larger|huge|tall|taller|heavy)\b/], ["small", /\b(small|smaller|little|tiny|lighter than)\b/], ["hold", /\b(hold|hand|hands|carry|pick it up|pocket|lift|bag)\b/], ["kitchen", /\b(kitchen|cook|cooking)\b/], ["inside", /\b(inside|indoors|house|home|room)\b/],
  ["outside", /\b(outside|outdoors|garden|street|nature)\b/], ["metal", /\b(metal|iron|steel|silver)\b/], ["wood", /\b(wood|wooden)\b/], ["paper", /\bpaper\b/], ["glass", /\bglass\b/], ["electric", /\b(electric|electricity|plug|battery|batteries|power)\b/], ["noise", /\b(noise|sound|loud|hear|noisy)\b/], ["light", /\b(light|bright|glow|shine)\b/], ["hot", /\b(hot|warm|heat|burn)\b/], ["wet", /\b(water|wet|liquid|rain)\b/],
  ["eat", /\b(eat|food|edible|drink)\b/], ["old", /\b(old|older|ancient)\b/], ["wheels", /\bwheels?\b/], ["moves", /\b(move|moves|moving|travel|go anywhere)\b/], ["wear", /\b(wear|clothes|clothing)\b/], ["round", /\b(round|circle|circular)\b/], ["soft", /\b(soft|fluffy|squishy)\b/], ["fly", /\bfly|flies\b/], ["fun", /\b(toy|game|play|fun)\b/], ["everyday", /\b(every day|everyday|daily|often|common|use it|used|useful|tool)\b/], ["made", /\b(man.?made|made by people|manufactured|made)\b/],
];
const THINGS = [
  ["a kettle", /\bkettle\b/, "hold inside kitchen metal electric noise hot wet everyday made"], ["an umbrella", /\bumbrella\b/, "hold outside metal wet everyday made"], ["a lighthouse", /\blighthouse\b/, "big outside light old round made electric"], ["a clock", /\bclock\b/, "hold inside noise old round moves everyday made"],
  ["a cat", /\bcat\b/, "alive animal small hold inside outside noise moves soft"], ["a letter", /\bletter\b/, "small hold inside paper moves made old"], ["a bicycle", /\b(bicycle|bike)\b/, "outside metal moves wheels everyday made fun"], ["a candle", /\bcandle\b/, "small hold inside light hot round old made"],
  ["an apple", /\bapple\b/, "small hold inside outside kitchen eat round"], ["a piano", /\bpiano\b/, "big inside wood metal noise old made fun"], ["a pair of socks", /\bsocks?\b/, "small hold inside wear soft everyday made"], ["a kite", /\bkite\b/, "hold outside moves fly fun made paper"], ["an owl", /\bowl\b/, "alive animal outside noise moves fly soft"], ["a book", /\bbook\b/, "small hold inside paper old everyday made fun"], ["a train", /\btrain\b/, "big outside metal electric noise moves wheels everyday made"], ["a snowman", /\bsnowman\b/, "big outside wet round fun made"],
];
const STORIES = [
  ["It was the last train of the night, and there was one other person on it. Your line.", "They had a small wooden box on their knees, and it was humming. What next?", "The lights went out for one tunnel. When they came back, the box was open.", "And there it was, smaller than either of us expected. Go on.", "The train stopped at a station that isn’t on any map. The door slid open by itself.", "Someone on the platform had been waiting for that box for thirty years. They knew your name, too.", "And that’s where we’ll leave them, on the platform, with the box closed. I liked your parts best."],
  ["The lighthouse had been empty for years. Then, one night, the lamp came on. Your line.", "There was only one set of footprints on the sand, and they came out of the sea.", "The door wasn’t locked. Somebody had put the kettle on.", "On the table was a map with one island drawn in pencil. What did it say?", "The tide was coming in fast, and there was a boat with two seats.", "Halfway across, the lamp behind them blinked twice, like a goodbye.", "They found the island at dawn, right where the pencil said. The end, unless you know better."],
  ["Every shop on the street sold one thing, and the last one sold spare hours. Your line.", "The shopkeeper weighed one out on a little brass scale. It was warmer than you’d think.", "There was a rule about spending them, and it was written very small.", "Someone came in to give one back. Why?", "So the shopkeeper opened a drawer nobody had ever seen open.", "Inside was a whole afternoon, still in its paper, with a name on it.", "And they took the long way home, because now they could. That’s a good place to stop."],
];
const RATHER = [["have a cabin in the snow", "have a hut by the sea"], ["always be early", "never be in a hurry"], ["eat soup for a week", "eat toast for a week"], ["talk to birds", "read any map"], ["know how it ends", "forget it and see it fresh"], ["have the window seat", "have the whole row"], ["be great at one song", "be all right at every song"], ["always have a pen", "always have a snack"], ["visit the Moon once", "visit the seabed twice"], ["never lose a sock", "never lose a key"], ["have a talking dog", "have a cat that listens"], ["wake up at dawn", "stay up till two"]];
const RIDDLES = [
  ["What has hands, but can’t clap?", /\b(clock|watch)\b/, "a clock", "It’s probably on a wall near you."], ["What gets wetter the more it dries?", /\btowel\b/, "a towel", "You’d want one after a bath."], ["What has a neck, but no head?", /\bbottle\b/, "a bottle", "It might have a cork in it."], ["What can you catch, but never throw?", /\b(cold|flu)\b/, "a cold", "You’d want soup for it."], ["I’m tall when I’m young and short when I’m old. What am I?", /\b(candle|pencil)\b/, "a candle", "Mind your fingers, it’s hot at the top."],
  ["What has keys, but opens no doors?", /\b(piano|keyboard)\b/, "a piano", "It has pedals too."], ["What goes up and never comes down?", /\bage\b/, "your age", "You’ve got one more of it every birthday."], ["What’s full of holes, but still holds water?", /\bsponge\b/, "a sponge", "Look by the sink."], ["What has one eye, but can’t see?", /\b(needle|storm|hurricane)\b/, "a needle", "It goes with thread."], ["The more you take, the more you leave behind. What are they?", /\b(foot ?steps|steps|foot ?prints)\b/, "footsteps", "Think of a beach."],
  ["What has words, but never speaks?", /\b(book|letter)\b/, "a book", "There’s one on my table."], ["What can fill a room, but takes up no space?", /\b(light|sound|music)\b/, "light", "Press the lamp."],
];
const TRUTHS = [["A day on Venus is longer than its year.", true, "It turns very slowly, and backwards."], ["Bats are blind.", false, "They can see, and they use echoes on top."], ["A group of owls is called a parliament.", true, "They do look as if they’ve got opinions."], ["Goldfish forget everything after three seconds.", false, "They can remember things for months."], ["Bananas are berries.", true, "And strawberries aren’t, to a botanist."], ["You can see the Great Wall of China from the Moon.", false, "You can’t. It’s long, but far too narrow."], ["Octopuses have three hearts.", true, "Two are only for the gills."], ["Lightning never strikes the same place twice.", false, "Tall buildings get it many times a year."], ["Honey can last for thousands of years.", true, "They’ve found it in ancient tombs."], ["Bulls get angry when they see red.", false, "They can’t really see red. It’s the waving."], ["Scotland’s national animal is the unicorn.", true, "It’s been on the royal arms for centuries."], ["Penguins live at the North Pole.", false, "They’re nearly all south of the equator."], ["The Eiffel Tower grows a little in summer.", true, "The iron swells in the heat, by up to about 15 centimetres."], ["We only use a tenth of our brains.", false, "We use all of it, just not all at once."]];
const WORDS = { a: "apple anchor acorn", b: "bread bridge button", c: "candle cloud carpet", d: "door drum daisy", e: "engine elbow eagle", f: "forest feather flute", g: "garden ginger ghost", h: "honey hammer harbour", i: "island ink igloo", j: "jumper jigsaw jam", k: "kettle kite kitten", l: "lantern ladder lemon", m: "marble mitten moon", n: "needle night nest", o: "orchard onion otter", p: "pencil pillow piano", q: "quilt quarter queen", r: "river ribbon rabbit", s: "spoon saddle string", t: "teapot tunnel tiger", u: "umbrella uncle unicorn", v: "violin valley velvet", w: "window whistle walnut", x: "xylophone x-ray xenon", y: "yarn yacht yoghurt", z: "zebra zipper zigzag" };
const HANDS = ["rock", "paper", "scissors"];
const BUSY = { quiet: [["lamplight", "Lamplight. One dark house, lit by thinking"], ["windowsill", "Windowsill. Go and see what’s come up"], ["music-box", "Music Box. Pick a strip and turn the handle"], ["pixel-draw", "Pixel Draw. Something small, badly, on purpose"]], busy: [["falcon", "Falcon. Down the valley and back to the glove"], ["dice", "Dice. Five of them, and nobody watching"], ["mothlight", "Mothlight. One short flight, lamp to lamp"], ["tic-tac-toe", "Tic-Tac-Toe. Over before the bus comes"]] };
/** Something said that means they've had enough of it. */
export const STOPS = /\b(stop|give up|quit|enough|end (it|the game)|i give in|finish|done|no more|something else)\b/;
const rather = (at) => `Would you rather ${RATHER[at][0]}, or ${RATHER[at][1]}?`, either = (at) => RATHER[at].map((one) => upper(one.replace(/^(have|eat|be|visit) (?=\w+ \w+)/, "")));
const TF = ["True", "False"], HAND = ["Rock", "Paper", "Scissors"], CLUE = ["Give me a clue", "I give up"];

export function begin(id, turn, name = "") {
  if (id === "twenty") return { say: "I’ve thought of something. Ask me anything with a yes or a no in it.", game: { id, at: turn % THINGS.length, left: 20 }, chips: ["Is it alive?", "Can you hold it?", "Is it in the house?"] };
  if (id === "story") return { say: STORIES[turn % STORIES.length][0], game: { id, at: turn % STORIES.length, left: 1 } };
  if (id === "rather") { const at = turn % RATHER.length; return { say: rather(at), game: { id, at, left: 4 }, chips: either(at) }; }
  if (id === "riddles") { const at = (turn * 5) % RIDDLES.length; return { say: RIDDLES[at][0], game: { id, at, left: 3, seen: 0 }, chips: CLUE }; }
  if (id === "truths") { const at = (turn * 3) % TRUTHS.length; return { say: `${TRUTHS[at][0]} True or false?`, game: { id, at, left: 5, seen: 0 }, chips: TF }; }
  if (id === "chain") return { say: "One word at a time, and it has to start with the letter the last one ended on. I’ll go first: lantern.", game: { id, at: 13, left: 0 }, chips: ["That’s enough"] };
  if (id === "hands") return { say: "First to three. On your count, then: rock, paper or scissors?", mood: "grin", game: { id, at: 0, left: 0 }, chips: HAND };
  if (id === "breathe") return { say: "Watch my shoulders. In for four as I rise, and out for six as I settle. Do that a few times, and say when.", mood: "small", game: { id, at: 0, left: 0 }, chips: ["That’s better"] };
  if (id === "good") return { say: `Tell me one good thing from today${name ? `, ${name}` : ""}. Small ones count the most.`, game: { id, at: 0, left: 0 } };
  return { say: "Ten minutes is plenty. Do you want something quiet, or something quick?", game: { id: "minutes", at: turn % 4, left: 0 }, chips: ["Something quiet", "Something quick"] };
}

/** `text` is what was said, in small letters. `lines` is the talk so far, and `chance` runs from 0 up to 1. */
export function play(game, text, { lines = [], chance = 0, said = text } = {}) {
  const { id, at, left, seen = 0 } = game, over = STOPS.test(text);
  if (id === "twenty") {
    const [name, guess, is] = THINGS[at], chips = left > 15 ? ["Is it big?", "Is it made of metal?", "Does it make a noise?"] : ["I give up"];
    if (guess.test(text)) return { say: `${upper(name)}. Got it, with ${left - 1} to spare.`, mood: "wow", game: null, chips: ["Another one", "Something else"] };
    if (over) return { say: `It was ${name}. You were closer than you think.`, game: null, chips: ["Another one", "Something else"] };
    const asked = ASKS.find(([, words]) => words.test(text)), now = left - 1, wrong = THINGS.some((one) => one[1].test(text)) || (!asked && /\bis it (a|an|the|your|my|some) \w+/.test(text));
    if (wrong && now > 0) return { say: `Not that. ${count(now)} left.`, game: { id, at, left: now }, chips: ["I give up"] };
    if (!asked && !wrong) return { say: "I can’t do that one with a yes or a no. Try how big it is, what it’s made of, or where you’d find it.", mood: "small", game, chips };
    if (now === 0) return { say: `That was twenty. It was ${name}.`, game: null, chips: ["Another one", "Something else"] };
    return { say: `${is.split(" ").includes(asked[0]) ? "Yes" : "No"}. ${count(now)} left.`, game: { id, at, left: now }, chips };
  }
  if (id === "story") { const story = STORIES[at % STORIES.length]; return over || left >= story.length - 1 ? { say: story.at(-1), mood: "grin", game: null, chips: ["Another story", "Something else"] } : { say: story[left], game: { id, at, left: left + 1 }, chips: ["End it there"] }; }
  if (id === "rather") {
    if (over || left <= 1) return { say: "That’s enough hard decisions for one sitting.", game: null };
    const picked = RATHER[at].findIndex((one) => one.split(" ").some((word) => word.length > 3 && new RegExp(`\\b${word.replace(/\W/g, "")}`).test(text))), next = (at + 1) % RATHER.length;
    return { say: `${picked < 0 ? "Fair." : picked === left % 2 ? "Same here." : "Fair. I’d have gone the other way."} ${rather(next)}`, game: { id, at: next, left: left - 1 }, chips: either(next) };
  }
  if (id === "riddles") {
    const [, answer, name, clue] = RIDDLES[at], on = (first, mood) => { if (left <= 1) return { say: `${first} That’s the three.`, mood, game: null, chips: ["More riddles", "Something else"] }; const next = (at + 1) % RIDDLES.length; return { say: `${first} Next: ${RIDDLES[next][0]}`, mood, game: { id, at: next, left: left - 1, seen: 0 }, chips: CLUE }; };
    if (answer.test(text)) return on("That’s it.", "grin"); if (/\b(give up|don.?t know|no idea|tell me|what is it|idk)\b/.test(text)) return on(`It was ${name}.`); if (over) return { say: `It was ${name}. We’ll leave it there.`, game: null };
    return /\b(clue|hint|help)\b/.test(text) ? { say: clue, game: { ...game, seen: 1 }, chips: ["I give up"] } : { say: seen ? "Not that. One more go?" : "Not that. Do you want a clue?", mood: "small", game: { ...game, seen: 1 }, chips: CLUE };
  }
  if (id === "truths") {
    const [, is, why] = TRUTHS[at], yes = /\b(true|yes|right|yep|yeah|t)\b/.test(text), no = /\b(false|no|wrong|nope|f)\b/.test(text); if (over && !yes && !no) return { say: `It’s ${is ? "true" : "false"}. We’ll stop there.`, game: null };
    if (yes === no) return { say: "True or false? You can guess.", game, chips: TF }; const right = yes === is, got = seen + (right ? 1 : 0);
    if (left <= 1) return { say: `${right ? "Right." : `No, it’s ${is ? "true" : "false"}.`} ${why.split(". ")[0].replace(/\.$/, "")}. That’s ${got} out of five.`, mood: got > 2 ? "grin" : "smile", game: null, chips: ["Five more", "Something else"] }; const next = (at + 1) % TRUTHS.length; return { say: `${right ? "Right." : `No, it’s ${is ? "true" : "false"}.`} ${why.split(". ")[0].replace(/\.$/, "")}. Next, true or false: ${TRUTHS[next][0][0].toLowerCase() === "a" || /^(The|You|We)\b/.test(TRUTHS[next][0]) ? TRUTHS[next][0][0].toLowerCase() + TRUTHS[next][0].slice(1) : TRUTHS[next][0]}`.replace(/\.$/, "?"), mood: right ? "grin" : "smile", game: { id, at: next, left: left - 1, seen: got }, chips: TF };
  }
  if (id === "chain") {
    if (over) return { say: `${left ? `That’s ${left} ${left === 1 ? "word" : "words"} of yours` : "Another time, then"}. The dictionary’s safe for now.`, game: null };
    const word = /^(?:(?:um|er|ok|is it|how about|a|an|the) )*([a-z][a-z-]+)[.!?]*$/.exec(text)?.[1], letter = String.fromCharCode(97 + at), used = new Set(lines.slice(-60).flatMap((one) => one.text.toLowerCase().match(/[a-z][a-z-]+/g) ?? []));
    if (!word) return { say: `Just one word, starting with ${letter.toUpperCase()}.`, mood: "small", game, chips: ["That’s enough"] }; if (word[0] !== letter) return { say: `It has to start with ${letter.toUpperCase()}.`, mood: "small", game, chips: ["That’s enough"] }; if (used.has(word)) return { say: `We’ve had that one. Another ${letter.toUpperCase()}?`, mood: "small", game, chips: ["That’s enough"] };
    const mine = WORDS[word.at(-1)]?.split(" ").find((one) => !used.has(one) && one !== word); if (!mine) return { say: `I’ve run out of words for ${word.at(-1).toUpperCase()}. You win, with ${left + 1}.`, mood: "wow", game: null };
    return { say: `${upper(mine)}.`, game: { id, at: mine.at(-1).charCodeAt(0) - 97, left: Math.min(99, left + 1) }, chips: ["That’s enough"] };
  }
  if (id === "hands") {
    const yours = HANDS.findIndex((one) => text.includes(one.replace(/s$/, ""))); if (over && yours < 0) return { say: `${at} to you, ${left} to me. Good place to stop.`, game: null }; if (yours < 0) return { say: "Rock, paper or scissors?", game, chips: HAND };
    const mine = Math.floor(chance * 3), won = (yours - mine + 3) % 3, now = [at + (won === 1 ? 1 : 0), left + (won === 2 ? 1 : 0)], first = `${upper(HANDS[mine])}.`;
    if (now[0] === 3 || now[1] === 3) return { say: `${first} That’s ${now[0]}–${now[1]}, and ${now[0] === 3 ? "you’ve got me" : "that’s mine"}.`, mood: now[0] === 3 ? "wow" : "wink", game: null, chips: ["Again", "Something else"] };
    return { say: `${first} ${won === 0 ? "Same as you" : won === 1 ? "Yours" : "Mine"}, ${won === 0 ? "so still" : "so"} ${now[0]}–${now[1]}.`, mood: won === 2 ? "wink" : "grin", game: { id, at: now[0], left: now[1] }, chips: HAND };
  }
  if (id === "breathe") return { say: "Good. That’s there whenever you want it.", mood: "small", game: null };
  if (id === "good") return over || /^(no|nothing|none|idk|i don.?t know)\b/.test(text) ? { say: "That’s all right. Some days don’t have one yet.", mood: "kind", game: null } : { say: "That’s worth keeping. I’ve put it on a slip for you.", mood: "grin", slip: { title: "One good thing", lines: [said] }, game: null };
  if (over) return { say: "Nothing at all is a good choice too.", game: null };
  const list = BUSY[/\b(quick|fast|busy|loud|second)\b/.test(text) ? "busy" : "quiet"], [open, words] = list[at % list.length];
  return { say: `${words}. It’ll keep if you’re called away.`, open, game: null };
}
