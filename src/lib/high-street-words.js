// What the shopkeepers say. `empty` when the shop's still to let, `opened` when you take it on, `yours` when you call in, `paid` when it's somebody else's, `done` when it's been done up, `shut` when whoever had it is out, `sold` when somebody's bought it from somebody else.
export const KEEPERS = {
  Sid: {
    empty: "I’ve got the scissors. I’ve got the songs. All I need’s a chair.",
    opened: "First cut’s free. It won’t be the best one.",
    yours: "Sit down, sit down. Any requests?",
    paid: "Short back and sides, and two verses.",
    done: "Now that’s a mirror you can sing into.",
    shut: "I’ll sing on the pavement. They can’t shut the pavement.",
    sold: "New boss, same songs. I should have said that before you paid.",
  },
  Hal: {
    empty: "The bees are ready. The bees have been ready for weeks.",
    opened: "I’ll fetch the jars. Mind the box, it’s humming.",
    yours: "What’s that? Oh, it’s you. Have an apple.",
    paid: "Two jars? I’ll say two jars.",
    done: "They like it. You can tell by the hum.",
    shut: "I’ll walk the bees home. They know the way, they’re only being polite.",
    sold: "I’ll have to introduce you to the bees. One at a time.",
  },
  Jack: {
    empty: "Nails, hinges, buckets. People always need a bucket.",
    opened: "Good. I’d burned my thumb waiting.",
    yours: "Pull up an anvil.",
    paid: "That’ll outlast you, that will.",
    done: "Solid. I’d know, I made half of it.",
    shut: "It’s a good door. It’ll open again.",
    sold: "The door doesn’t care whose it is. Nor do the hinges.",
  },
  Otto: {
    empty: "I’m up at three anyway. I may as well be up at three here.",
    opened: "The oven’s lit. Give it ten minutes and follow your nose.",
    yours: "Take the burnt one, it’s the best one.",
    paid: "Still warm. Don’t sit on it.",
    done: "The twins did the window. Every bun’s facing the same way.",
    shut: "There’s one loaf left. Take it, go on.",
    sold: "Same oven, new apron. What size are you?",
  },
  Ines: {
    empty: "The letters come whether there’s a counter or not.",
    opened: "I’ve put the good stamps at the front.",
    yours: "There’s one here for you. No, that’s a bill.",
    paid: "It’ll be there tomorrow. Friday at the latest.",
    done: "It almost makes you want to write to someone.",
    shut: "I’ll bring yours round by hand.",
    sold: "I’ll need you to sign for it.",
  },
  Tomas: {
    empty: "Bring me something broken and I’ll bring you a shop.",
    opened: "It hums a bit. That’s the building, not the radio.",
    yours: "Have you tried leaving it alone?",
    paid: "It only wanted a valve, and a talking-to.",
    done: "You can hear Alder Street from the pavement now.",
    shut: "It isn’t broken. It’s only switched off.",
    sold: "I’ll tune it to whatever you like.",
  },
  Nell: {
    empty: "Forty cows, and nowhere to put a cheese down.",
    opened: "That one won a rosette. That one ate a rosette.",
    yours: "Try this. Don’t ask, just try it.",
    paid: "It’s supposed to smell like that.",
    done: "Look at it. You’d think we’d planned it.",
    shut: "The cheese comes with me. So does the smell.",
    sold: "You’ve bought the smell as well, you know.",
  },
  Odile: {
    empty: "Thirty hats, my dear, and not one window.",
    opened: "At last. The green one goes in the middle.",
    yours: "Turn round. No. Take it off again.",
    paid: "It isn’t too much. You are too little.",
    done: "Now it’s a stage.",
    shut: "I am not closing. I am between acts.",
    sold: "A new owner. Stand up straight, they notice.",
  },
  Ottoline: {
    empty: "Everything in there was somebody’s. It could be somebody’s again.",
    opened: "If it ticks, it’s for sale. If it doesn’t, it’s cheaper.",
    yours: "I found your umbrella. I’ve sold it, but I found it.",
    paid: "No reasonable offer understood.",
    done: "You can see the back wall! I’d wondered about that.",
    shut: "I never throw anything away. That goes for shops.",
    sold: "Sold! It’s the first time I’ve been in the window.",
  },
  Felix: {
    empty: "The books are in boxes. They’re being very good about it.",
    opened: "I’ve only sorted as far as B. It’s been a lovely week.",
    yours: "Quietly, there’s someone on the last page.",
    paid: "Tell me how it ends. I never sell the ones I’ve finished.",
    done: "A ladder on wheels. I may never come down.",
    shut: "I’ve marked the page.",
    sold: "I’ve moved my bookmark to your side.",
  },
  Ida: {
    empty: "People will keep having elbows.",
    opened: "Bottles up, cat out. We’re open.",
    yours: "You look well. Don’t let it go to your head.",
    paid: "Twice a day, with food, and no accordion.",
    done: "It cures people just to look at it.",
    shut: "Early night, warm milk, and try again in the morning.",
    sold: "You’ll want something for the shock. Second shelf.",
  },
  Vera: {
    empty: "I’ve been standing outside since nine exactly.",
    opened: "All forty of them agree. I’ve seen to that.",
    yours: "You’re four minutes late. Sit down.",
    paid: "It was only the spring. It’s always the spring.",
    done: "Listen. That’s what one o’clock should sound like.",
    shut: "I’ve stopped them all at the same minute. It seemed kind.",
    sold: "Under new management at eleven minutes past. I’ve written it down.",
  },
  Rosa: {
    empty: "Leo’s polished the pot. There’s nothing to put it on.",
    opened: "It’s brewed. It’s been brewing since you started round.",
    yours: "Your chair’s free. It’s always free, it wobbles.",
    paid: "And a slice for the walk?",
    done: "There’s a queue. Leo’s gone to look at it.",
    shut: "I’ve left the pot warm. Sit down a while.",
    sold: "Leo’s doing the sign again. He can spell most of it.",
  },
  Clare: {
    empty: "Forty seats, all facing a dark wall. It could be very restful.",
    opened: "Row F is the good one. Quiet, please.",
    yours: "It’s started. Mind the step.",
    paid: "One seat. No rustling.",
    done: "New curtains. They make no sound at all.",
    shut: "House lights up. Mind the step on your way out.",
    sold: "New name over the door, same film inside.",
  },
};
/** Who plays when there's nobody else to: they're the valley's own. */
export const NEIGHBOURS = ["Joan", "Amos", "Peg"];
export const PLACE_WORDS = {
  clock: [null, "It’s kept good time since Vera went up with an oil can."],
  yard: ["Jack", "Paint, planks and the long ladder. Half price, as you’ve come all this way."],
  green: ["Peg", "You’ve sold every jar on the stall. Have a sit-down."],
  bus: ["Abel", "Number four, all the way round. Where shall I put you off?"],
};
export const CLOSING = {
  you: [
    ["Peg", "I counted it twice, and then I had Amos count it. It’s yours."],
    ["Radio", "That’s the street shut for the night. Whoever’s got the bunting up, well done."],
  ],
  Joan: [["Joan", "I only kept them nice. It adds up, keeping things nice."]],
  Amos: [["Amos", "I just kept opening doors. Somebody had to have the keys."]],
  Peg: [["Peg", "Well, I never. I’ll put the kettle on, and nobody’s paying for theirs."]],
  person: [["Radio", "That’s the street shut for the night, and there’s a light still on at the best end of it."]],
  last: {
    you: [
      ["Peg", "There’s one light on in the whole street, and it’s yours. I came to see."],
      ["Radio", "Everybody else is on the green with a flask. They’ve kept you a cup."],
    ],
    Joan: [["Joan", "I didn’t do anything clever. I just kept the step swept."]],
    Amos: [["Amos", "All those doors, and it only took one staying open."]],
    Peg: [["Peg", "I’ve left the light on so you can all find your way over."]],
    person: [["Radio", "One light left on the High Street tonight, and everybody else on the green with a flask."]],
  },
  tied: [["Radio", "It’s the same to the penny. They’ve gone to the tea rooms to argue about it."]],
};
/** When somebody goes who never had a shop to shut. */
export const NOTHING_TO_SHUT = "There’s room on the green, and there’s tea in the flask.";
/** What a neighbour says to an offer for one of theirs. */
export const TO_AN_OFFER = {
  Joan: { sells: "Look after it, won’t you? Mind the step, I’ve just swept it.", keeps: "Not that one. I’ve only just got it how I like it." },
  Amos: { sells: "Done! There’s always another door.", keeps: "Not today. I’ve lost the key to that one." },
  Peg: { sells: "Oh, go on. I’ll put the money in the teapot.", keeps: "I couldn’t. They look so nice in a row." },
};
/** Whoever's behind the counter, while the shop's being bought over it, and when it isn't after all. */
export const OVER_THE_COUNTER = { asked: "Don’t mind me. I only work here.", kept: "Good. I’d only just learned how you like things." };
