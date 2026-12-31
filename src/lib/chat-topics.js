// The subjects the person in Sparetime Chat can really talk about. Every fact is one that's well known and settled: `say` is
// the thing itself, `more` is what you get for asking, and `keys` are the words that bring it up. No React.
const fact = (keys, say, more) => ({ keys, say, more });
export const TOPICS = [
  { id: "space", name: "Space", about: /\b(space|planets?|stars?|galax\w+|universe|astronom\w+|cosmos|solar system)\b/, facts: [
    fact(/\bvenus\b/, "A day on Venus is longer than its year. It takes 243 Earth days to turn once, and 225 to go round the Sun.", "It turns backwards too, so the Sun would come up in the west. You’d never see it, though: the cloud never clears."),
    fact(/\b(sunlight|speed of light|how far .*sun|the sun)\b/, "The light on your window left the Sun about eight minutes ago. It’s come 150 million kilometres to get there.", "From the next nearest star it takes over four years. So you never see a star as it is, only as it was."),
    fact(/\bsaturn\b/, "Saturn is light enough that it would float, if you could find a bath big enough. It’s less dense than water.", "Its rings are mostly water ice, in bits from a grain to a house. They’re huge across, but mostly only tens of metres thick."),
    fact(/\bmoon\b/, "The Moon is drifting away from us, by nearly four centimetres a year. That’s about as fast as your fingernails grow.", "The astronauts left mirrors up there, and we bounce lasers off them to measure it. The mirrors still work."),
    fact(/\bjupiter\b/, "Jupiter’s red spot is a storm wider than the Earth. People have been watching it for well over a century.", "It’s been shrinking the whole time, and nobody’s certain why."),
    fact(/\bmars\b/, "Sunsets on Mars are blue. The fine dust there lets blue light through best, right around the Sun.", "A day there is about 24 hours and 40 minutes. You’d get a lie-in every morning."),
  ] },
  { id: "sea", name: "The sea", about: /\b(sea|seas|ocean|oceans|marine|underwater|deep sea)\b/, facts: [
    fact(/\boctopus|octopuses|octopi\b/, "An octopus has three hearts and blue blood. Two of the hearts are only for the gills.", "Most of its nerve cells are in its arms. Each arm can work out a fair bit by itself."),
    fact(/\bwhales?\b/, "The blue whale is the biggest animal there has ever been, as far as anyone knows. Bigger than any dinosaur we’ve found.", "It lives almost entirely on krill, which are about as long as your finger."),
    fact(/\b(deepest|mariana|trench)\b/, "The deepest place we know is in the Mariana Trench, nearly eleven kilometres down. Everest would fit inside with room to spare.", "People have been to the bottom. The first two went in 1960, and stayed about twenty minutes."),
    fact(/\b(salty|salt)\b/, "The sea’s salty because rain wears salts out of rock, and rivers carry them down. The water leaves again as cloud, and the salt stays.", "It’s about 35 grams in every litre. That’s roughly two tablespoons."),
    fact(/\b(tides?)\b/, "Tides are mostly the Moon’s doing. It pulls the sea into two bulges, and the Earth turns underneath them.", "That’s why most coasts get two high tides a day. The Bay of Fundy, in Canada, has the biggest of all."),
    fact(/\bsea ?horses?\b/, "With seahorses it’s the father who carries the young. He has a pouch for them.", "They’re poor swimmers, so they hold on to seaweed with their tails."),
  ] },
  { id: "animals", name: "Animals", about: /\b(animals?|wildlife|creatures?|insects?)\b/, facts: [
    fact(/\bcrows?\b/, "Crows remember faces. If one takes against you, it’ll know you years later, and it tells the others.", "Some of them make tools too. In New Caledonia they bend and trim twigs into hooks."),
    fact(/\bwombats?\b/, "Wombats do cube-shaped droppings. It’s the stretch of the gut that does it.", "The cubes don’t roll away, which helps, since they leave them on rocks as signposts."),
    fact(/\b(bees?|honey ?bees?|honey)\b/, "A honeybee makes about a twelfth of a teaspoon of honey in her whole life. So a jar is a lot of bees.", "When she finds good flowers, she does a dance at home that tells the others how far, and which way."),
    fact(/\botters?\b/, "Sea otters hold paws when they sleep, some of them, so they don’t drift apart. They’ll wrap themselves in kelp as well.", "They’ve the thickest fur of any animal. They need it, having no blubber."),
    fact(/\bcats?\b/, "A cat spends something like two thirds of its life asleep. The rest is mostly looking at doors.", "They can’t taste sweet things at all. The gene for it doesn’t work."),
    fact(/\bspiders?\b/, "A spider has eight legs and no wings, so it isn’t an insect. Insects get six.", "Weight for weight, the silk’s stronger than steel. Some of them eat their web and use it again."),
    fact(/\bdogs?\b/, "A dog’s nose print is like a fingerprint: no two are the same.", "Their sense of smell is thousands of times better than ours. A walk is mostly reading the news."),
  ] },
  { id: "history", name: "History", about: /\b(history|historical|ancient|olden days|the past)\b/, facts: [
    fact(/\b(cleopatra|pyramids?)\b/, "Cleopatra lived nearer in time to the Moon landing than to the building of the Great Pyramid.", "The pyramid was already about 2,500 years old when she was born. It was old news even to her."),
    fact(/\b(oxford|aztecs?)\b/, "There was teaching at Oxford before there was an Aztec Empire. By more than three hundred years.", "Nobody knows exactly when Oxford began. It was going by 1096, and the empire dates from 1428."),
    fact(/\b(shortest war|zanzibar)\b/, "The shortest war on record was between Britain and Zanzibar, in 1896. It lasted about forty minutes.", "It was over who’d be sultan. It started at nine in the morning and was done before ten."),
    fact(/\b(great fire|1666)\b/, "The Great Fire of London began in a baker’s on Pudding Lane, in 1666. It burned for four days.", "Samuel Pepys buried his cheese in the garden to save it. It’s in his diary."),
    fact(/\b(alphabet|writing|cuneiform)\b/, "Some of the oldest writing we have is about beer and barley: who was owed what. It’s over five thousand years old.", "It was pressed into wet clay with a reed, in what’s now Iraq. Stories came later than the accounts."),
    fact(/\b(romans?|rome|concrete)\b/, "Some Roman concrete has been standing in the sea for two thousand years. Sea water made parts of it stronger.", "They mixed volcanic ash into it. New minerals grow in the cracks and close them."),
  ] },
  { id: "food", name: "Food", about: /\b(food|cooking|baking|cuisine|snacks?)\b/, facts: [
    fact(/\bhoney\b/, "Honey hardly ever goes off. Sealed pots of it from ancient tombs were still honey.", "There’s too little water in it for anything to live on. If yours goes solid, stand the jar in warm water."),
    fact(/\b(bananas?|strawberr\w+|berries)\b/, "To a botanist a banana’s a berry, and a strawberry isn’t. It’s about which part of the flower they grow from.", "The bits on the outside of a strawberry are the real fruits, with a seed in each."),
    fact(/\bcarrots?\b/, "Carrots weren’t always orange. The early ones were mostly purple and yellow.", "The orange ones we eat now were bred in the Netherlands, about four hundred years ago."),
    fact(/\bchocolate\b/, "For most of its history chocolate was a drink, and a bitter one. Bars didn’t come along until 1847.", "The Aztecs used cocoa beans as money. Imagine being able to eat your change."),
    fact(/\bonions?\b/, "Cutting an onion lets off a gas that turns to a weak acid in your eyes. So it isn’t you being soft.", "A sharp knife helps, and so does half an hour in the fridge first."),
    fact(/\b(sandwich|sandwiches)\b/, "The sandwich is named after an earl: the fourth Earl of Sandwich. The story goes he didn’t want to leave the table.", "Some say it was cards that kept him there, and some say work. The bread and beef are agreed on."),
  ] },
  { id: "music", name: "Music", about: /\b(music|songs?|instruments?|composers?)\b/, facts: [
    fact(/\bpianos?\b/, "A piano has 88 keys, but more than two hundred strings. Most notes have three each, tuned the same.", "It got its name for being able to play both soft and loud. In Italian that was “pianoforte”."),
    fact(/\bbeethoven\b/, "Beethoven was almost completely deaf when he wrote his Ninth Symphony. He never properly heard it.", "At the first night somebody had to turn him round to see the clapping."),
    fact(/\bviolins?\b/, "A violin is usually spruce on the front and maple on the back. The soft wood sings, and the hard wood throws it out.", "The bow’s strung with horsehair, usually well over a hundred hairs."),
    fact(/\b(earworm|stuck in my head)\b/, "Songs get stuck in your head most when you only know a bit of them. Your mind keeps going back for the rest.", "Listening to the whole thing, right to the end, sometimes shifts it."),
    fact(/\bmozart\b/, "Mozart wrote his first little pieces at five. His father wrote them down for him.", "He only lived to 35, and there are over six hundred works in the catalogue."),
    fact(/\b(drums?|flutes?|oldest instrument)\b/, "The oldest instruments we’re sure of are flutes made of bone and ivory. They’re about forty thousand years old.", "They were found in caves in southern Germany. People have played copies, and they still carry a tune."),
  ] },
  { id: "sport", name: "Sport", about: /\b(sports?|olympics?|athletics)\b/, facts: [
    fact(/\bmarathons?\b/, "A marathon is 42.195 kilometres, or 26 miles and 385 yards. The odd bit comes from the London Olympics of 1908.", "The route began at Windsor Castle and ended by the royal box. It was made the standard later."),
    fact(/\bgolf\b/, "Golf has been played on the Moon. Alan Shepard hit two balls up there in 1971, one-handed.", "He said the second went miles and miles. Measured since from the photographs, it was about forty yards."),
    fact(/\bbasketball\b/, "The first basketball hoops were peach baskets. Somebody had to go up a ladder for the ball.", "James Naismith thought of it in 1891, to keep a class busy indoors through a Massachusetts winter."),
    fact(/\b(world cup|soccer)\b/, "The first men’s World Cup was in Uruguay, in 1930, and Uruguay won it. Only thirteen teams went.", "In the final the two sides couldn’t agree on a ball. They used one for each half."),
    fact(/\btennis\b/, "The longest tennis match took three days, at Wimbledon in 2010. The last set alone finished 70–68.", "It was John Isner against Nicolas Mahut, and they played for 11 hours and 5 minutes. Isner won."),
    fact(/\bbaseball\b/, "A baseball has 108 double stitches, and they’re sewn by hand.", "The stitches are what makes a curveball curve: they catch the air as it spins."),
  ] },
  { id: "sleep", name: "Sleep and dreams", about: /\b(dreams?|dreaming|sleep|sleeping)\b/, facts: [
    fact(/\b(why .*dream|nightmares?)\b/, "Nobody knows for certain why we dream. One good idea is that it helps sort the day out.", "Most people dream several times a night. You mostly remember the one you wake up in."),
    fact(/\b(forget .*dream|remember .*dream)\b/, "Most dreams are gone within minutes of waking. Keep still and think back before you move, and you’ll catch more.", "A notebook by the bed helps. There’s one in Notes, if you’d like it here."),
    fact(/\b(black and white)\b/, "Most people dream in colour. People brought up on black and white television more often said they didn’t.", "It might be the dreaming that differs, or only the remembering. Hard to check."),
    fact(/\b(dolphins?)\b/, "Dolphins sleep with half their brain at a time. The other half keeps them coming up for air.", "They keep one eye open while they do it, too."),
    fact(/\b(jerk|twitch|falling)\b/, "That jolt as you’re dropping off is called a hypnic jerk. It’s harmless, and most people get them.", "They’re more common when you’re overtired, or late off the coffee."),
    fact(/\b(how much sleep|hours of sleep)\b/, "Most grown-ups do best on seven to nine hours. Teenagers need more, and it isn’t laziness.", "Getting up at the same time every day helps more than most tricks."),
  ] },
  { id: "nature", name: "Trees and weather", about: /\b(nature|trees?|plants?|flowers?|forests?|gardens?|weather facts)\b/, facts: [
    fact(/\b(oldest tree|bristlecone)\b/, "There are bristlecone pines in California more than four thousand years old. They were seedlings before Stonehenge was finished.", "They grow so slowly that the wood’s nearly solid. Where the very oldest is, is kept quiet."),
    fact(/\blightning|thunder\b/, "Lightning’s about five times hotter than the surface of the Sun. Thunder is the air getting out of its way.", "Count the seconds from flash to bang. Every three is about a kilometre, and every five a mile."),
    fact(/\brainbows?\b/, "No two people see quite the same rainbow. It depends on where you’re standing, so yours is only yours.", "From high enough up it’s a full circle. The ground’s usually in the way."),
    fact(/\bbamboo\b/, "Some bamboo grows nearly a metre in a day. You could very nearly watch it.", "It isn’t a tree, either. It’s a grass."),
    fact(/\b(snowflakes?|snow)\b/, "Snowflakes nearly always have six sides, because of how water molecules lock together.", "Snow isn’t really white. The ice is clear, and it’s all the edges that scatter the light."),
    fact(/\b(leaves|autumn|fall colou?rs)\b/, "The yellow in autumn leaves was there all summer. You only see it once the green goes.", "The reds are different: a lot of those are made fresh, right at the end."),
  ] },
  { id: "inventions", name: "Inventions", about: /\b(inventions?|inventors?|invented|gadgets?|technology|engineering)\b/, facts: [
    fact(/\b(microwaves?)\b/, "The microwave oven started with a melted snack. Percy Spencer was working on radar, and the bar in his pocket went soft.", "The first ones were as tall as a person. That was 1947."),
    fact(/\bvelcro\b/, "Velcro came from a dog walk. George de Mestral looked at the burrs in his dog’s coat under a microscope.", "It took him years to copy the little hooks. The name’s from the French for velvet and hook."),
    fact(/\b(post.?it|sticky notes?)\b/, "Sticky notes came from a glue that didn’t work. It was meant to be strong, and it only held on lightly.", "Years later a friend of the inventor’s used it to keep his place in a hymn book."),
    fact(/\b(can opener|tin opener|tins?)\b/, "Tinned food came along decades before the tin opener. People used a hammer and chisel.", "The cans were so thick at first that some weighed more than what was in them."),
    fact(/\b(bubble ?wrap)\b/, "Bubble wrap was meant to be wallpaper. Two engineers sealed shower curtains together, in 1957.", "It found its proper job a few years later, wrapping computers for IBM."),
    fact(/\b(matches|lighters?)\b/, "The lighter’s older than the friction match. One was made in 1823, and the match came three years after.", "The first was a lamp that ran on hydrogen, so perhaps not one for the pocket."),
  ] },
  { id: "words", name: "Words", about: /\b(words?|language|languages|etymology|grammar)\b/, facts: [
    fact(/\b(goodbye)\b/, "“Goodbye” used to be “God be with you”. It got squeezed over a few hundred years.", "The “good” crept in to match “good day” and “good night”."),
    fact(/\b(pangram|quick brown fox)\b/, "“The quick brown fox jumps over the lazy dog” has every letter in it. That’s called a pangram.", "A shorter one is “Pack my box with five dozen liquor jugs”."),
    fact(/\b(ampersand)\b/, "The “&” sign is two letters: an E and a T run together. “Et” is Latin for “and”.", "It used to be said at the end of the alphabet, as “and per se and”. Say it fast and you get “ampersand”."),
    fact(/\b(nickname)\b/, "A nickname was once “an eke name”. “Eke” meant “also”.", "The N hopped across. It went the other way with “apron”, which used to be “a napron”."),
    fact(/\b(muscle)\b/, "“Muscle” comes from the Latin for “little mouse”. Somebody thought that’s what it looked like, moving under the skin.", "Flex your arm and have a look. They weren’t entirely wrong."),
    fact(/\b(shakespeare)\b/, "Shakespeare’s plays have the first written record of hundreds of words. Some he made up, and some he only wrote down first.", "“Lonely” and “swagger” are two that turn up early in his."),
  ] },
  { id: "films", name: "Films and books", about: /\b(films?|movies?|cinema|books?|novels?|reading)\b/, facts: [
    fact(/\b(psycho)\b/, "The blood in the shower scene in Psycho was chocolate syrup. It looked better in black and white.", "The sound of the knife was a melon."),
    fact(/\b(jurassic|t.?rex)\b/, "The T. rex roar in Jurassic Park has a baby elephant in it, slowed down. There’s a tiger and an alligator as well.", "In the whole film there’s only about a quarter of an hour of dinosaurs."),
    fact(/\b(frankenstein)\b/, "Mary Shelley began Frankenstein at eighteen, at a house by Lake Geneva. It was too wet to go out, so they told ghost stories.", "It was 1816. A volcano had gone off the year before, and there wasn’t much of a summer."),
    fact(/\b(wizard of oz|ruby slippers)\b/, "In the book, Dorothy’s slippers are silver. The film made them ruby, to show off the colour.", "Most of the farm scenes are in sepia, so walking into Oz feels like somebody’s turned the lights on."),
    fact(/\b(agatha christie|christie)\b/, "Agatha Christie’s sold something like two billion books. Hardly anybody’s ahead of her.", "Her play, The Mousetrap, opened in London in 1952. The audience is still asked not to tell."),
    fact(/\b(first film|first movie|lumi.re)\b/, "One of the first films anyone paid to see was workers leaving a factory. That was Paris, in 1895.", "They ran less than a minute each. Ten of them made a whole evening."),
  ] },
];
const all = (topic) => (1 << topic.facts.length) - 1;

/** Something about a subject that hasn't come up yet: { say, game }. `game` is where the talk about it has got to. */
export function tellOf(at, seen = 0, turn = 0) {
  const { facts } = TOPICS[at], left = facts.map((_, i) => i).filter((i) => !(seen & (1 << i))); if (!left.length) return null;
  const i = left[turn % left.length]; return { say: facts[i].say, game: { id: "topic", at, left: i, seen: seen | (1 << i) }, chips: ["Tell me more", "Another one", "Something else"] };
}
/** The fact somebody's asking about, wherever it is, or the subject if it's only that. */
export function topicOf(text) {
  for (const [at, { facts }] of TOPICS.entries()) { const i = facts.findIndex(({ keys }) => keys.test(text)); if (i >= 0) return { at, i }; }
  const at = TOPICS.findIndex(({ about }) => about.test(text)); return at < 0 ? null : { at, i: -1 };
}
export const factAt = (at, i, seen = 0) => ({ say: TOPICS[at].facts[i].say, game: { id: "topic", at, left: i, seen: (seen | (1 << i)) & all(TOPICS[at]) }, chips: ["Tell me more", "Another one", "Something else"] });
/** Questions the facts above really do answer. Any other question that only touches on one gets told so first. */
export const ANSWERED = /why .*(salty|salt\b|dream|leaves|onion|earworm)|why do(es)? .*(tides?)|what (causes|makes) .*(tides?|thunder|rainbows?)|how (much|many hours).* sleep|how hot.*lightning|how many hearts.*octopus|how (long|far) is a marathon|how (deep|far down).*(sea|ocean|trench)|how many (keys|strings).*piano|who invented (basketball|velcro|the microwave)|who wrote frankenstein|where does .*(ampersand|goodbye|nickname|muscle) come from|(shortest|longest) (war|tennis match)|(oldest|deepest) |do (crows|otters|dolphins|cats)|is a (banana|spider|bamboo)|does honey (go off|expire)|what.?s a pangram/;
