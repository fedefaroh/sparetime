// The eight things that grow on Windowsill. `days` is how long each takes from seed to full, `holds`
// how many days one watering lasts, and `back` how far picking sets it back, from 0 to 1. `stages`
// is what it looks like from each point on. `gifts` go round: who takes it, and what they say.
export const PLANTS = [
  {
    id: "cress", name: "Cress", line: "Up by tomorrow. The quickest thing there is.", days: 4, holds: 2, back: 0, pick: "Cut it", picked: "Cut, and into a sandwich. The pot has been sown again.", page: "A pinch of cress",
    stages: [[0, "Seeds, on wet paper."], [0.06, "They’ve split. White threads."], [0.3, "A green fuzz, leaning at the window."], [0.7, "Up and crowded."], [1, "Ready to cut."]],
    gifts: [["street-1", "Mr Renn has invented a loaf to go with it."], ["hill-1", "The whole school has seen it now. Some of it was eaten."], ["cottages-2", "Mr Perrin had it on toast, standing at the gate."]],
  },
  {
    id: "bean", name: "Runner bean", line: "Finds the cane by itself, and goes up it.", days: 11, holds: 3, back: 0.72, pick: "Pick the beans", picked: "Four beans, and more on the way.", page: "A bean flower",
    stages: [[0, "One bean, pushed in with a thumb."], [0.08, "A bent neck, coming up backwards."], [0.25, "Two leaves. It’s looking for the cane."], [0.45, "It has found the cane."], [0.75, "In flower, near the top."], [1, "Beans."]],
    gifts: [["cottages-4", "Mr Marsh has kept the best one back, in a tin."], ["farm-6", "The bees found it before Mr Barnes did."], ["cottages-3", "The baby holds the cane. Nobody can get it off the baby."]],
  },
  {
    id: "paperwhite", name: "Paperwhite", line: "A bulb. It does nothing, and then everything.", days: 14, holds: 4, back: 0.6, pick: "Press a flower", picked: "Pressed flat, and it still smells of January.", page: "Paperwhite",
    stages: [[0, "A bulb with its shoulders out."], [0.12, "A green tip."], [0.35, "Five straight leaves."], [0.65, "A stem, with something folded at the end."], [0.88, "The first one’s open."], [1, "All out. The whole room knows."]],
    gifts: [["street-5", "Rosa and Leo have it by the till. People come in to ask what the smell is."], ["hotel-2", "Miss Lund says good morning to it, in all five."], ["hill-2", "The Reverend has it on the harmonium, where the drip can reach it."]],
  },
  {
    id: "geranium", name: "Geranium", line: "Steady. Forgives everybody.", days: 16, holds: 4, back: 0.7, pick: "Press a flower", picked: "One head, pressed between Tuesday and Wednesday.", page: "Geranium",
    stages: [[0, "A cutting, stuck in and hoped for."], [0.1, "It’s taken. One new leaf."], [0.35, "Filling out."], [0.65, "A proper bush."], [0.85, "Buds, on long necks."], [1, "In flower."]],
    gifts: [["hotel-4", "Madame Faure sings to it. It has turned to face her."], ["cottages-5", "Mrs Finlay wrote to thank you the same afternoon."], ["street-4", "Mr Fenn has given it a trim. It didn’t need one."]],
  },
  {
    id: "fern", name: "Fern", line: "No flowers. Doesn’t see the point of them.", days: 18, holds: 3, back: 0.75, pick: "Press a frond", picked: "Flat as a map, and every bit as detailed.", page: "A frond",
    stages: [[0, "Brown dust, supposedly alive."], [0.1, "A small green fist."], [0.3, "Three fronds, one still curled."], [0.6, "Opening like a hand."], [1, "Spilling over the pot."]],
    gifts: [["cottages-1", "Miss Perry has put it in the bath, with the others."], ["hill-5", "Mr Vane keeps it by the old books. They’re about the same age, he says."], ["cottages-6", "Miss Dell thought it was wool, and was pleased either way."]],
  },
  {
    id: "sunflower", name: "Sunflower", line: "Much too big for a windowsill. It doesn’t know.", days: 21, holds: 3, back: 0.66, pick: "Press a petal", picked: "One petal, the length of a finger.", page: "A sunflower petal",
    stages: [[0, "A striped seed, pointed end down."], [0.07, "It’s up, with its hat still on."], [0.3, "Taller every time you look."], [0.6, "A thick stem, and leaves like hands."], [0.8, "A green knot at the top."], [1, "It’s open, and looking out."]],
    gifts: [["farm-6", "Mr Barnes put it by the hives. They’ve been late home ever since."], ["farm-1", "Mrs Harrow says the cows look at it."], ["street-3", "It wouldn’t fit in a pigeonhole. Mrs Holm walked it home."]],
  },
  {
    id: "moonflower", name: "Moonflower", line: "Opens after dark. Shut by breakfast.", days: 15, holds: 3, back: 0.7, pick: "Press a flower", picked: "Pressed, with the evening still in it.", page: "Moonflower",
    stages: [[0, "A seed, nicked and soaked overnight."], [0.1, "Two leaves, each with a notch."], [0.35, "Feeling its way up the hoop."], [0.65, "All the way round."], [0.85, "Long buds, rolled like umbrellas."], [1, "In flower, after dark."]],
    gifts: [["hill-4", "Dr Vance and the moonflower keep the same hours."], ["hill-6", "Mr Alder has it by the dials. It opens when he comes on."], ["street-1", "Mr Renn sees it at three every morning. Nobody else on the street believes him."]],
  },
  {
    id: "cactus", name: "Cactus", line: "Takes a month over it. Hardly ever thirsty.", days: 30, holds: 12, back: 0.85, pick: "Press the flower", picked: "The one flower, with its one day in it.", page: "The cactus flower",
    stages: [[0, "Sand, and a seed you can’t see."], [0.1, "A green pea."], [0.3, "It has its first prickles."], [0.6, "Round, and sure of itself."], [0.9, "A bump, on top."], [1, "One flower."]],
    gifts: [["hotel-1", "Mr Coles has it by the boiler, where it thinks it’s at home."], ["hotel-3", "The Colonel has pinned a medal on it. It didn’t mind."], ["farm-2", "Mr Harrow has pricked the other thumb."]],
  },
];
export const plantOf = (id) => PLANTS.find((plant) => plant.id === id) ?? null;
/** The words for how far along a plant is. */
export const stageOf = ({ stages }, along) => stages.findLast(([from]) => along >= from)[1];
