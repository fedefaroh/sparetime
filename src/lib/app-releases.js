// Each app's releases, newest first, and what it saves on this device. The App
// Store shows these as they are, so add a release here with every change a person
// would notice in an app, dated the day it was made. Dates are calendar days.
const LOOK = "Works in light and dark, with a cleaner look.";
const FREE = "Free for everyone.";
const FIRST = "First version.";

const release = (version, date, ...notes) => ({ version, date, notes });

const APPS = {
  notes: {
    saves: "Your journals and notes",
    releases: [
      release("2.0", "2026-12-30", "Journals of your own: choose the cover, what goes on it and the paper, and write its name on the label.", "Notes is a desk now, and a journal opens on it like a book.", "Find any page, and move it to another journal.", "Everything you had written is in Loose pages."),
      release("1.2", "2026-12-22", LOOK),
      release("1.1", "2026-12-21", "Notes changed in another tab are no longer overwritten."),
      release("1.0", "2026-12-20", FIRST),
    ],
  },
  calendar: {
    saves: "What you write on each day",
    releases: [
      release("3.0", "2026-12-30", "A calendar on the kitchen wall, with a picture for every month of the year.", "The day you choose hangs on a leaf of its own, and you write straight onto its lines.", "Days gone are crossed off, today is ringed, and the moon is on its real dates. Everything you’d written is where it was."),
      release("2.0", "2026-12-26", "Write on any day, past or future.", "Go straight to any month of any year.", "Find a note by a word in it, and see what you wrote on this day in earlier years."),
      release("1.1", "2026-12-22", LOOK),
      release("1.0", "2026-12-20", FIRST),
    ],
  },
  clock: {
    saves: "Your places, alarms, timers and stopwatch",
    releases: [
      release("3.0", "2026-12-30", "A clockmaker’s bench: what you’re using is large in front of you, and the rest wait on the shelves.", "Every city has a clock of its own, dark where it’s night, and every alarm is a clock set to its time.", "Timers are sandglasses, and the sand left is the time left.", "What’s ringing can be stopped right where it is. Everything you’d set is where it was."),
      release("2.0", "2026-12-26", "The time in more than 300 cities, beside your own.", "Alarms, several timers at once, and laps on the stopwatch.", "Everything carries on after a refresh.", "A new clock face."),
      release("1.1", "2026-12-22", LOOK),
      release("1.0", "2026-12-20", FIRST),
    ],
  },
  calculator: { saves: "Your tape and the number in memory", releases: [release("3.0", "2026-12-30", "An old adding machine on a shop’s counter, with number wheels that turn and a handle to pull.", "The paper climbs out as your sums print, and the sum you’ve started stays pressed in.", "Split a bill, convert and count days from the things beside it, and watch the answer print. Your paper and memory are where they were."), release("2.0", "2026-12-26", "A roll of paper that keeps every sum, with room for a word beside each.", "Percent, a memory, a sign key and Undo.", "Split a bill, convert, and count the days between two dates.", "Soft key and paper sounds."), release("1.1", "2026-12-22", LOOK), release("1.0", "2026-12-20", FIRST)] },
  internet: {
    saves: "The pages you keep, and which ones you’ve read",
    releases: [
      release("3.0", "2026-12-30", "The line room: a board with a socket for every place. Drag the cord over and plug it in, or just press the name.", "The directory is a map. Pages you find for yourself appear on it.", "The pictures can be touched, the lamps show who’s in, and the address offers pages as you type.", "The pages you kept are in the drawer."),
      release("2.0", "2026-12-26", "A small Internet that works like one: addresses, links, Back, Forward and Home.", "A directory to begin from, and three complete sites that lead to each other.", "Search that always leads somewhere.", "Keep a page, and find it again."),
      release("1.1", "2026-12-22", LOOK),
      release("1.0", "2026-12-20", FIRST),
    ],
  },
  "pixel-draw": {
    saves: "Your drawing, and the ones on the line",
    releases: [
      release("2.0", "2026-12-30", "The school’s art room: your page is on the easel, and the tools are on the bench.", "Keep more than one. New pegs your drawing on the line and gives you a clean page, and you can take any of them down again.", "Ink fills a whole shape, Mirror draws the same on both halves, and there’s a Redo.", "The drawing you had is still on the easel."),
      release("1.2", "2026-12-22", LOOK),
      release("1.1", "2026-12-21", "A drawing changed in another tab is no longer overwritten."),
      release("1.0", "2026-12-20", FIRST),
    ],
  },
  "tic-tac-toe": {
    saves: "Your round and your scores",
    releases: [
      release("2.0", "2026-12-30", "The game is drawn with a finger on a misted window, at the bus shelter in the rain.", "Drag anywhere on the glass to draw, and wipe it clear to start again.", "Choose who you play from four small panes. Your scores and your round are as you left them."),
      release("1.3", "2026-12-26", "Pencil on paper: a sound for each mark."),
      release("1.2", "2026-12-25", "Play against the computer at Easy, Medium or Hard.", "Your round and scores are saved.", "Players take turns going first."),
      release("1.1", "2026-12-22", LOOK),
      release("1.0", "2026-12-20", FIRST),
    ],
  },
  radio: { saves: null, releases: [release("3.0", "2026-12-30", "One big wooden set, in front of a window onto wherever the station comes from: ten places, each of them moving while it plays.", "Knobs to turn for the volume and the tuning, and sleep keys on the front.", "The glass lights up while it’s on. The stations sound just as they did."), release("2.1", "2026-12-26", "The radio on your desktop’s windowsill works. Press it to play, with its controls beside it."), release("2.0", "2026-12-25", "Ten stations in place of three tracks, each made live.", "A dial to tune, a volume control and a sleep timer.", "Remembers your station and volume."), release("1.1", "2026-12-22", LOOK), release("1.0", "2026-12-20", FIRST)] },
  video: { saves: null, releases: [release("1.1", "2026-12-22", LOOK), release("1.0", "2026-12-20", FIRST)] },
  falcon: {
    saves: "Your best score",
    releases: [
      release("2.0", "2026-12-30", "It wakes on your glove at dawn, and comes back to it.", "A valley to fly down, from morning to night.", "A pennant on the rock that ended your best flight.", "It flies as it always did, and your best is kept."),
      release("1.1", "2026-12-25", "Pause and carry on. Falcon also pauses when you leave the window.", "Space works as soon as you start.", "Falcon faces the way it flies."),
      release("1.0", "2026-12-22", FIRST),
    ],
  },
  hangman: {
    saves: "The word you’re on, and the words you’ve found",
    releases: [release("3.0", "2026-12-30", "The word hangs on a fence at the edge of a cornfield, and a crow brings each letter you find.", "The corn, the crows and the scarecrow all answer your hand.", "The words are kept in crates in the shed, with the ones you’ve found chalked up beside them.", "Write a word for someone on the slate. Your word and the ones you’ve found are as you left them."), release("2.0", "2026-12-26", "A field, a scarecrow and some crows.", "Eight boxes of words, 192 in all, each with a clue you can ask for.", "Levels go by how hard a word is to guess, not how long it is.", "Set a word for someone else.", "The word you’re on is kept. Streaks are gone."), release("1.1", "2026-12-24", "Selected buttons are easy to read."), release("1.0", "2026-12-22", FIRST)],
  },
  "sparetime-chat": { saves: "The person you made, what they know about you, and your talks", releases: [release("2.0", "2026-12-31", "Far more to make them from: 32 people and animals to start with, and many more clothes, hats, hair and extras.", "Four new places, weather you can change, and things in every place to press. Press them too.", "Ten things to do together and twelve subjects to talk about, with answers you can tap.", "Better answers: sums, dates and facts, and they say when they don’t know. Whoever you made is still there."), release("1.0", "2026-12-30", "A first sketch: somebody to make and talk to, with replies written by hand.")] },
  bulletin: { saves: "Your pins, answers, pocket and who you follow, when you use it without an account", releases: [release("2.0", "2026-12-30", "The noticeboard stands out on the green now, and every pin is a real sheet of paper.", "Your page is a wall of your own: frames, nameplates, lights, wallpaper, things on a shelf and a few facts about you.", "24 new pictures, or hang up your own drawing from Pixel Draw.", "A coat pocket for the pins you keep, and a desk to write at."), release("1.0", "2026-12-25", FIRST)] },
  cards: { saves: "Your games, results and the back you chose", releases: [release("2.0", "2026-12-30", "A table by the window of a train, with the valley going by and a blind you can pull down.", "Cards are dealt one by one, turn over as they land, and lift to meet your hand.", "A house of cards that gains a card for every game you win.", "The rules and the deck are in the case the cards came in. Your games and results are as you left them."), release("1.0", "2026-12-26", "Klondike, FreeCell, Golf, Crazy Eights and Rummy.", "A deck drawn for Sparetime, with four backs.")] },
  "night-drive": { saves: "Your best times, the drives that set them, your latest times round, a game with friends, the cars and roads you’ve made and the ones you’re still working on, the photographs you’ve taken, the nights you’ve kept, the drive you left, and how you left everything", releases: [release("1.0", "2026-12-27", "Seven roads, six cars, and whatever the sky is doing.", "Night Shift: twelve jobs to do before morning.", "Just Drive: no clock, with a Garage for building cars and a Road Maker for making roads.")] },
  "high-street": { saves: "The street you’re on, who you like to play with, and how many you’ve finished", releases: [release("3.0", "2026-12-30", "A shop counter with the whole town in the window over it, and the wind, birds, trees and weather moving.", "Every shop answers when you point at it, and everybody who keeps one can be talked to.", "Throw the dice, walk yourself along the pavement, pull up a shutter, and brush a shop front to do it up.", "The banner over the line blows about, and can be pulled.", "Everything’s in dollars. A street you’d already begun is as you left it."), release("2.0", "2026-12-28", "Station Road, over the railway: thirteen more shops, and thirty-six places in all.", "The crossing, the letting office, the market, the station and the noticeboard.", "The book: every dollar that comes in or goes out, and why, with each day added up.", "How to play in six pictures, a page for every place, and a question before anything’s paid for.", "A street you’d already begun carries on in the bigger town."), release("1.0", "2026-12-28", "Fourteen shops, three neighbours, and one day to do it in.", "Last One Standing: day after day, until there’s one of you left.", "Make an offer for a shop somebody else has. They can only say no once a day.", "One to four people on one device.")] },
  plot: { saves: "Your quiet plot, your Survival land and your Creative land, with everything on them, what you’re carrying and wearing, and how quick the mouse is", releases: [release("2.0", "2026-12-31", "Survival: start with nothing, make axes, picks, spades and swords out of wood, stone, iron and moonstone, cook, farm, fish, and be in by dark.", "Strawmen, crawlers, slingers and puffballs at night, and something asleep at the very bottom.", "Caves, an old mine and ore under the same field, with sheep, hens, pigs and cows on top of it.", "Creative: everything there is, and you can fly.", "No edges. The hills, the woods, the town and the mast are all real now, and you can walk, fly, dig and build anywhere.", "Everything’s on one rail along the top: Pockets, Goals, Guide, Map and Settings, with a compass and a flag you can put anywhere.", "Three ways in that each show you what they’re like. Point at one, and press the picture.", "Chests, furnaces, beds, armor and powder kegs. The plot you already had is the quiet one, just as you left it."), release("1.0", "2026-12-28", "Dig, gather, make and build, through day and night.", "Rain, mist, and things that grow.", "Something in the ground, and a robin who knows where.")] },
  blackout: { saves: "The places with their lights back on, the mornings you’ve seen, how often you’ve been the last one up, how hard it is, your guns, and how quick the mouse is", releases: [release("3.0", "2027-01-01", "The street’s far finer to look at: wet stone, painted signs, things in the shop windows, and light that hangs in the damp.", "People walk, aim and crouch properly, get knocked when they’re hit, and no two fall the same way.", "The other places are drawn as finely too."), release("2.9", "2026-12-29", "Nothing’s written in the middle while you play: what’s out there is at the top, you’re low on the left, and what you carry is low on the right with its keys.", "What you can do right here is one short line, always in the same place.", "Learning the keys is four short hints, and then they’re gone."), release("2.8", "2026-12-29", "The mast has a job of its own: a switch on each of three landings, and the last one at the top.", "While each stretch comes up, they go for the cables at the corners of the yard. Keep them off, or throw the switch again.", "Each stretch lights its own side of the valley, and stays lit if you go down."), release("2.7", "2026-12-29", "The forest has a job of its own: the power line’s cut in three places, and the switch is no good until it’s whole.", "Follow the line, find each break, and mend it at the pole. It sparks, and torches come to see what it was.", "Let go whenever you need to. What you’ve mended stays mended, even if you go down."), release("2.6", "2026-12-29", "The airfield has a job of its own: a searchlight on the control tower goes back and forth over the runway.", "Cross between its passes, and get behind something when it comes round. If it stops on you, they come.", "One good shot puts it out for the night, and then everybody knows."), release("2.5", "2026-12-29", "The hotel has a job of its own: read the book on the front desk, find the key, and unlock the boiler room.", "The key’s in a wardrobe in one of three rooms, and they’re different every night.", "Taking it brings more of them to see what the noise was, but they don’t know where you are."), release("2.4", "2026-12-29", "The orchard has a job of its own: start the pump, hold the pump house until it’s up to pressure, then throw the switch.", "Each quarter of the pressure lights more of the trees, and what’s lit stays lit if you go down.", "The switch in the shed that takes you to the yard says Practice now."), release("2.3", "2026-12-29", "A practice yard behind the shed, to try all seven guns and everything that fits them.", "It tells you in plain words where your shots landed.", "The valley is laid out afresh, with every place on its own ground and something going on at each when your torch finds it."), release("2.2", "2026-12-29", "Last One Up: you and some others on the High Street, and everybody’s after everybody.", "Nine of them to know by their hats, each with their own gun and their own way of going about it.", "The strip marks where shots come from, and a line says who got whom."), release("2.1", "2026-12-29", "Dead Hours: zombies on the High Street, more each time the clock strikes, until six.", "Rounds run out, and boxes of them are hidden along the street.", "Push them off, draw them away with a bottle, or stop them with every light at once."), release("2.0", "2026-12-29", "The whole valley fills the screen. Point your torch at a place, and go.", "A shed with seven guns: one for your hands, one for your belt, and something fitted to each.", "On the High Street, find the fuse, carry it up to the yard, and get out again.", "A compass that shows where you’re going and who’s just hit you."), release("1.0", "2026-12-28", "Six places to light: the High Street, the orchard, the hotel, the airfield, the forest and the mast.", "Until Morning: keep the lights on from midnight until six.", "Mouse and keys, keys alone, or two thumbs.")] },
  "sports-ground": { saves: "Your results in each sport, how good the other side is, your week in The Cup, and how far you’ve got in penalties", releases: [release("1.7", "2026-12-29", "The whole ground fills the screen, and you walk down the hill to each place.", "One wooden scoreboard for every sport, The Cup and penalties."), release("1.6", "2026-12-29", "Baseball, seven a side against Hill Farms, on a field cut out of the hay."), release("1.5", "2026-12-28", "The Cup: a week in the clubhouse, five sports, and a mug.", "Penalties when it’s level, theirs as well as yours."), release("1.4", "2026-12-28", "Track, three races against the Mast."), release("1.3", "2026-12-28", "Golf, two a side against the Forest."), release("1.2", "2026-12-27", "Football, five a side against the Airfield."), release("1.1", "2026-12-27", "Basketball, three a side against Town."), release("1.0", "2026-12-27", "Five-a-side soccer, against Hill Farms.", "Penalties, in seven places, from the back yard to the lights.")] },
  windowsill: { saves: "Your plants, the pots’ order, the book, and who you gave plants to", releases: [release("2.0", "2026-12-30", "A place of its own: the kitchen window, with the valley outside in your own hour and weather.", "The watering can, scissors, basket and trowel are on a shelf under the sill. Carry one to a pot, or press it.", "Open the window, light the lamp, and move the pots about.", "The book opens to a page for each plant: what you pressed, how it grew, and who has one.", "Your plants, how they grow and what’s in the book are as you left them."), release("1.0", "2026-12-26", "Eight plants, five pots, and a book to press them in.")] },
  "music-box": { saves: "The strips you’ve punched", releases: [release("2.0", "2026-12-30", "A little theatre in the lid, with a curtain and a scene for every tune that moves with its notes.", "Play the stars by hand, push what’s on the stage, turn the crank, or pull the paper through yourself.", "Strips stand in a tray. Press one, or carry it to the stage, and it plays.", "The paper opens out when you want to punch it. Your strips, and how they sound, are as you left them."), release("1.0", "2026-12-26", "Fifteen notes, a crank, and seven strips in the lid.")] },
  "night-post": { saves: "Your sorting, and the nights you’ve finished", releases: [release("2.0", "2026-12-30", "A sorting room of its own, with a sack on the shelves for each night, rain at the window and a cat on the counter.", "A desk under the lamp: turn the letter over, hold it to the light, and drag it into real pigeonholes.", "By morning, follow the round by bicycle to every house, where whoever lives there comes to the door.", "The letters, the people, the hints and the nights you’d sorted are as you left them."), release("1.0", "2026-12-26", "Ten nights, and what came of every letter.")] },
  lamplight: { saves: "Your lamps, and the houses you’ve lit", releases: [release("2.0", "2026-12-30", "The lane at night, with all thirty houses drawn as themselves and a lamplighter who walks to the one you point at.", "Every house opens like a doll’s house, with furnished rooms and the light going from one to the next.", "Take lamps from the cart, move them by hand, and draw chalk crosses across several rooms at once.", "When every room is lit, whoever lives there comes home. The houses, the hints and everything you’d lit are as you left them."), release("1.0", "2026-12-26", "Thirty houses in five places, and a valley that lights up as you go.")] },
  dice: { saves: "Your dice, recent rolls, games and best results", releases: [release("3.0", "2026-12-30", "A picnic table on the hill, with a felt well to throw into and solid dice that lift to meet your hand.", "A peg board for Pig, and tiles that fold down when you shut them in Shut the Box.", "The Point has the sea past the table, with a lighthouse and your boats waiting on their numbers.", "The rules are on the lid of the box, with a picture cut into it for each game. Your games and best results are as you left them."), release("2.0", "2026-12-26", "A real table: shake the dice, throw them, and watch them settle.", "Keep some back and roll the rest.", "Four games: Pig, The Point, Shut the Box and Five Dice, on your own, against the computer or with a friend.", "A soft wooden sound as the dice land."), release("1.0", "2026-12-24", FIRST)] },
  chess: {
    saves: "Your current game, and your record against each level",
    releases: [
      release("2.0", "2026-12-30", "A table by the fire, with the board let into it. Press the fire to put a log on.", "New wooden pieces that lift, slide and can be dragged.", "What’s been taken stands on the mantelpiece.", "The box the pieces live in shows how each one moves.", "Your game and your record are as you left them."),
      release("1.3", "2026-12-26", "Wooden sounds for moves, captures and check."),
      release("1.2", "2026-12-25", "Your wins, losses and draws against each level are kept.", "See every move, and step back through the game.", "See the pieces each side has taken, and who is ahead.", "Resign when a game is lost."),
      release("1.1", "2026-12-24", "Play against the computer at Easy, Medium or Hard, as White or Black.", "Turn the board round."),
      release("1.0", "2026-12-24", FIRST),
    ],
  },
  roundhouse: { saves: "Your choices and each fighter's record", releases: [release("2.0", "2026-12-30", "An old engine shed at night, with three doors: one for each way to fight.", "Six bays to choose from, with somebody waiting in each.", "The fight’s on the turntable, and the other four watch.", "Every fighter is drawn again, and fights as they always did.", "Names, bars and keys each have their own place. Your record is kept."), release("1.1", "2026-12-26", "Gloves, canvas, and a bell for each round."), release("1.0", "2026-12-24", FIRST)] },
  exchange: {
    saves: "Your trading account, your charts and the valley’s market",
    releases: [release("3.1", "2026-12-30", "Tabs for everything, and a watch list that holds the world’s markets and the valley’s together.", "Your account is a screen on the bench, with your trades and your money in trays below it.", "The valley’s market has a room of its own, with a blackboard, a clerk and a bell to ring.", "The box for shares can be read when Sparetime is dark.", "Your trades, charts and valley market are as you left them."), release("3.0", "2026-12-30", "A trading hall, with simulated markets in Tokyo, Hong Kong, London and New York that keep their own hours. Currencies, gold, oil and coins too.", "Charts from one minute to one month, with averages, bands, RSI and MACD, and tools to draw on them.", "Open a trading account with play money. Buy, sell, wait for a price, and set a stop and a target.", "Your trades are marked on the candles, and your portfolio keeps every one.", "The valley’s market, its paper and its bell are still here, as you left them."), release("2.0", "2026-12-26", "A trading floor, with a board, a morning paper and a bell.", "Nothing moves until you ring the bell.", "Stories in the paper are settled a few days later, and that’s what moves the prices.", "Some companies pay you for holding them.", "Your market carries on from the day it was on."), release("1.1", "2026-12-24", "Selected buttons are easy to read."), release("1.0", "2026-12-22", FIRST)],
  },
  mothlight: {
    saves: "Your best flight on each night",
    releases: [release("2.0", "2026-12-30", "A place of its own: a back porch after dark, with a lantern hanging for each night, and the moth at the one you’ve chosen.", "The flight fills the screen, with lamps that glow, the valley going by, and a moon that’s fuller each night.", "The words and keys are in the wood, never over the picture, with a wide key to hold.", "Go back to the porch halfway and your flight waits for you.", "The nights, how the moth flies and your best flights are as you left them."), release("1.4", "2026-12-26", "Soft wings, a bell for each light, and the sounds of the night."), release("1.3", "2026-12-25", "Six nights to finish, with breezes, bats and swaying lanterns.", "Until morning: a flight that never ends.", "Land in the middle of a light to make it bright.", "Your best flights are kept."), release("1.2", "2026-12-24", FREE), release("1.1", "2026-12-22", LOOK), release("1.0", "2026-12-20", FIRST)],
  },
  "signal-room": {
    saves: "Your place in the case",
    releases: [release("3.0", "2026-12-30", "A place of its own: the station’s listening desk at night, with a tape machine whose reels turn as you listen.", "Everything you work with is set into the desk: a dial, three knobs, the station cut open room by room, and a clock with hands you can turn.", "A clipboard keeps the case, your notebook and the papers together.", "Article opens The Third Channel itself.", "The case, its recordings and your place in it are as you left them."), release("2.0", "2026-12-25", "Rebuilt around one complete mystery, The Missing Noon, solved by listening.", "The whole case is open to everyone, with no account.", "Tune, clean, place and time a recording, then file your report.", "The old three-channel broadcast is gone."), release("1.3", "2026-12-25", "Three full channels: fifteen minutes each, all on one clock.", "Change channel and time keeps going. Wind the tape back to hear what you missed."), release("1.2", "2026-12-25", "The operator's desk, drawn and moving as you listen.", "The investigation now has four pages, with papers to read and new recordings.", "Prove each finding with two pieces of evidence.", "Your place is kept."), release("1.1", "2026-12-22", LOOK), release("1.0", "2026-12-20", FIRST)],
  },
  "pattern-maker": {
    saves: "Your pattern, and the ones on the line",
    releases: [
      release("2.0", "2026-12-30", "The print room: cut a block, and the paper comes off the roller as you cut.", "Take a piece of anything you made in Pixel Draw and turn it into a pattern.", "Keep more than one. New pegs your pattern on the line, and you can take any of them down again.", "There’s a Redo, and the pattern you had is still in its bed."),
      release("1.3", "2026-12-24", FREE),
      release("1.2", "2026-12-22", LOOK),
      release("1.1", "2026-12-21", "A pattern changed in another tab is no longer overwritten."),
      release("1.0", "2026-12-20", FIRST),
    ],
  },
};

/** An app's releases, newest first, and what it saves here (null when nothing). */
export function appRelease(id) {
  const { saves, releases } = APPS[id];
  return { saves, releases, latest: releases[0] };
}

// A fixed locale and time zone, so the server and the browser write the same day.
const format = (options) => new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
const LONG = format({ year: "numeric", month: "long", day: "numeric" });
export const releaseDate = (date) => LONG.format(new Date(`${date}T00:00:00Z`));
