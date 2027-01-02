// What each app's page says about using it, and which other apps it goes well with.
// Steps are what a person does, in order, using the words on the app's own buttons.
// A reason in goesWith is written for the page it sits on: why open that one as well.
export const APP_GUIDES = {
  falcon: {
    steps: ["Press Fly to let it go. Then tap, click or press Space to beat its wings.", "Slip through each gap. They get narrower as you go.", "Press Stop whenever you like."],
    goesWith: { mothlight: "A slower flight, after dark.", dice: "Another one that takes a few minutes." },
  },
  hangman: {
    steps: ["Go to the shed and choose a crate of words, and how hard.", "Guess a letter: press its tag, or type it.", "Stuck? Ask for the clue. It costs one piece of the scarecrow."],
    goesWith: { "tic-tac-toe": "Another quick one for two at one screen.", internet: "More of the valley the words come from." },
  },
  dice: {
    steps: ["Hold the well to shake the dice, and let go to throw them. Or press Roll.", "Tap a die to keep it, then roll the rest.", "Choose Pig, The Point, Shut the Box or Five Dice at the top for a game. The rules are on the lid."],
    goesWith: { "tic-tac-toe": "Roll to see who goes first.", radio: "Something low to play to." },
  },
  cards: {
    steps: ["Choose a game at the top. Solitaire is dealt and ready, and Rules opens the case to show how it goes.", "Drag a card, or press it and then press where it goes.", "Stuck? Press Hint or Undo. There’s no limit on either."],
    goesWith: { radio: "Something low to play to.", dice: "More for a quiet table." },
  },
  lamplight: {
    steps: ["Choose a house on the lane and press a room to put a lamp in it, or drag one from the cart. Press again for a cross that says no lamp, or draw a row of them with the chalk.", "Light every room without two lamps shining on each other. A wall with a number has that many lamps beside it.", "Stuck? Press Hint and it tells you what follows, and why."],
    goesWith: { radio: "Rain at the window while you think.", "signal-room": "Another quiet thing to work out." },
  },
  "night-post": {
    steps: ["Take a night’s sack from the shelves. Read what’s left of the address, then turn the letter over or hold it to the lamp.", "Drag the letter into the pigeonhole you think it’s for, or press the hole. Each one tells you who lives there and what they’re known for.", "When every letter has a house, send the round. By morning you can follow it from door to door and hear what came of them."],
    goesWith: { lamplight: "Light the same houses you deliver to.", radio: "Something low, for a night shift." },
  },
  "music-box": {
    steps: ["Press a strip to put it in the box, or carry it up to the stage. Turn the crank, press Play, or pull the paper to the left, and the scene moves with the notes.", "Press the stars to play them, or run along them. Press what’s in the middle of the stage to give it a push.", "For a tune of your own, press Your strips, then a new one, and press the paper to punch holes. High notes are at the top. Press a bar’s number to copy it, so a good bit can come round again."],
    goesWith: { "pixel-draw": "Make the picture that goes with the tune.", "pattern-maker": "Another thing that’s better repeated." },
  },
  windowsill: {
    steps: ["Press a pot to choose it, then a tool to use on it, or carry the tool to any pot. Seeds opens the tin, for an empty pot.", "Come back tomorrow, or whenever you like. Plants only grow on the water they have, and wait when it’s gone.", "When one’s full grown, pick from it for the book, or give it away. Drag a pot to stand it somewhere else, or hold Shift and press Left or Right."],
    goesWith: { "night-post": "The same people. You’ll know them when they write.", radio: "Something on while you water." },
  },
  "night-drive": {
    steps: ["Choose Night Shift or Just Drive, or hold Up and drive down either road yourself. In Night Shift you pick a job from the list. In Just Drive, Car, Road and Sky under the picture change what you’re taking out, and where. Then press Drive. Up goes, Down brakes, Left and Right steer. Space is the handbrake. On a phone the left thumb steers, the right side brakes, and the car goes by itself. A controller works too: the left stick steers, the right trigger goes and the left one brakes.", "The car goes where you point it, and keeps going that way when you let go: the road won’t hold you on it. Tap to turn a little, and hold to turn a lot. Slow down before a bend, then turn, then go. If the back slides out, steer the way you want to end up. Snow and storms need more room. Where there’s open ground you can drive out onto it, and across the old runways.", "In Night Shift, two bright work lamps mark the next place to go: drive between them, or stop beside them if it says stop. Be there before the time runs out and the job’s done. You can finish late, or after a pause, but it won’t be marked done. In Just Drive, go either way round, keep a night you like, and leave whenever you want: the drive waits for you. You can turn round on any road, yours too: just drive round, or where it’s narrow stop, then hold Down and a direction. Press Sky to change the weather while you’re out, and How it drives, there or under More, for the traffic, the grip and the rest. V changes where you see from. From inside, press the dashboard for Radio. Build your own car in the Garage, under Car: press a part of it to change that part, drag to turn it, and Save when you’re happy. Photograph it takes its picture, in the Garage, on paper or out on a road, and keeps it. Make your own road in the Road Maker, under Road: add pieces, press one to change it, drag its ring to bend it, and press Join it up to bring it home."],
    goesWith: { radio: "Night Train was made for this.", mothlight: "Another one that’s all about timing." },
  },
  "high-street": {
    steps: ["Choose who’s playing, then press Open the street. On your turn pick up the dice and throw them, or just press them, and choose where to walk: one dice, the other, or both. The places you can reach stay lit in the town. Take hold of yourself and walk there, press the place, or use its button or number key.", "You get one job a turn: open the shop you’ve stopped at, do up one of yours, or offer to buy the one you’re in from whoever has it. They can only say no once a day. Pull the shutter up to open a shop, and brush across it to do it up, or use the buttons. Shops next door to each other charge more, the builder’s yard does the work for half price, the bus takes you to any shop you like, and the letting office has the keys to every empty one. The crossing makes you miss a turn, once. Press any place to see inside it and talk to whoever keeps it, or a purse to see where the money went.", "In Till Nine the street shuts after twelve rounds, or twenty-four. Your money and what each shop cost to open are added up, and the best street wins. What you spent doing shops up isn’t counted, so do it while there’s time for it to pay. In Last One Standing the street opens again every morning. From Tuesday both ends of town take rates as well as paying you, and the board on the tower says how much. End two turns running with nothing, or reach $50 on the slate, and you’re out. The last one left has it."],
    goesWith: { "night-post": "The same valley, after the shops have shut.", radio: "Alder Street, while the neighbours think." },
  },
  blackout: {
    steps: ["You’re on the hill, and every place in the valley has its name up. Point your torch at one, with the mouse, the arrow keys or a tap, and press it to go there. You get there first and see who you’re up against, and that’s where you choose how hard it is: Easy, Medium or Hard. On the maps you also choose how many there are and whether the lights are on, under Options if there isn’t room for it all. Last One Up is everybody against everybody, and you choose how many: press somebody to send them home, and the cross they leave to call them back. Teams is you and four others, in white armbands, against five, or fewer on each side, and the first to 10, 25 or 50 wins. Dead Hours, at the churchyard, is zombies, who come out of the doorways every time the clock strikes, and you last until morning on the rounds you can find. Shoot a leg and that one has to crawl; shoot an arm and it has less to grab with. While it’s quiet, hold E at a doorway or an empty window to board it up: they pull the boards off one at a time, and you’ll hear which way in is going. Each time it goes quiet, somebody’s lit a lantern in one of the shut shops: look for the bright windows, run at the door to get in, and press E on the counter for a better gun, or a part that goes on the one in your hands. From two o’clock there’s a singer in a long pale dress who keeps back and calls the others to you: shoot while they’re breathing in, and it stops. At five the smith gets up, far bigger than anybody, and boards don’t hold them. You’re quicker, so keep moving. In the shed, take a gun for your hands and one for your belt off the wall, fit something to each if you like, and go out. Or press Practice first, for the yard behind the shed: a small board in the corner shows where your shots landed, and E, wherever you’re standing, opens the gun wall. The strip along the top points to where you’re going, and shows who’s just hit you.", "W A S D walks and the mouse looks round. Right-click aims and a click shoots; How to Play has how quick it all is, and whether you hold to aim or press. Space jumps, C gets you down behind something, Q changes guns, R reloads, F is the torch, E is for switches, for boxes, for pushing zombies off, and for taking somebody down quietly from behind, G throws a bottle, and T tells you what there is to do, in the top corner. With a controller, the sticks walk and look, the left trigger aims and the right one shoots, and the name of every other button is on the thing it’s for; How to Play has them all. Who got whom is on the list at the bottom left. At the airfield, anything between you and the control tower hides you from the searchlight, which shows up whoever it stops on, them as well as you. Walk into a door to open it, or run at it to kick it in. Shots go through a wooden one. Without a mouse, look with the arrows, aim with / and shoot with Enter. On a phone the left thumb walks, a drag on the picture looks round, and the rest are buttons.", "In Teams there’s a white mark over each of the ones with you, and when you go down you’re back in a moment. They can’t see you well in the dark, but your torch and your shots give you away. If you’re hit, get behind something for a few seconds. P or Escape stops the night, and going home keeps it as it is until you leave Sparetime."],
    goesWith: { "high-street": "The same street, with the lights on.", radio: "For the walk home." },
  },
  plot: {
    steps: ["Three ways in. Quiet is a field to dig, plant and build in, and nothing hurts you. Survival starts you with nothing, and things come out at night. Creative gives you everything there is, and you can fly. Each has land of its own, kept apart from the others.", "W A S D walks, the mouse looks round, Space jumps and Shift runs. Hold click to dig, or to hit what’s in front of you, and right-click to lay, use, eat or open. 1 to 9 picks what’s in your hand. E opens your pockets, where things are made, and X holds the best tool you’ve got for what’s in front of you. Q changes the shape of what you’re laying, and R turns it. Without a mouse, look with the arrows, dig with Enter, lay with V and open with F. On a phone the left thumb walks, a drag on the picture looks round, and the rest are keys on the wood.", "In Survival, cut a tree first. Logs make boards, boards make a workbench, and the bench makes tools. Be indoors with a light before eight. Along the top are your pockets, goals, a guide with every key in it, a map to put a flag on, and settings, where you choose how many monsters there are, which can be none. Opening any of them stops the game. Everything’s saved as you go."],
    goesWith: { windowsill: "For growing something you can keep indoors.", radio: "For company while you build." },
  },
  "sports-ground": {
    steps: ["You’re looking down at all of it from the hill. Press a place, or its name, and you’ll walk down to it; the arrow keys go from one to the next. Back up the hill brings you back. How to play is on the scoreboard, with everybody who’s playing. If it’s your first time, choose Practise first: it’s a few short turns with nobody rushing you.", "Arrows run and Space sprints. A passes, and S shoots: in soccer hold it for power, and in basketball hold it to jump and let go at the top. In football choose a play first with the left and right arrows, then S snaps it, A throws and S sidesteps. In golf the arrows aim, A changes who’s hitting, and you hold S and let go to swing. On the track you run by yourself: hold Space to run harder, S jumps a hurdle or leans at the line, and A hands over the baton. In baseball S swings when you bat, with an arrow held to choose where, and A sends your runners on; when you pitch, the arrows aim, S throws a fast one and A a slow one, and out in the field S throws to a base. On a phone there’s a stick for your left thumb and three buttons for your right.", "When the other side has the ball, A changes who you are and S takes it off them. In basketball S also jumps to block a shot, and in football it tackles, or jumps to stop a throw. For The Cup, press the clubhouse. It’s one match an evening, and it’s saved after each one. If a match ends level there are penalties: yours are the same as the ones at the goal, and theirs you can only watch."],
    goesWith: { roundhouse: "The other place to go when you want a match.", radio: "Something for the walk home." },
  },
  chess: {
    steps: ["Open the box to choose the computer or a friend. Press any piece in it to see how that one moves.", "Press a piece to see everywhere it can go, then press where it goes. Or drag it there.", "Press Undo to take a move back."],
    goesWith: { radio: "Something quiet to think to.", "tic-tac-toe": "For when a whole game is too long." },
  },
  roundhouse: {
    steps: ["Go in by the door for how you want to fight, then choose who you are and who you’re up against.", "Move with the arrow keys and hold Down to block. A strikes, S throws, and D is your special. On a phone, use the buttons under the picture.", "Strikes beat throws, throws beat blocks, and blocks beat strikes. Win two rounds."],
    goesWith: { falcon: "Another test of timing.", chess: "A slower fight for two." },
  },
  exchange: {
    steps: ["Choose something from the board to see its chart. Press its eye to keep it on your watch list.", "Press Buy or Sell. The first time, you open an account with play money.", "Follow your trades on the candles, and in your account."],
    goesWith: { notes: "Write down who turned out to be right.", radio: "Company while you wait for a price." },
  },
  "sparetime-chat": {
    steps: ["Press Change them. Start from one of the People, then change anything you like: turn the pages with the arrows, and press Shade for a lighter or darker one.", "Say something, or press Do something for games and things to talk about. Press them, the sky and the things around them too.", "Their book shows everything they know about you. Cross out whatever you like."],
    goesWith: { notes: "Keep what they write down for you.", radio: "Something on low while you talk." },
  },
  bulletin: {
    steps: ["Read down from the newest pin to the line where you left off.", "Press New pin to write one, on the paper you like.", "Press You, then Change your page, to do up a wall of your own."],
    goesWith: { radio: "Share the station you’re listening to.", "pixel-draw": "Draw your own picture for your page." },
  },
  mothlight: {
    steps: ["Press a lantern on the porch to choose a night, and press it again to fly.", "Hold to climb, on the key, the picture or Space. Let go to come down onto the next lamp.", "Land in the middle to make it bright."],
    goesWith: { falcon: "A faster flight, with no end to reach.", radio: "A night station to fly to." },
  },
  "signal-room": {
    steps: ["Press Play and turn the dial until you find the lost minutes.", "Clean the tape with the three knobs, press a room to hear it, then set the clock to when it happened.", "The clipboard keeps your notebook and the station’s papers. Use them to file your report, and press Hint whenever you’re stuck."],
    goesWith: { internet: "Alder Street has a site of its own, and it kept the letters.", radio: "Hear what the valley’s stations sound like now." },
  },
  "pattern-maker": {
    steps: ["Fill squares on the block, and watch the paper print. Repeat, Mirror and Rotate change how it’s laid out.", "Press Drawing to use a piece of something from Pixel Draw.", "Press New to peg it on the line, or Save to keep it as a picture."],
    goesWith: { "pixel-draw": "Draw something there, and use a piece of it here.", radio: "Something quiet to make things to." },
  },
  notes: {
    steps: ["Press New journal, choose how it looks and type its name on the label.", "Open it and press New page. It saves as you type.", "Use Loose pages for anything that doesn’t need a journal."],
    goesWith: { calendar: "For words that belong to a day.", radio: "Rain and a piano to write to." },
  },
  calendar: {
    steps: ["Press a day on the calendar, and its leaf comes up.", "Write on the lines. It saves as you type.", "Press the month’s name for the whole year, or Find to look for a word you wrote."],
    goesWith: { notes: "For words that don’t belong to a day.", clock: "For things that have to ring." },
  },
  clock: {
    steps: ["Pick up what you need along the bench: the clock, the alarm clock, a sandglass or the stopwatch.", "Press one on the shelves to hold it, or add a city, an alarm or any length of time.", "Leave Sparetime open so it can ring."],
    goesWith: { calendar: "For days, where this is for hours.", radio: "It has a sleep timer of its own." },
  },
  calculator: {
    steps: ["Press the keys, or type. = or Enter prints the sum on the paper.", "Press an answer on the paper to use it again, or write a word beside it.", "Pick up the bill to split it, the scales to convert, or the blocks to count days."],
    goesWith: { notes: "Somewhere to keep the answer.", exchange: "For working out what you can afford." },
  },
  internet: {
    steps: ["Press a place on the map, or drag the cord to its socket on the board.", "Follow the links, or type an address or a word to look for. Touch the pictures too.", "Press Keep to put a page in the drawer, and Kept pages to find it again."],
    goesWith: { "signal-room": "The story behind Alder Street’s missing noon.", radio: "Leave a station on while you wander." },
  },
  "pixel-draw": {
    steps: ["Pick something up from the bench: the pencil, the eraser, or ink to fill a shape. Mirror draws both halves at once.", "Press New to peg your drawing on the line and start a clean page. Press one on the line to take it down.", "Press Save to keep it as a picture."],
    goesWith: { "pattern-maker": "Turn a small drawing into a whole pattern.", radio: "Something quiet to draw to." },
  },
  "tic-tac-toe": {
    steps: ["Choose who you play: Easy, Medium, Hard or a friend beside you.", "Press a square to draw your mark on the glass. Three in a row wins.", "Wipe the glass for a new round. While you wait, drag a finger to draw."],
    goesWith: { chess: "For when you have longer.", hangman: "Set a word for the person beside you." },
  },
  radio: {
    steps: ["Press Play, then press a station’s name, drag the needle or turn the Tuning knob.", "Go home, or into another app, and it keeps playing. At home it’s the radio on the sill.", "If you’re drifting off, press 15, 30 or 60 under the glass. The glass says when it’ll stop."],
    goesWith: { notes: "Something to do while it plays.", "pixel-draw": "Something to do with your hands." },
  },
  video: {
    steps: ["Pick a clip from the shelf.", "Press play."],
    goesWith: { radio: "It waits while a clip plays, then carries on." },
  },
};
