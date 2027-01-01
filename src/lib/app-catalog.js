// The App Store catalog. Installation is a local presentation state; program
// code remains shipped with Sparetime so every feature can be hidden, restored,
// or enabled later without deleting its implementation.
import { APP_GUIDES } from "./app-guides.js";
import { appRelease } from "./app-releases.js";
import { getProgramAvailability } from "./availability.js";
import { findPaidProgram } from "./paid-catalog.js";
import { RESERVED_PROGRAMS } from "./programs.js";

// Names, icons and captions of paid-catalog programs come from that catalog, so
// the two can never drift.
function fromPaidCatalog(id) {
  const { name, icon, blurb } = findPaidProgram(id);
  return { id, name, icon, blurb };
}

// Apps that come with Sparetime. They start installed, and can be uninstalled
// and installed again like any other. The App Store and Settings are not listed:
// without them there would be no way to get an app back.
function fromDesktop(id) {
  const { name, icon } = RESERVED_PROGRAMS.find((program) => program.id === id);
  return { id, name, icon, builtIn: true, note: "Comes with Sparetime" };
}

const ENTRIES = [
  {
    id: "falcon",
    name: "Falcon",
    icon: "/icons/falcon.svg",
    category: "play",
    blurb: "Let it off your glove and down the valley.",
    note: "Free",
    details: [
      "A falcon wakes on your glove. Let it go and it flies down a valley of tall rocks, from dawn into the night. There is no end to reach, only a little further than last time.",
      "Your best score is kept on this device.",
    ],
  },
  {
    id: "hangman",
    name: "Hangman",
    icon: "/icons/hangman.svg",
    category: "play",
    blurb: "Find the word before the scarecrow is finished.",
    note: "Free",
    details: [
      "You’re at the edge of a cornfield, with the word on the fence. A crow brings each letter you find. Every miss puts up another piece of the scarecrow, and there are only six.",
      "The words are in eight crates in the shed, from the kitchen to the valley itself, each word with a clue. You can also chalk one up for someone sitting next to you.",
      "The word you’re on and the words you’ve found are kept on this device.",
    ],
  },
  {
    id: "dice",
    name: "Dice",
    icon: "/icons/dice.svg",
    category: "play",
    blurb: "A table to throw dice on, and four small games.",
    note: "Free",
    details: [
      "A picnic table up on the hill, with a felt well to throw dice into. They tumble, knock into each other and settle, and they’re fair. It opens ready to roll, for when a board game has lost its own.",
      "Pig is about knowing when to stop. The Point is 7, 11 and point, played with fishing boats below a lighthouse. Shut the Box is a quiet one with nine tiles. Five Dice is the long one, with a card to fill. Play on your own, against the computer at Easy, Medium or Hard, or with a friend on the same screen.",
      "A game waits where you left it, and your best results are kept on this device.",
    ],
  },
  {
    id: "cards",
    name: "Cards",
    icon: "/icons/cards.svg",
    category: "play",
    blurb: "One deck and five games, from Klondike to Rummy.",
    note: "Free",
    details: [
      "A table by the window of a train on the valley line, and a deck drawn for Sparetime, with four backs to choose from. The spades are the mast at night, the hearts the town, the clubs the wood and the diamonds the hills.",
      "Klondike, FreeCell and Golf are for playing on your own, with as many undos as you like and a hint when you want one. Every deal of Klondike and Golf can be won. Crazy Eights and Rummy are against the computer, at Easy, Medium or Hard.",
      "Each game waits where you left it, and your results are kept on this device. On a bigger screen, every win adds a card to the house of cards beside you.",
    ],
  },
  {
    id: "lamplight",
    name: "Lamplight",
    icon: "/icons/lamplight.svg",
    category: "play",
    blurb: "Thirty dark houses, lit one lamp at a time.",
    note: "Free",
    details: [
      "The power is out all over the valley. Put lamps in the rooms of each house so that every room is lit and no two lamps shine on each other. Each house opens like a doll’s house, and when it comes right, whoever lives there comes home.",
      "There are thirty houses along the lane, from six small cottages to the six floors of the Valley Hotel, all open from the start. Every one has a single answer that can be worked out without guessing, and a hint tells you the reason, not only the room.",
      "Your lamps are kept on this device as you place them, and a lit house stays lit.",
    ],
  },
  {
    id: "night-post",
    name: "Night Post",
    icon: "/icons/night-post.svg",
    category: "play",
    blurb: "The night shift, sorting letters the rain has got at.",
    note: "Free",
    details: [
      "You have the night shift at the valley’s post office. The addresses are smudged, so read what’s left, turn the letter over, or hold it against the lamp, and work out which house it’s for.",
      "There are ten nights, each a sack on the sorting room’s shelves, and the letters are for the same thirty houses you light in Lamplight. By morning the round goes out by bicycle, and at each door you hear what came of the letter. Some of it carries on from night to night.",
      "Every night has one right answer. Letters in the wrong hole just come back to your desk, and a hint gives you the reason. Your sorting is kept on this device.",
    ],
  },
  {
    id: "music-box",
    name: "Music Box",
    icon: "/icons/music-box.svg",
    category: "make",
    blurb: "Punch holes in a paper strip, turn the crank, hear your tune.",
    note: "Free",
    details: [
      "A strip of paper runs under a comb with fifteen teeth, and a little theatre in the lid moves with the tune. Punch a hole and its tooth sounds when the hole goes by. You don’t need to know any music: every note belongs with the others.",
      "Turn the crank by hand, as fast or as slow as you like, let it play by itself, or play the stars over the stage. Copy a bar and use it again, add more paper, or join the ends so the tune goes round.",
      "Seven strips come in the lid, old tunes and two new ones, each with a scene of its own. Yours are kept on this device, up to thirty of them.",
    ],
  },
  {
    id: "windowsill",
    name: "Windowsill",
    icon: "/icons/windowsill.svg",
    category: "play",
    blurb: "Five pots that grow over real days, and wait when you’re away.",
    note: "Free",
    details: [
      "A window over the valley, with room for five pots. Cress is up by tomorrow. A cactus takes a month. Water them, turn them to the light, and look in when you feel like it.",
      "Nothing ever dies here. When the water runs out a plant stops where it is and waits, for a week or for a year. The light outside is the light at your hour, and some days it rains.",
      "Pick from the full-grown ones and press what you pick in a book, or give a plant away to somebody in the valley and hear how it’s getting on.",
    ],
  },
  {
    id: "night-drive",
    name: "Night Drive",
    icon: "/icons/night-drive.svg",
    category: "play",
    blurb: "Seven roads, six cars, and whatever the sky is doing.",
    note: "Free",
    details: [
      "Seven roads: the town, the hill, the coast, the forest, the old airfield, the long way up to the mast, and one in Just Drive that’s dead straight and never ends. Take them at dusk, at night, in the small hours or at first light, in clear air, rain, a storm, fog or snow. The weather changes what you can see and how the road holds.",
      "Six cars, and no two drive alike: a small light one, a big old one, a fast wild one, a bakery van, a rally car and the last taxi home. They slide if you ask too much of them, and come back if you let them. Brake before the bend, not in it. Hit a wall hard and you lose a headlight, until you’re back where you started.",
      "Night Shift is twelve jobs to do before morning, two on each of the first six roads: milk for three farms, the last train, a new bulb for the lighthouse, a doctor for the cabin in the snow. Each has its places to go and a time to do it in, and once it’s done you can drive it again beside your own best. Just Drive has no clock at all: go either way round, keep the nights you like, and change the hour, the weather, the traffic, the grip and even the gravity. Your times are kept on this device.",
      "In the Garage you can build cars of your own from parts, down to the exhaust, the number plate and what hangs from the mirror. The parts that ought to change how it drives do. Undo and redo as you like, take it out to try it and come straight back to it, and save it when it’s right. Keep up to twelve. They’re only for Just Drive: everywhere else it’s the six.",
      "Photograph what you’ve built: in the Garage, on paper, or at one of six places in the valley, in any light and under any sky. The Garage keeps up to twenty-four, pins the latest on its wall, and saves any of them as a picture.",
      "In the Road Maker you can make roads of your own from pieces: bends, hills, bridges, streets, woods and the edge of the sea. Begin with one piece, a road that’s half made or a copy of one in the valley, lay it with tar, cobbles, gravel or dirt, and put things beside it. When it comes back to where it started you can drive it. Keep up to twelve. They’re only for Just Drive too.",
    ],
  },
  {
    id: "high-street",
    name: "High Street",
    icon: "/icons/high-street.svg",
    category: "play",
    blurb: "A town with twenty-seven shops to let, and one day to have the best of them.",
    note: "Free",
    details: [
      "A day in the valley’s town, from nine in the morning until nine at night. Pick up two dice, throw them, and walk one of them, the other, or both: you can see what’s waiting before you go. Open the shops you stop at, do them up, and everybody who calls in after that pays you.",
      "Every shop has its own front, its own room inside, and somebody from the valley to keep it. Sid sings while he cuts hair, and Hal’s bees have been ready for weeks. The more you do for a shop the more it looks like one: a painted sign, a lit window, things out on the pavement, and lamps strung across when the one next door is yours as well. If somebody else got there first, make them an offer.",
      "There are two streets, High Street and Station Road, with the railway between them. Stop at the crossing and you’ll wait for the train. The letting office has the keys to every empty shop, the station sends a trainful to your best one, and the noticeboard could say anything. The book keeps every dollar that comes in or goes out, and why.",
      "The whole town’s in the window over the counter, and it’s awake. The banner blows about and can be pulled, birds go up when you come near, and every shop answers when you point at it. Pull the shutter up to open one, brush across it to do it up, and talk to whoever’s behind the counter.",
      "The town has a day of its own. Rain keeps people away, a wedding sends everybody for a hat, and when the number four breaks down they all stay for supper. The light goes, the windows come on, and at nine the shutters come down and the tills are counted.",
      "There are two ways to play. Till Nine is one day, and nobody’s ever put out: if you can’t pay, it goes on the slate. Last One Standing opens again every morning, with rates to pay from Tuesday, until there’s one of you left and one light on. Play Joan, Amos and Peg, who each go about it differently, or pass one device round up to four of you. Leave whenever you like: the street’s kept just as it was.",
    ],
  },
  {
    id: "blackout",
    name: "Blackout",
    icon: "/icons/blackout.svg",
    category: "play",
    blurb: "The valley’s power is off. Go and put it back on.",
    note: "Free",
    details: [
      "One winter night the lights go out all over the valley, and there are people with guns making sure they stay out. You’ve got a rifle, a pistol and a torch, and the switch is at the far end of Bell Row.",
      "Light is what it’s about. They’ve strung their own lamps along the shopfronts, and you’re easy to see under one and hard to see away from it. Shoot a lamp out, go round by the arcade or through a shop, or use your torch and be seen using it. They call to each other, get behind things, come round the back, and lose you if you’re quiet.",
      "Every place in the valley is somewhere different to fight. The orchard is long rows of old apple trees, with a cart still loaded, a shed, a water tank and a pump house at the far end. Crates break open and the apples roll out, the tank leaks wherever it’s hit, and the switch in the pump house lights the lamps down every row. The hotel is two long corridors of bedrooms with a ballroom between them. Doors give way a panel at a time, mirrors crack, chandeliers come down, and the switch in the boiler room lights every window along the front. The airfield is a wide runway with planes, drums and a fuel truck to get down behind, and a searchlight over it that shows up whoever it stops on. Every window and tire breaks, fuel runs out of whatever’s hit, and there’s a switch at the top of the control tower. The forest is deep snow, spruces, birches and tall pines, with a track up through the middle to a hut. Bark comes off in chips, snow slides off the branches, and the branches snap, but the trees stay standing. The mast is on top of the hill, past a station full of dials, with a snowplow and a van left where they stopped. Stairs go up it, with three landings to hold on the way, and from the top you can see everybody and there’s nowhere to hide. You bring it up a landing at a time while the last of them go for its cables, the farms below light up as you climb, and from the top you can see everywhere you’ve lit.",
      "Dead Hours is Bell Row with zombies in it. They come out of the doorways when the clock strikes, more each hour: some slow, some along the ground, some running, and a few very big. Your rounds run out, so you’re always on your way to the next box. Push them off, throw a bottle to draw them away, or get to the yard and put every light on in their faces.",
      "Every map has two ways to play. Last One Up is you and as many as ten others, with nobody on anybody’s side, and you say who comes. They fight each other as readily as they fight you. You know them by their hats: Bobble Hat comes running, Hood keeps to the dark, Top Hat waits a long way off, as high up as there is, and Earmuffs can hardly hear you. The last one on their feet has it.",
      "Teams is you and four others, in white armbands, against five. Two of them stay by you: go into a shop or a hotel room, and one comes in with you while the other keeps the door. Out among the trees, one keeps somebody busy while another goes round. They shout when they see somebody, and say where. Go down and you’re back in a moment, and the first side to 25 wins.",
      "Behind the shed there’s a yard with a wall round it and wooden people to shoot at: near, far, sliding along rails, and popping up from behind crates. Try any gun with anything fitted to it, and it tells you in plain words where your shots landed.",
      "Seven guns, and you carry two. There’s nothing to unlock and nobody to beat but them. Play it with a mouse and keys, with keys alone, or with two thumbs.",
    ],
  },
  {
    id: "plot",
    name: "Plot",
    icon: "/icons/plot.svg",
    category: "play",
    blurb: "A world made of blocks, to build in, live off, or do anything with.",
    note: "Free",
    details: [
      "A field with a pond, a wood, and a cottage nobody’s finished, and then as far as you want to go: hills, lakes, farms, a road down to the town, and the mast to climb. It’s made of blocks, and all of it is yours: dig it up, cut it down, put it back somewhere else.",
      "Whatever you dig you keep, and whatever you keep you can lay. Most things come in halves, steps, slopes, posts and thin walls as well as whole, so a roof can look like a roof. In your pockets you can turn logs into boards, clay into bricks and sand into glass, and make lamps, ladders, doors and thatch.",
      "The day goes round. The sun comes up over the hedge, rain comes across from the mast and rings on the pond, and after dark the only light is what you’ve put there. Acorns, cones, barley and bulbs grow while you’re busy with something else, and quicker in the wet.",
      "Survival is the same field with nothing in your pockets. Cut a tree, make a bench, make an axe, a pick and a sword, and find somewhere to be by eight o’clock. There are strawmen and crawlers in the dark, caves and iron and an old mine under your feet, animals to keep, fish to catch, and at the very bottom a door somebody shut.",
      "Creative has everything there is, as much of it as you like, and you can fly. The quiet plot is still there too, where nothing can hurt you and there’s nothing you’re supposed to do.",
      "Things were left in the ground before you came. There’s no list of them, but there’s a robin, and it knows where they are. Play it with a mouse and keys, with keys alone, or with two thumbs. It’s always as you left it.",
    ],
  },
  {
    id: "sports-ground",
    name: "The Sports Ground",
    icon: "/icons/sports-ground.svg",
    category: "play",
    blurb: "Six sports, penalties, and a week that ends with a mug, under the floodlights.",
    note: "Free",
    details: [
      "One ground at the edge of the valley, in the evening, with the lights coming up over whatever you choose. There’s no menu: you look down on all of it from the hill, press a place, and walk down to it.",
      "Soccer is five a side, in two short halves. You’re Harbour, and you’re always the one with a name over them. Pass, sprint, shoot for a corner, and take the ball back when you lose it. Hill Farms can be easy, even or hard.",
      "Basketball is three a side against Town, on the court beside the track. Hold to jump and let go at the top to shoot, get back for the rebound, and go up with them to block. If it’s level at the end, the next basket wins.",
      "Football is five a side against the Airfield, on the field beside the runway. Choose a play drawn in chalk, snap it, and then you’re in it: throw to whoever’s got free, or run, and sidestep whoever comes for you. You get four tries to reach the chalk line, and once a match the mail plane comes over.",
      "Golf is two a side against the Forest, one ball each, over six short holes behind the clubhouse. Choose who hits: Ines goes low and careful, Finlay long and high. Hold to run a light out along the grass, and let go to send the ball there. It gets darker as you go round, with a lantern on every flag, and if you’re level after six, the next hole won settles it.",
      "Track is three races against the Mast, the people who run Alder Street radio: hurdles, two laps with a bell for the last, and a relay. You run by yourself, and all of it is about when to spend your breath, which you can see in the cold air. Tuck in behind somebody to save it. Nobody falls and nobody’s out, and the night desk describes it very quietly, because everybody else is running.",
      "Baseball is seven a side against Hill Farms, for three innings, on a field Nell’s cut out of the hay. You do all of it: bat, run, pitch, field and throw. Swing as the ball gets to you and hold an arrow to say where, and put the mitt where you’d like the next pitch to go. Between innings it waits until you’re ready, and there are cows watching.",
      "The Cup is a week of the other five, one an evening, and an evening can wait as long as you like. Press the clubhouse and go in: the kettle’s on, and the other teams’ results come in on the radio and go up on the chalkboard. Everybody plays everybody once, and whoever wins the most evenings has an old enamel mug on their shelf until next time. Losing never puts you out. Each evening leaves its team picture on the wall.",
      "Everybody playing lives in the valley already, and what they’re like there is what they’re like here: Eli never wastes a pass, Vera mends clocks and is never late for a block, and Lou, who drives the fuel lorry, is slow to start and very hard to stop. It gets dark during the first half, and some evenings it rains.",
      "Penalties follow one player growing up, over seven places: the back yard, a wet field, the older kids’ court, a windy hill, the Sunday ground, a winter away game, and then one ball under the lights. Each has something new to learn, and afterwards you can keep scoring in extra time for as long as it lasts.",
    ],
  },
  {
    id: "chess",
    name: "Chess",
    icon: "/icons/chess.svg",
    category: "play",
    blurb: "Play the computer or a friend.",
    note: "Free",
    details: [
      "A board let into a table beside the fire in an old inn. Press a piece to see where it can go, or drag it there, and what’s been taken stands on the mantelpiece. The box the pieces live in shows how each one moves, if you’re learning.",
      "Play the computer at Easy, Medium or Hard, as White or Black, or take turns with a friend on the same screen.",
      "Every rule is included, and check, checkmate and draws are called for you. The move list lets you look back through the whole game.",
      "Your game, and your wins, losses and draws against each level, are saved on this device.",
    ],
  },
  {
    id: "roundhouse",
    name: "Roundhouse",
    icon: "/icons/roundhouse.svg",
    category: "play",
    blurb: "Six fighters, one ring, best of three rounds.",
    note: "Free",
    details: [
      "Six fighters, each with their own special, and a win that comes from reading the other person as much as from being quick.",
      "Fight the computer at Easy, Medium or Hard, take on the other five in a row, or play a friend on the same keyboard. Each fighter's record is kept on this device.",
    ],
  },
  {
    id: "exchange",
    name: "Sparetime Exchange",
    icon: "/icons/exchange.svg",
    category: "everyday",
    blurb: "Simulated markets around the world, real charts and play money.",
    note: "Free",
    details: [
      "Tokyo, Hong Kong, London and New York open and close on their own clocks. Follow a price on its chart, draw on it, and trade with play money. Your account keeps the candles of every trade, and your watch list whatever you’ve got an eye on.",
      "The valley has a small market of its own, in a room with a blackboard, a morning paper and a bell. Nothing in it moves until you ring it.",
      "Every price is simulated and every company is invented. No real money is involved.",
    ],
  },
  {
    id: "sparetime-chat",
    name: "Sparetime Chat",
    icon: "/icons/sparetime-chat.svg",
    category: "together",
    blurb: "Somebody easy to talk to, who you made.",
    note: "Free",
    details: [
      "Start from 32 people and animals, or make your own from the hair down to the hat. Sit them in one of eight places, from a porch to a rooftop, and choose how they talk.",
      "They answer in a sentence or two, and say when they don’t know. Play something together, or pick a subject. They’ll always tell you they’re an AI, and they never write first.",
      "What they know about you is in a book you can read, and you can cross out any of it. For now this is a sketch, with replies written by hand, and everything stays on this device.",
    ],
  },
  {
    id: "bulletin",
    name: "Bulletin",
    icon: "/icons/bulletin.svg",
    category: "together",
    blurb: "Leave a note, and see what others left.",
    note: "Free",
    details: [
      "A noticeboard on the village green, under the mast. Short pins, newest first, with a line where you left off, and an end.",
      "Write on the paper you like, or share something from the apps you have: a station, a note, a drawing, an article, a good game. Make a page of your own: a wall with your picture in a frame, your name on a plate, lights, wallpaper, a shelf of things and a radio.",
      "Follow people, answer them, and meet the residents: eight characters with their own hours and a story that unfolds over four weeks. Search for people and pins, and keep the ones you love in your pocket.",
      "There are house rules, in plain words. Anything can be reported, and you can block someone so that neither of you sees the other.",
      "It opens without signing in. Your pins then stay on this device, and only you can see them. When you’re signed in to an account, you pin things up online under your own handle, where others on Bulletin can read it.",
    ],
  },
  {
    ...fromPaidCatalog("mothlight"),
    category: "play",
    note: "Free",
    details: [
      "Six nights of flying from light to light, each with something new: longer flights, breezes, bats, swaying lanterns and a storm.",
      "Finish the first night to open Until morning, where the lights never end.",
      "Your best flight on each night is saved on this device.",
    ],
  },
  {
    ...fromPaidCatalog("signal-room"),
    category: "play",
    note: "Free",
    details: [
      "The Missing Noon: a radio station went silent for eleven minutes, and nobody knows why. Sit down at the station's listening desk with the tape from that day and find out. It takes about ten minutes.",
      "It is best with sound. Sounds can also be described in words, and your place is saved on this device.",
    ],
  },
  {
    ...fromPaidCatalog("pattern-maker"),
    category: "make",
    note: "Free",
    details: [
      "A print room with an 8 by 8 block in its bed. Fill its squares, and the paper comes off the roller with your pattern all over it: repeated, mirrored or turned.",
      "A piece of a drawing from Pixel Draw can be the block too. Finished patterns hang on a line, and they stay on this device.",
    ],
  },
  {
    ...fromDesktop("notes"),
    category: "everyday",
    blurb: "Make your own journals and write in them.",
    details: [
      "A desk with your own journals on it. Choose a cover, something to set into it and the paper inside, then write its name on the label.",
      "What you write stays on this device. Deleted pages wait in Recently Deleted until you remove them for good.",
    ],
  },
  {
    ...fromDesktop("calendar"),
    category: "everyday",
    blurb: "Any day, and what you wrote on it.",
    details: [
      "It hangs on a kitchen wall, with a picture for each month and the moon on its real dates.",
      "Every day has room for as many notes as you like, whether it’s long gone or years away.",
      "Go straight to any month of any year, find a note by a word in it, and see what you wrote on this day in earlier years.",
      "It doesn’t remind you or count anything. What you write stays on this device, and goes into your backup.",
    ],
  },
  {
    ...fromDesktop("clock"),
    category: "everyday",
    blurb: "The time here and anywhere, with alarms and timers.",
    details: [
      "It’s a clockmaker’s bench, with a pendulum clock, an alarm clock, sandglasses and a stopwatch to pick up.",
      "Keep the time of other cities beside your own, and see whether it is day or night there. Try another time to see what it would be in each of them.",
      "Set alarms, run several timers at once, and time something with laps. They carry on while you use other apps, and after a refresh.",
      "Alarms and timers ring only while Sparetime is open in a tab and this device is awake.",
    ],
  },
  {
    ...fromDesktop("calculator"),
    category: "everyday",
    blurb: "An old adding machine with a roll of paper.",
    details: [
      "It stands on the counter of a hardware shop. Its number wheels turn, its keys go down as you type, and it has a handle to pull.",
      "Every sum prints on the paper, and it’s still there tomorrow. Write a word beside one, or tear the roll off and start again. There’s a percent key, a memory for one number, and an Undo.",
      "Three helpers sit beside it: splitting a bill, converting kitchen measures, weights, distances and temperatures, and counting the days between two dates.",
      "Everything is worked out on this device, and what’s on the paper stays here.",
    ],
  },
  {
    ...fromDesktop("internet"),
    category: "everyday",
    blurb: "A small web of its own, to wander through.",
    details: [
      "There is a radio station on a hill, a reading room that's open late, and a shop full of clocks, and they all know each other. Every place is invented, and it doesn't reach the real internet.",
      "You get about by plugging a cord into a board, or by pressing a name. Some pages aren't in the directory, and those you find yourself.",
    ],
  },
  {
    ...fromDesktop("pixel-draw"),
    category: "make",
    blurb: "Draw small pictures one pixel at a time.",
    details: [
      "The school’s art room, with a 32 by 32 page on the easel. There’s a pencil, an eraser, ink to fill a shape, and a folded sheet that draws both halves at once.",
      "Finished drawings hang on a line to dry, and you can take any of them down again. They stay on this device.",
    ],
  },
  {
    ...fromDesktop("tic-tac-toe"),
    category: "play",
    blurb: "Noughts and crosses, with the score kept.",
    details: [
      "You’re at the bus shelter in the rain, and the game is drawn with a finger on the misted window. Wipe it clear and the valley is behind it.",
      "Play the computer at Easy, Medium or Hard, or a friend on the same screen. Hard never loses, so a draw is a good result.",
      "Your round is saved, with a separate score for each opponent.",
    ],
  },
  {
    ...fromDesktop("radio"),
    category: "listen",
    blurb: "Ten quiet stations to leave on.",
    details: [
      "Ten stations: rain and a piano, a night train, waves, a café, a fire, a summer field and more. Each is made live as it plays, so nothing loops.",
      "The window behind the set looks out on wherever the station comes from.",
      "It keeps playing when you leave. At home it’s the radio on the windowsill.",
      "Your last station and volume are remembered on this device.",
    ],
  },
  {
    ...fromDesktop("video"),
    category: "listen",
    blurb: "Short clips to watch.",
    details: [
      "A small shelf of clips, each a few seconds long.",
    ],
  },
];

export const APP_STORE_PROGRAMS = ENTRIES.map((program) => ({
  ...program,
  cover: `/covers/${program.id}.png`,
  inside: `/insides/${program.id}.png`,
  ...APP_GUIDES[program.id],
  ...appRelease(program.id),
  availability: getProgramAvailability(program.id),
}));

export const APP_STORE_IDS = APP_STORE_PROGRAMS.map((program) => program.id);
export const APP_STORE_ID_SET = new Set(APP_STORE_IDS);
export const BUILT_IN_ID_SET = new Set(APP_STORE_PROGRAMS.filter((program) => program.builtIn).map((program) => program.id));

/** What an app's button says once it's here. */
export const appVerb = ({ id, category }) => (category === "play" || id === "exchange" ? "Play" : "Open");

/** Store sections, in shelf order. Labels come from CATEGORIES in machine.js. */
export const APP_STORE_SECTIONS = ["everyday", "make", "play", "listen", "together"];

export function isAppStoreProgram(id) {
  return APP_STORE_ID_SET.has(id);
}

export function findAppStoreProgram(id) {
  return APP_STORE_PROGRAMS.find((program) => program.id === id) ?? null;
}
