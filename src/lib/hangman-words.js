// Hangman's words, in boxes of twenty-four. Each is "word: clue". How hard a word is gets
// worked out from its letters (hangman-logic.js), so a box needs no levels written in it.
const box = (id, name, text) => ({
  id,
  name,
  words: text.trim().split("\n").map((line) => {
    const at = line.indexOf(": ");
    return { word: line.slice(0, at).trim(), clue: line.slice(at + 2) };
  }),
});

export const BOXES = [
  box("kitchen", "The kitchen", `
kettle: It tells you when it’s ready.
ladle: How soup gets from here to there.
whisk: Puts air into things, quickly.
colander: A bowl that has given up on water.
saucer: What a cup sits on.
thyme: An herb you never seem to have enough of, going by the sound.
yolk: The yellow middle.
jam: What becomes of too many plums.
pickle: Patience, in vinegar.
gravy: Goes on last, and over everything.
teaspoon: The smallest measure anyone trusts.
rolling pin: Flattens dough, and arguments.
breadcrumbs: What’s left when the loaf is gone.
marmalade: Oranges, with the peel left in.
oven: Don’t open it to check. Everyone does.
apron: Worn by the person who knows what’s for dinner.
pepper: The other one, beside the salt.
cinnamon: Bark that smells like winter.
butter: Better when it’s been left out a while.
pantry: A small cool room for later.
dumpling: Floats when it’s done.
skillet: Heavy, black, and somebody’s grandmother’s.
fudge: Boil the sugar, then don’t touch it.
leftovers: Tomorrow’s lunch.`),
  box("garden", "The garden", `
trowel: A spade for one hand.
ivy: Climbs the wall whether you asked it to or not.
compost: Where the peelings go to be useful.
greenhouse: Summer, kept behind glass.
wheelbarrow: One wheel, two handles, and your back.
foxglove: A flower with a glove in its name.
hedge: A wall that needs a haircut.
moss: Grows where nobody walks.
sundial: Tells the time, weather permitting.
puddle: What the rain leaves behind.
orchard: Apples, in rows.
robin: Turns up the moment you start digging.
snail: Out after rain, and in no hurry.
bulb: Bury it in autumn and forget where.
daffodil: Yellow, and usually early.
lavender: Purple, and full of bees.
earthworm: Works under the lawn, for nothing.
rhubarb: Pink stalks, sour until sugar.
watering can: It has a long spout and a rose on the end.
pumpkin: Heavy, orange, and wanted in October.
acorn: An oak, eventually.
gate: It squeaks, so you know someone’s here.
flowerpot: Clay, with a hole in the bottom.
jasmine: Smells strongest after dark.`),
  box("weather", "Weather and sky", `
drizzle: Not quite rain. You’ll still get wet.
fog: The far field is gone this morning.
thunder: Always a little late.
frost: Drawn on the window overnight.
rainbow: You need both kinds of weather for it.
breeze: Just enough for the washing.
hail: It bounces.
sleet: Can’t decide what it is.
moonlight: Bright enough to walk home by.
eclipse: The middle of the day goes dark.
sunrise: Happens daily, mostly unseen.
constellation: A picture, if you join it up.
gust: It takes your hat.
overcast: One cloud, from edge to edge.
comet: Comes back, but not for you.
icicle: Hangs from the gutter and drips.
snowdrift: As high as the gate on one side.
dusk: The hour when lamps go on.
horizon: As far as you can see, and no nearer.
lightning: Count until you hear the rest.
barometer: Tap the glass and see.
downpour: Stand in a doorway until it’s over.
sky: Look up.
north star: It stays where it is.`),
  box("workshop", "The workshop", `
hammer: The answer, if the question is a nail.
sawdust: What wood turns into.
chisel: Keep it sharp and keep your thumb behind it.
wrench: Turns what fingers can’t.
varnish: Two coats, and don’t touch it.
hinge: Every door hangs on it.
pulley: Makes the heavy thing lighter.
screwdriver: There are two kinds, and you have the other one.
ladder: Somebody should be holding it.
jigsaw: Cuts curves.
bolt: Goes with a nut.
workbench: Every scratch on it was something else.
sandpaper: Rough, so that something can be smooth.
toolbox: Heavy, and missing one thing.
glue: Hold it still and count to sixty.
spirit level: A bubble that’s always right.
anvil: It gets hit all day and doesn’t mind.
soldering iron: Hot at one end. Remember which.
paintbrush: Wash it now or throw it away later.
rivet: Holds the bridge together, along with its friends.
blueprint: White lines, before there’s anything to see.
spanner: What a wrench is called across the sea.
axle: Wheels go round it.
plywood: Thin sheets that agreed to be strong.`),
  box("music", "Music and sound", `
piano: Eighty-eight ways to begin.
lullaby: Sung quietly, and then more quietly.
drum: It’s either that or the neighbors.
whistle: Two fingers, or a kettle.
harmonica: An orchestra for a coat pocket.
echo: The hill, answering.
violin: Held under the chin.
chorus: The part everybody knows.
rhythm: Your foot has already found it.
banjo: Five strings, and always cheerful.
metronome: It’s right, and you’re rushing.
gramophone: Wind it up and lower the needle.
accordion: Breathes in and out to play.
hum: A tune with your mouth closed.
trumpet: Three valves and a lot of nerve.
waltz: One, two, three. One, two, three.
encore: They’ve clapped, so you’ll have to.
jukebox: A coin, and your choice for everyone.
cello: Sits between the knees and sounds like evening.
foghorn: A low note, for ships.
tuning fork: Strike it, and it says A.
silence: The rest between two notes.
choir: Many people, one breath.
duet: Takes two.`),
  box("journeys", "Going somewhere", `
suitcase: Sit on it and it’ll close.
timetable: What the trains intended.
lighthouse: Round, white, and awake all night.
bicycle: You don’t forget how.
ferry: The road stops, and this carries on.
compass: It only knows one direction, and that’s enough.
platform: Stand well back from the edge of it.
postcard: You’ll be home before it is.
tunnel: Your own face in the window.
map: Never folds the same way twice.
crossroads: Four ways to go, one signpost.
anchor: Drop it, and stay a while.
raft: Barrels, rope, and hope.
detour: The long way, and not by choice.
harbor: Where the boats sleep.
passport: The worst picture of you.
milestone: It says how far, in moss and numbers.
caravan: A small house, following a car.
bridge: Over the water without getting wet.
window seat: You asked for it, and it’s raining.
sailboat: Goes nowhere without wind.
kayak: Reads the same paddled backward.
souvenir: It looked better in the shop.
last train: Miss it, and you’re walking.`),
  box("creatures", "Creatures", `
hedgehog: Rolls up when it’s worried.
owl: Awake when you are, and shouldn’t be.
badger: Striped, stubborn, and out at night.
otter: Holds hands so as not to drift away.
moth: Would like to discuss your lamp.
heron: Stands in the river, not fishing. Fishing.
fox: Red, and across the lane before you’re sure.
beetle: Six legs under a polished lid.
squirrel: Buried it somewhere. Is certain.
lynx: A cat with tufts on its ears.
tortoise: A hundred years old and still not late.
magpie: Black, white, and interested in your spoon.
cricket: Sings with its legs, all summer.
newt: Lives in the pond, and looks surprised.
donkey: Has decided not to.
swallow: Leaves in autumn, back in the same barn by spring.
hare: Longer ears, longer legs, not a rabbit.
jellyfish: No bones, no brain, no trouble until you step on it.
kingfisher: A blue line along the river.
spider: Rebuilds every morning.
puffin: Dressed for dinner, with a painted beak.
dormouse: Asleep from October.
goose: Guards the farm better than the dog.
bumblebee: Too heavy to fly, and hasn’t been told.`),
  box("valley", "The valley", `
alder street: The station on the hill, on the air since 1931.
tern street: The reading room there is open late.
wren lane: Go there for a secondhand clock.
missing noon: Eleven minutes the station still gets letters about.
valley ledger: The morning paper. One penny.
blue hour: A dance hall, two boating lakes and a pier.
paper kite: Its machines sort, file and remind.
static field: The big broadcaster over the hill.
hearthline: Jam, flour, soup and string, from a tin.
ashline: Its hammers will outlive you.
northline: Trains, buses, and one ferry it won’t talk about.
quiet current: It keeps the lamps on.
lantern circuit: Small machines, some of which do what you ask.
bramble and thread: Coats, mostly.
even air: One soft, steady hush on the radio.
rain window: Weather on the glass, and a slow piano in the next room.
night train: Wheels on the track, and a horn far ahead.
low tide: Slow waves, and a harbor bell now and then.
long grass: Crickets on the radio, all summer.
late sun: Warm chords on the radio, for the afternoon.
corner table: A café you can only hear.
mothlight: Small wings, six nights, and lanterns to reach.
roundhouse: Six fighters and one ring.
sports ground: Soccer, golf, a running track, and the lights coming up.`),
];
