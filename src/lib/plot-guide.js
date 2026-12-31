// How Plot's played, in chapters, and what there is to do, one thing after another. No drawing, no React.
import { MAST, TOWN } from "./plot-country.js";
import { ITEMS } from "./plot-items.js";
import { M, MATS } from "./plot-land.js";
import { nearBench } from "./plot-rules.js";

const got = (w, id, n = 1) => (w.have[id] ?? 0) >= n;
const anyOf = (w, tool, least) => Object.values(ITEMS).some((m) => m.tool === tool && m.grade >= least && got(w, m.id));
/** A goal: when it's from, its picture, its name, how to do it (with thumbs as well, where that's different), and whether it's done. */
const goal = (part, id, title, how, done, thumbs = how) => ({ part, id, title, how, thumbs, done });

// The land goes on past the field, and these are for whoever wants to see how far.
const near = (w, [x, z], far) => Math.hypot(w.x - x, w.z - z) < far;
const FURTHER = [
  goal("Further off", "gravel", "Follow the road to the town", "It starts where the gate was and goes south-west. The map shows it, and the doors are open.", (w) => near(w, TOWN, 62)),
  goal("Further off", "ladder", "Climb the mast", "It’s on the hills to the north. There’s a ladder all the way up it.", (w) => near(w, MAST, 5) && w.y > 80),
];
// Never put one in the middle, or change what one means: how far you've got is saved as a number. A new one goes on the end.
const QUIET = [
  goal("To begin with", "turf", "Look round your plot", "There’s a cottage ahead, a pond on the right, and a hill at the far end. It’s all yours, and so is everything past it.", (w) => w.stride > 5),
  goal("To begin with", "earth", "Dig something up", "Hold click on anything. Whatever comes up goes in your pockets.", (w) => w.count.dug > 1, "Hold Dig. Whatever comes up goes in your pockets."),
  goal("To begin with", "walling", "Put something down", "Right-click lays what’s in your hand. 1 to 9 picks what that is.", (w) => w.count.laid > 1, "Lay puts down what’s in your hand. Press something in the row to hold it."),
  goal("To begin with", "boards", "Cut a block to a shape", "Q makes it a half, a step, a slope, a post or a thin wall, and R turns it.", (w, did) => did.has("shape"), "Shape makes it a half, a step, a slope, a post or a thin wall, and Turn turns it."),
  goal("To begin with", "glass", "Take something back", "Z undoes the last thing you did, as many times as you like.", (w, did) => did.has("undo"), "Undo takes back the last thing you did, as many times as you like."),
  goal("To begin with", "chest", "Open your pockets", "Everything you’ve picked up is there, and what can be made from it.", (w, did) => did.has("pockets")),
  goal("When you like", "slate", "Decide about the cottage", "It has no roof. Finish it, take it down for the stone, or leave it as it is.", (w) => w.count.laid > 14),
  goal("When you like", "acorn", "Plant something", "Acorns, cones, seed and bulbs all grow. Lay one on turf or earth.", (w) => w.growing.size > 0),
  goal("When you like", "bell", "Find something old", "There are things in the ground from before you came. The robin knows where.", (w) => Object.keys(w.have).some((id) => got(w, id) && MATS[M[id]]?.thing)),
  ...FURTHER,
];
const SURVIVE = [
  goal("The first day", "turf", "Get your bearings", "You’re where the gate was. There’s a cottage ahead, with no roof on it.", (w) => w.stride > 5),
  goal("The first day", "log", "Cut down a tree", "Hold click on the trunk until it comes away. The rest comes down after it.", (w) => got(w, "log") || got(w, "boards"), "Hold Dig on the trunk until it comes away. The rest comes down after it."),
  goal("The first day", "bench", "Make a workbench", "Open your pockets. A log makes four boards, and four boards make a workbench.", (w) => got(w, "bench") || nearBench(w)),
  goal("The first day", "bench", "Put it down and use it", "Hold it and right-click the ground. Then right-click the bench to see what it makes.", (w, did) => nearBench(w) && did.has("bench"), "Hold it and press Use. Then Use the bench to see what it makes."),
  goal("The first day", "wood-pick", "Make a wooden pick", "Two boards make sticks. Three boards and two sticks make the pick.", (w) => anyOf(w, "pick", 1)),
  goal("The first day", "stone", "Get some stone", "Dig down under the grass, or go into the side of a cave.", (w) => got(w, "stone")),
  goal("The first night", "torch", "Make torches", "Coal and a stick make four. Coal’s the black in the rock.", (w) => got(w, "torch") || got(w, "coal", 4)),
  goal("The first night", "door", "See the morning", "Things come out after dark. Be indoors by eight with a light on, or shut yourself in a hole.", (w) => w.day > 0),
  goal("The first night", "bed", "Sleep in a bed of your own", "Three wool and three boards. You’ll wake up there from now on.", (w) => Boolean(w.home)),
  goal("Underground", "iron", "Smelt some iron", "It’s lower down, in pale lumps. It takes a stone pick to get it and a furnace to smelt it.", (w) => got(w, "iron")),
  goal("Underground", "moon", "Find moonstone", "It shines, at the very bottom. It takes an iron pick.", (w) => got(w, "moon")),
  goal("Underground", "heart", "Open the shut door", "There’s a hall down there, and something asleep in it. Eat, and wear what you’ve got.", (w) => w.beaten.includes("stoneman")),
  goal("Underground", "keeper", "Light a Keeper’s light", "A stone heart, two moonstone and four glass. While it’s lit, nothing comes out at night.", (w) => w.kept),
  ...FURTHER,
];
const CREATE = [
  goal("To begin with", "feather", "Fly", "Press Space twice. Space goes up and C comes down.", (w) => w.fly, "Press Jump twice. Jump goes up and Down comes down."),
  goal("To begin with", "chest", "Choose something to build with", "Your pockets have everything there is. Press a thing to hold it.", (w, did) => did.has("pockets")),
  goal("To begin with", "boards", "Cut a block to a shape", QUIET[3].how, (w, did) => did.has("shape"), QUIET[3].thumbs),
  goal("To begin with", "glass", "Take something back", QUIET[4].how, (w, did) => did.has("undo"), QUIET[4].thumbs),
  goal("When you like", "whitewash", "Build something big", "A hundred blocks or so is a small house.", (w) => w.count.laid > 99),
  ...FURTHER,
];
export const goalsOf = (mode) => ({ quiet: QUIET, survive: SURVIVE, create: CREATE })[mode];

// --- the guide. A chapter's made of `keys` (what to press, and what it does), `facts` (a picture and what's so), and `beasts`.
const key = (codes, does) => ({ codes, does });
const fact = (id, title, text) => ({ id, title, text });
const LOOK = key(["Mouse"], "Look round");
const moving = (mode, thumbs) => ({
  name: "Moving",
  keys: thumbs ? [
    key(["Left thumb"], "Walk. Push further to run."), key(["The picture"], "Drag it to look round"), key(["Jump"], mode === "create" ? "Jump. Twice, and you fly." : "Jump, or swim up"), key([mode === "create" ? "Down" : "Careful"], mode === "create" ? "Come down while you’re flying, or tread carefully on the ground" : "Tread carefully: you can’t walk off an edge"),
  ] : [
    key(["W", "A", "S", "D"], "Walk"), LOOK, key(["Space"], mode === "create" ? "Jump. Twice, and you fly." : "Jump, or swim up"), key(["Shift"], "Run"), key(["C"], mode === "create" ? "Come down while you’re flying, or tread carefully on the ground" : "Tread carefully: you can’t walk off an edge"),
  ],
  facts: [fact("gravel", "There’s no edge", "The field’s only where you start. Hills, woods, lakes, farms, a town and a mast go on all round it, and you can dig and build anywhere."), fact("slate", "Finding your way back", "Once you’re out of sight of the cottage, it’s on the compass. The map shows as far as the town and the mast.")],
  more: thumbs ? null : { title: "Without a mouse", keys: [key(["←", "↑", "↓", "→"], "Look round"), key(["Enter"], "Does what a click does"), key(["V"], "Does what a right-click does"), key(["F"], "Opens whatever you’re looking at")] },
});
const building = (mode, thumbs) => ({
  name: "Building",
  keys: thumbs ? [
    key(["Dig"], mode === "create" ? "Take a thing away" : "Hold it to dig. Slide off it to look round while you do."), key([mode === "quiet" ? "Lay" : "Use"], "Put down what’s in your hand"), key(["The row"], "Press something to hold it"), key(["Shape"], "Half, step, slope, post or thin wall"), key(["Turn"], "Turn it round"), ...(mode === "survive" ? [key(["Drop"], "Let go of one")] : [key(["Undo"], "Take back the last thing you did")]),
  ] : [
    key(["Click"], mode === "create" ? "Take a thing away" : "Hold to dig"), key(["Right-click"], "Put down what’s in your hand"), key(["1", "–", "9"], "Hold something else, or turn the wheel"), key(["Q"], "Half, step, slope, post or thin wall"), key(["R"], "Turn it round"), ...(mode === "survive" ? [key(["G"], "Drop one")] : [key(["Z"], "Take back the last thing you did")]),
  ],
  facts: [
    fact("lamp", "Light", mode === "quiet" ? "Lamps light up what’s round them." : "Lamps and torches light up what’s round them."), fact("slate", "Roofs", "Slopes make a roof. Rain stops at it."), fact("water", "Water", "It finds its own level. Dig beside the pond and it follows you."),
  ],
});
const GROWING = {
  name: "Growing",
  facts: [
    fact("acorn", "Trees", "Cut one at the bottom and it all comes down. Plant an acorn or a cone and there’ll be another."), fact("barley", "Barley and bulbs", "Lay them on turf or earth. They come up over a day or two, and sooner in the rain."), fact("daisies", "Waiting", "Things go on growing while you wait for morning or evening, and nothing dies."), fact("bell", "What’s in the ground", "There are things from before you came. When the robin keeps pecking at one place, dig there."),
  ],
};
const guides = {
  quiet: (t) => [moving("quiet", t), building("quiet", t), {
    name: "Making", keys: [key([t ? "Pockets" : "E"], "Open your pockets")],
    facts: [fact("walling", "What you can make", "It’s on the right of your pockets, with what each thing takes. Press one to make it."), fact("log", "Boards and more", "Most things start as a log or a stone.")],
  }, GROWING],
  survive: (t) => [moving("survive", t), building("survive", t), {
    name: "Making", keys: [key([t ? "Pockets" : "E"], "Open your pockets"), key([t ? "Use" : "F"], "Open a bench, a furnace, a chest or a door"), key([t ? "Tool" : "X"], "Hold the best tool you’ve got for what’s in front of you")],
    facts: [fact("bench", "Workbench", "Four boards. Stand near it to make tools, armor and anything bigger."), fact("wood-pick", "The right tool", "An axe for wood, a spade for earth, a pick for rock and a sword for a fight. They wear out."), fact("furnace", "Furnace", "Eight stone. It smelts ore, bakes clay and cooks food, and it burns coal or wood."), fact("chest", "Chest", "Eight boards. What’s in it is safe if you go down.")],
  }, {
    name: "Staying alive",
    facts: [fact("bread", "Eat, and you mend", "Barley, berries, apples, mushrooms, fish and meat. Hold it and right-click. Cooked is better.".replace("right-click", t ? "press Use" : "right-click")), fact("torch", "Light", "Nothing comes out where it’s light. Put a torch in every room and down every tunnel."), fact("bed", "Bed", "Sleep through the night, and wake up there if you go down."), fact("iron-body", "Armor", "Hide, iron or moonstone. Press it in your pockets to put it on."), fact("chest", "If you go down", "What you were carrying stays where it fell, marked on the map. Nothing you’ve built is touched.")],
  }, {
    name: "Underground",
    facts: [fact("coalore", "Coal", "Near the top. Any pick will do."), fact("ironore", "Iron", "Lower down. It takes a stone pick, and a furnace to smelt it."), fact("moonore", "Moonstone", "At the very bottom, and it shines. It takes an iron pick."), fact("ember", "Hot rock", "It glows, and it burns to stand on."), fact("keg", "Powder", "From puffballs. A keg takes a piece out of the ground, and out of you.")],
  }, { name: "Monsters", keys: [key([t ? "Dig" : "Click"], "Hit it. Harder on the way down from a jump."), key([t ? "Use" : "Right-click"], "Guard with a sword, or draw a bow and let go")], beasts: MONSTERS }, { name: "Animals", beasts: ANIMALS, facts: [GROWING.facts[0], GROWING.facts[1]] }],
  create: (t) => [moving("create", t), building("create", t), {
    name: "Everything", keys: [key([t ? "Pockets" : "E"], "Everything there is"), key([t ? "Use" : "F"], "Open a door or a chest, or light a keg")],
    facts: [fact("moon", "Nothing runs out", "Press a thing to hold it, and it stays in your row."), fact("stone", "The same ground", "It’s Survival’s ground, with the caves, the old mine and the hall under it."), fact("keg", "Powder keg", "Light it, and stand back or don’t. What it takes away can’t be undone.")],
  }, GROWING, { name: "Animals", beasts: ANIMALS }],
};
const MONSTERS = [
  { id: "straw", text: "Slow, and never alone. The sun does for it." }, { id: "crawler", text: "Quick, low, and climbs walls. A roof stops it. Leaves you be in daylight." }, { id: "slinger", text: "Keeps its distance and throws stones. Get behind something, then get close." },
  { id: "puff", text: "Swells up and goes off beside you. Back away, or hit it first." }, { id: "stoneman", text: "Asleep behind the shut door, at the bottom. Keep moving, and stay out of its reach." },
];
const ANIMALS = [
  { id: "sheep", text: "Shear it for wool, and it grows back. Follows barley." }, { id: "hen", text: "Feathers for arrows, and eggs now and then." }, { id: "pig", text: "Meat. Follows apples, mushrooms and berries." }, { id: "cow", text: "Meat, and hide to wear. Follows barley. Feed two of anything and there’ll be a young one." },
];
export const guideOf = (mode, thumbs) => guides[mode](thumbs);
