// Night Post's ten nights. On a letter, what is in [square brackets] is smudged. `name` and
// `house` are the lines of the address; `line` is something written instead of a name. `says` and
// `holds` are the facts that the back, and the shape against the lamp, tell you about who it's for.
// The tests prove that each night has one answer. `after` is what came of it. No React.
export const NIGHTS = [
  {
    id: "1", title: "A wet sack", places: ["cottages"],
    note: "The sack came off the van in a puddle, and half the ink has run. The people are written under each pigeonhole. Never more than one letter a house. — Ines Holm",
    dawn: "Every one of them right. I’ll leave the lamp on for you tomorrow. — I.H.",
    letters: [
      { to: "cottages-2", from: "Alder St", name: "[Mr Tom] Perr[in]", house: "The G[atehou]se", back: "Found in my winter coat. Is it one of yours?", lamp: ["key", "A small key."], says: ["keys"], after: "It opened a cupboard nobody at the Gatehouse remembered. There was a kettle in it." },
      { to: "cottages-1", from: "The hill", name: "[Miss Ada] Perr[y]", house: "[Fern Cottage]", back: "From the school. Forty years you were here, and we still can’t find where you kept the chalk.", lamp: ["sheet", "One sheet, folded once."], says: ["taught"], after: "Miss Perry wrote back one line: behind the globe." },
      { to: "cottages-3", from: "Town", name: "[Joan and Bill] Marsh", house: "[Low End]", back: "With love to all three of you.", lamp: ["boots", "Two knitted boots, very small."], says: ["baby"], holds: ["baby"], after: "One boot fits. The other has been requisitioned by the cat from two doors up." },
      { to: "cottages-4", from: "The valley", name: "[Mr Eli] Marsh", house: "[The Potting Shed]", back: "Nothing on the back at all.", lamp: ["sheet", "One sheet, folded very small."], after: "It was from his brother, two doors down. Eli read it, and put it in a tin." },
    ],
  },
  {
    id: "2", title: "After closing", places: ["street"],
    note: "Alder Street tonight. They all know each other, so half of them don’t bother with a name. If the front is no help, turn it over. If the back is no help, try the lamp. — I.H.",
    dawn: "One of those was mine. Thank you for not saying anything about the stamps. — I.H.",
    letters: [
      { to: "street-1", from: "The valley", name: "[Mr Otto Renn]", house: "The [Bakery]", back: "One cake for a christening, two tiers, by Sunday. J. Marsh", lamp: ["sheet", "A sheet with a drawing of a cake."], says: ["cake"], after: "It came out three tiers. Mr Renn says he lost count, and won’t take the difference." },
      { to: "street-2", from: "The hill", name: "Mrs [Vera Tull]", house: "[The Clock Shop]", back: "This fell out at a quarter past.", lamp: ["cog", "A tiny cog wheel."], holds: ["clocks"], after: "It belonged to the school clock. Lessons have been eleven minutes long since Tuesday." },
      { to: "street-3", from: "Far away", name: "Mrs [Ines Holm]", house: "[The Post Office]", back: "Nothing on the back but a heron, drawn in pencil.", lamp: ["sheet", "One sheet, folded round something thin."], after: "Inside was a green stamp with a heron on it, the only one she didn’t have." },
      { to: "street-4", from: "Alder St", name: "M[r Sid F]enn", house: "[The Barber]", back: "You’ve left that tune in my head again. Please come and collect it.", lamp: ["note", "Four bars of music, in pencil."], says: ["sings"], after: "He sang it louder, so it would find its own way home." },
      { to: "street-6", from: "Alder St", name: "[Miss Clare] Tull[och]", house: "[The Reading Room]", back: "Seven down is wrong. I’m sorry to be the one to say it, and sorrier that it’s in ink.", lamp: ["sheet", "A square cut from a newspaper."], says: ["crossword"], after: "Seven down was “mothlight”. She has changed twelve across to suit it." },
    ],
  },
  {
    id: "3", title: "Mud on the sack", places: ["farm"],
    note: "Mind the farms. Mrs Orchard lives at the Long Barn and Mr Barnes lives at Orchard House, and they’ve been getting each other’s post for thirty years. — I.H.",
    dawn: "Mr Barnes got his own letter this morning. He was so surprised he heard the door. — I.H.",
    letters: [
      { to: "farm-6", from: "Town", name: "[Mr Hal] Barn[es]", house: "Orchard [House]", back: "Enclosed, what we owe you for last year’s apples.", lamp: ["coin", "Two coins, wrapped in paper."], says: ["apples"], after: "Mrs Orchard called round out of habit to swap post. They had tea instead." },
      { to: "farm-1", from: "The forge", name: "[Mrs Nell] Harrow", house: "[The Dairy]", back: "Ma, your gate is done. It squeaks, so you’ll know when it’s me.", lamp: ["sheet", "One sheet with a black thumbprint."], says: ["son"], after: "It squeaks in the key of G. The cows come to it." },
      { to: "farm-2", from: "The hill", name: "[Mr Jack] Harrow", house: "The [Forge]", back: "From the surgery. The ointment goes on the thumb. The thumb does not go on the anvil.", lamp: ["sheet", "One sheet, and the shape of a bandage."], says: ["burned"], after: "He has pinned it up over the anvil, where he can’t see it for smoke." },
      { to: "farm-4", from: "Far away", name: "[Captain Wen] Reed", house: "The [Boathouse]", back: "He dropped it on my bunk the day you left, and I’ve kept it eleven years.", lamp: ["feather", "One long tail feather."], holds: ["parrot"], after: "The parrot looked at it for a long while, and then said a name." },
      { to: "farm-3", from: "The valley", name: "[Mr Amos] Reed", house: "The [Mill]", back: "Only a ring where somebody stood a cup.", lamp: ["sheet", "Two sheets, written close."], after: "The number four will go on stopping. The bus company says it has got used to him." },
    ],
  },
  {
    id: "4", title: "Up the hill in the dark", places: ["hill"],
    note: "The hill letters. They write small up there, and the wind gets into the ink. Two of them are sisters, so read the names twice. — I.H.",
    dawn: "All six chimneys smoking and nobody at my door. That’s how you know it went well. — I.H.",
    letters: [
      { to: "hill-4", from: "The valley", name: "[Dr Noor] Van[ce]", house: "The O[bservator]y", back: "I saw it too, at ten past four. It went over the mill and it made no sound.", lamp: ["sheet", "A sheet with nine dots and a line through them."], says: ["stars"], after: "Dr Vance has drawn it on the big map, very faintly, with a question mark." },
      { to: "hill-5", from: "Town", name: "[Mr Felix] Van[e]", house: "The O[ld Librar]y", back: "I found this in a drawer. I think it’s the one you’re missing.", lamp: ["type", "The round key from a typewriter."], holds: ["typewriter"], after: "He typed “quite” forty times, and then “quiet”, and then stopped." },
      { to: "hill-2", from: "Alder St", name: "[Reverend Ruth] Ames", house: "[The Chapel]", back: "About the drips. I can come any day it isn’t raining.", lamp: ["nail", "Three roofing nails."], says: ["roof"], after: "It rained. The harmonium has been moved six feet to the left." },
      { to: "hill-3", from: "The hill", name: "[Dr Ida] Ames", house: "[The Surgery]", back: "Something is written here, but the rain got to it first.", lamp: ["sheet", "One sheet, folded in a hurry."], after: "It was from her sister, forty yards away. It said: look out of the window. They waved." },
      { to: "hill-6", from: "Far away", line: "Whoever is on tonight", house: "The [Transmitter] H[ut]", typed: true, back: "About those eleven minutes in March. I was listening. I’d like to say what I heard.", lamp: ["sheet", "Eleven thin sheets."], says: ["noon"], after: "Gus read all eleven. He has put them with the others, and drawn the box a little nearer his chair." },
    ],
  },
  {
    id: "5", title: "Guests", places: ["hotel"],
    note: "The Valley Hotel, cellar to attic. Guests never know what floor they’re on and neither do the people who write to them. — I.H.",
    dawn: "Greta says the lift smelled of roses all morning, and nobody will say why. — I.H.",
    letters: [
      { to: "hotel-2", from: "Far away", name: "[Miss Greta] Lun[d]", house: "The Valley Hotel", back: "Thank you, danke, merci, grazie, tack. You will know who it’s from.", lamp: ["photo", "A photograph of a very large family."], says: ["languages"], after: "She answered in all five, and used a sixth for the joke." },
      { to: "hotel-3", from: "Town", name: "[Colonel Hugh] Lun[n]", house: "The Valley Hotel", back: "We thought these were lost with the trunk.", lamp: ["medal", "A medal on a ribbon."], holds: ["medals"], after: "He wore it down to breakfast with the others, and passed the marmalade to everybody twice." },
      { to: "hotel-5", from: "The valley", name: "[Nora and Sam] Lake", house: "The Valley Hotel", back: "This is the one where nobody blinked.", lamp: ["photo", "A photograph of two people on some steps."], holds: ["married"], after: "Nobody blinked, but if you look closely the cake is already on its way to the floor." },
      { to: "hotel-6", from: "Town", name: "[Mr Theo] Lake", house: "The Valley Hotel", back: "I called on Tuesday, but I couldn’t find the right door.", lamp: ["sheet", "One stiff printed card."], after: "A gallery in town wants his painting of the hotel stairs. He sat on the stairs to read it, which seemed only right." },
      { to: "hotel-1", from: "The hotel", line: "The one who keeps us warm", house: "The Valley Hotel", back: "All six floors have signed this.", lamp: ["sheet", "A card with a great many names."], says: ["boiler"], after: "Mr Coles has stood it on the boiler, where it has curled up like the cat." },
    ],
  },
  {
    id: "6", title: "Two rounds in one", places: ["cottages", "street"],
    note: "Bram’s van broke down, so it’s the cottages and the street together. If two holes seem right for a letter, leave it and do the others. One of the two will fill up. — I.H.",
    dawn: "The van is mended. I told them there was no hurry. — I.H.",
    letters: [
      { to: "cottages-5", from: "The sea", name: "[Mrs Dora Finlay]", house: "[Number One]", back: "Ship’s post. Home before the ice, they say, but they said that last year.", lamp: ["photo", "A photograph of a ship, mostly fog."], says: ["sailor"], after: "She answered it by eleven. The ink on hers was hardly dry when it reached you." },
      { to: "cottages-6", from: "Town", name: "[Miss Una Dell]", house: "[Weaver’s]", back: "Your new pair. Do try to sit on them less.", lamp: ["glasses", "Glasses, with lenses like jam jars."], says: ["glasses"], after: "Miss Dell found that the grey blanket she has been weaving since May is green." },
      { to: "street-2", from: "The hill", name: "[Mrs Vera Tull]", house: "The [Clock] Shop", back: "It’s been striking thirteen. We have come to rather like it.", lamp: ["sheet", "One sheet, folded once."], after: "She came, looked, and left it alone." },
      { to: "street-5", from: "The valley", name: "[Rosa and Leo Bright]", house: "The C[orner Café]", back: "Nothing on the back but a thumbprint in jam.", lamp: ["button", "One large coat button."], after: "It went in the box with the lost gloves. By noon somebody had claimed it." },
      { to: "cottages-2", from: "Alder St", name: "[Mr Tom] P[errin]", house: "[The Gatehouse]", back: "It’s the café’s back door again. Same lock, same Leo.", lamp: ["key", "Half of a key."], says: ["keys"], after: "He has cut them three, and kept a fourth on his own hook, marked “Leo”." },
      { to: "cottages-4", from: "The valley", name: "[Mr Eli] Marsh", house: "[The Potting Shed]", back: "The christening is on Sunday. There’s a chair with your name on it. B.", lamp: ["sheet", "A card with a printed border."], says: ["brother"], after: "The chair was empty when the bells began. It wasn’t when they stopped." },
    ],
  },
  {
    id: "7", title: "Wind", places: ["farm", "hill"],
    note: "It’s blown all day and the sack has been over a hedge. Fields and hill together. Watch for the doctors, there are two up there. — I.H.",
    dawn: "Three slates off the chapel and not one letter out of place. — I.H.",
    letters: [
      { to: "farm-6", from: "Far away", name: "[Mr Hal Barnes]", house: "[Orchard House]", back: "Sow this along by the hives. They’ll forgive you by June.", lamp: ["seeds", "Clover seed, sliding about."], says: ["bees"], after: "He sowed it that evening, talking the whole time. He says they heard him perfectly well." },
      { to: "farm-5", from: "The hotel", name: "[Mrs Peg] Orchard", house: "The [Long Barn]", back: "We’ll both be there on Friday. It’s where we met, after all.", lamp: ["photo", "A photograph of a crowded floor."], after: "Mrs Orchard has chalked a small cross on the floor where they were standing." },
      { to: "hill-1", from: "The valley", line: "The headmaster", house: "[The School]", back: "Please excuse Lily for Monday. The pigeon was asleep on her.", lamp: ["feather", "A small gray feather, as proof."], says: ["school"], after: "Excused. The pigeon has been marked present." },
      { to: "farm-1", from: "Town", name: "[Mrs Nell] Harrow", house: "The [Dairy]", back: "First prize again. The judges have asked if you’d like to be one, so that somebody else can win.", lamp: ["rosette", "A rosette."], says: ["cheese"], after: "She said yes, and has given first prize to a cheese she admits she made." },
      { to: "farm-2", from: "The valley", name: "[Mr Jack] Harrow", house: "The [Forge]", back: "The writing stops halfway, as if someone had called them in to supper.", lamp: ["hook", "A bent iron hook."], after: "He straightened it, thought better of it, and bent it back a little more nicely." },
      { to: "hill-4", from: "Alder St", name: "Dr [Noor Vance]", house: "The [Observatory]", back: "I knocked at noon and then remembered. I’ll come after dark. Bring me up to look.", lamp: ["sheet", "One sheet, folded once."], says: ["sleeps"], after: "It was Mr Renn, who is always awake at three. He says Saturn looks underbaked." },
    ],
  },
  {
    id: "8", title: "A Friday", places: ["street", "hotel"],
    note: "Street and hotel. Two houses sing and I can hear both of them from here, so don’t trust the first music you find. — I.H.",
    dawn: "I came in at six and the bulb was still warm. Go home. Well done. — I.H.",
    letters: [
      { to: "hotel-6", from: "Town", name: "[Mr Theo] Lake", house: "The [Valley Hotel]", back: "The one of the stairs has sold. We’d like all the others.", lamp: ["coin", "A folded note, and one coin to hold it still."], says: ["paints"], after: "Three weeks’ rent, paid in full. Then he bought back the one of the stairs." },
      { to: "hotel-5", from: "The fields", name: "[Nora and Sam] Lake", house: "The [Valley Hotel]", back: "Good luck to the both of you from all of us.", lamp: ["seeds", "A twist of wheat."], after: "They’re staying another week. Nobody at the hotel has mentioned the bill." },
      { to: "street-2", from: "The hill", name: "[Mrs Vera] Tull", house: "The [Clock Shop]", back: "It goes backwards now, which it didn’t before.", lamp: ["cog", "A cog with a tooth gone."], says: ["clocks"], after: "It was the mirror. She has turned it to face the other way and charged nothing." },
      { to: "street-6", from: "Town", name: "[Miss Clare] Tull[och]", house: "The [Reading Room]", back: "Rubbed quite clean.", lamp: ["sheet", "One sheet, printed in squares."], after: "They’ve asked her to set the crossword. She has already filled in seven down." },
      { to: "street-4", from: "The hotel", name: "[Mr Sid] F[enn]", house: "[The Barber]", back: "A trim for two on Saturday, please. And not too much off the top.", lamp: ["comb", "A pocket comb."], says: ["hair"], after: "He took too much off the top. They say it feels like flying." },
      { to: "hotel-4", from: "Far away", name: "[Madame Odile Faure]", house: "[The Valley Hotel]", back: "I still can’t sing the last part without hearing you do it properly.", lamp: ["note", "A whole page of music."], says: ["sings"], after: "That night she sang it through to the end. The street stood underneath and forgot what it had come out for." },
      { to: "street-1", from: "The hill", name: "[Mr Otto Re]nn", house: "[The Bakery]", back: "When I walk home at three, yours is the only window lit. I thought somebody ought to thank you.", lamp: ["sheet", "One sheet, folded once."], says: ["early"], after: "There’s a second cup beside the ovens now, at about three." },
    ],
  },
  {
    id: "9", title: "Snow", places: ["cottages", "hill"],
    note: "It’s settling. I’ll have to walk these round, so please send me to each door only once. — I.H.",
    dawn: "Fourteen doors, no, seven. It felt like fourteen. My feet thank you. — I.H.",
    letters: [
      { to: "cottages-1", from: "Far away", name: "[Miss Ada] Perr[y]", house: "[Fern Cottage]", back: "You lent me an atlas when I was nine. I’m writing this from page forty.", lamp: ["leaf", "A pressed leaf, from no tree here."], says: ["taught"], after: "She found the place with her finger. Then she sat down and wrote a letter of her own, to somebody much nearer." },
      { to: "cottages-2", from: "The valley", name: "[Mr Tom] Perr[in]", house: "[The Gatehouse]", back: "It has taken me a long time to write this.", lamp: ["sheet", "One sheet, folded very exactly."], after: "Mr Perrin read it by the door with his coat on. He has not said what was in it. He has bought a stamp." },
      { to: "cottages-3", from: "Far away", name: "[Joan and Bill] Marsh", house: "[Low End]", back: "For the new arrival, who will grow out of it by Thursday.", lamp: ["hat", "A knitted hat, very small."], says: ["baby"], after: "Uncle Eli says it’s too big. Uncle Eli is there most days now." },
      { to: "cottages-6", from: "Town", name: "[Miss Una] D[ell]", house: "[Weaver’s]", back: "Two more like the last, please, in the green you thought was gray.", lamp: ["thread", "A twist of wool."], says: ["loom"], after: "She has started. She has also cleaned her glasses." },
      { to: "hill-2", from: "The hill", name: "[Reverend Ruth] Ames", house: "The [Chapel]", back: "Play something loud on Sunday. I want to hear it from the surgery.", lamp: ["note", "A hymn, with the difficult bar ringed."], says: ["harmonium"], after: "The snow came off the roof in one piece at the second verse." },
      { to: "hill-3", from: "The valley", name: "[Dr Ida] Ames", house: "The [Surgery]", back: "The snow has had this side.", lamp: ["sheet", "One sheet, folded once."], after: "Everyone is better. That was the whole letter. She has framed it." },
      { to: "hill-6", from: "Far away", name: "[Mr Gus Alder]", house: "[The Transmitter Hut]", typed: true, back: "Did you keep the tape from that day? I think that I can tell you what the last sound is.", lamp: ["reel", "A small reel of tape."], says: ["noon"], after: "They played it together down the telephone. It is somebody putting a letter through a door." },
    ],
  },
  {
    id: "10", title: "Behind the wall", places: ["cottages", "farm"],
    note: "They took down the old frame today and there was a letter behind it. It’s been there forty years. It’s in with tonight’s. You’ll know it when you see it. — I.H.",
    dawn: "Forty years late, and you put it in the right hole the first time anybody asked you to. The key to the sorting room is yours. — Ines",
    letters: [
      { to: "cottages-1", from: "40 yrs ago", name: "[Miss Ada] Perr[y]", house: "[Fern Cottage]", back: "Posted the week you started at the school. I put this through the door myself, so that it couldn’t go astray.", lamp: ["ring", "One sheet, and a plain ring."], says: ["taught"], after: "The rain had got at the name, and somebody long ago couldn’t tell a Perry from a Perrin. It fell behind the frame between their two holes. She read it standing up." },
      { to: "cottages-2", from: "The valley", name: "[Mr Tom] Perr[in]", house: "[The Gatehouse]", back: "One word, and an initial. You can’t make out the word.", lamp: ["sheet", "One very small sheet."], after: "The word was yes. The initial was A." },
      { to: "cottages-5", from: "The sea", name: "Mrs [Dora Finlay]", house: "[Number One]", back: "They were right about the ice this time. Off the ship on Friday. Put the kettle on.", lamp: ["sheet", "One sheet, stiff with salt."], says: ["sailor"], after: "She didn’t answer this one the same day. There was nobody left to post it to: he was in the kitchen." },
      { to: "farm-3", from: "Alder St", name: "[Mr Amos] Reed", house: "The [Mill]", back: "In thanks for the use of your wall, these sixteen winters. The drivers.", lamp: ["ticket", "A bus ticket, marked “any day”."], says: ["bus"], holds: ["bus"], after: "He rode it to the end of the line and back, to see what everybody was waiting for." },
      { to: "farm-4", from: "The sea", name: "[Captain Wen] Reed", house: "The [Boathouse]", back: "Washed blank.", lamp: ["sheet", "One sheet, folded into a boat."], after: "It floats." },
      { to: "cottages-4", from: "Low End", name: "[Mr Eli Marsh]", house: "[The Potting Shed]", back: "He held this in his fist all afternoon, so we think it’s for you.", lamp: ["seeds", "One bean."], holds: ["seeds"], says: ["seeds"], after: "It has gone in the best tin, on its own, with a date on the lid." },
      { to: "farm-6", from: "Long Barn", name: "[Mr Hal Barnes]", house: "[Orchard House]", back: "I’ve been knocking for a quarter of an hour. I know you’re in, I can see the bees.", lamp: ["sheet", "One sheet, written against a door."], says: ["deaf", "bees"], after: "He has hung a bell on her side of the hedge and a flag on his. They no longer need the post to get each other’s." },
      { to: "cottages-3", from: "The council", name: "[Joan and Bill Marsh]", house: "Low [End]", back: "To the occupiers.", lamp: ["sheet", "One sheet, with a drawing of a ditch."], after: "They dug it in a day, with the whole valley and two brothers on one spade. It’ll be a dry spring." },
    ],
  },
];
