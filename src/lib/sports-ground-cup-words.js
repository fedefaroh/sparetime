// What everybody says in the clubhouse. A line is [who, what], and "Radio" is Alder Street. They remember last night, and who's got the mug. No React.
import { NIGHTS, TEAMS, chances, leaders } from "./sports-ground-cup.js";
const BEFORE = [
  [
    [["Eli", "I’ve brought broad beans, for whoever wants some. For after."], ["Finlay", "I’ve been here since four."]],
    [["Wen", "Hal’s left a jar of honey on the step. I think it’s so we’ll go easy on him."], ["Joan", "We won’t, though."]],
  ],
  [
    [["Joan", "Vera’s mended the clock over the door. She did it before she said hello."], ["Finlay", "Otto’s been up since three, and he still brought rolls."]],
    [["Finlay", "Sid offered to cut my hair first. I said after."], ["Eli", "That’s how he gets you to sit down."]],
  ],
  [
    [["Wen", "Lou’s parked the fuel lorry across the whole road."], ["Ines", "Bea’s lit the runway, in case we got lost on the way."]],
    [["Joan", "Birdie came over with the mail, and waved with a wing."], ["Finlay", "I waved back with everything I’ve got."]],
  ],
  [
    [["Ines", "Edie was humming when I came past the sawmill."], ["Finlay", "That’s good, isn’t it?"], ["Ines", "Then she stopped."]],
    [["Finlay", "Rowan’s swept all the paths for us."], ["Ines", "That’s because it’s where your ball goes."]],
  ],
  [
    [["Eli", "Everybody at the station’s running tonight, so it’s only the night desk on the radio."], ["Joan", "She said good luck. To both sides."]],
    [["Finlay", "Dot’s been tapping on the table all through tea."], ["Eli", "In fours. I’ve been counting."]],
  ],
];
/** Last night, the evening after. */
const SINCE = {
  farms: { won: [["Wen", "Jack shook my hand last night. I can nearly feel it again."]], lost: [["Joan", "Never mind last night. Peg’s sent a cake."]], pensWon: [["Joan", "I still don’t know how you put that last one in."], ["Finlay", "Nor do I."]], pensLost: [["Finlay", "I’ve been thinking about that penalty."], ["Joan", "Well, don’t. Have a roll."]] },
  town: { won: [["Finlay", "Sid didn’t say a word last night. And he cuts hair."]], lost: [["Ines", "Never mind Town. They did go to bed at seven, all three of them."]] },
  airfield: { won: [["Wen", "Lou drove us all home last night. In the fuel lorry. I sat on the bonnet."]], lost: [["Wen", "My shoulder’s still talking about Otis."]] },
  forest: { won: [["Ines", "Edie hummed all the way home last night. She never minds losing."]], lost: [["Finlay", "I found my ball from last night. It was in the sawmill."]] },
};
const LAST = { ours: ["Ines", "It’s ours, whatever happens tonight. I’d like to run anyway."], win: ["Ines", "If we win this one, it’s ours."], listen: ["Ines", "Let’s win this one. Then we’ll put the radio on, and see."], gone: ["Ines", "It won’t be ours this time. I’d still like to run."] };
/** The people you've just played, putting their heads round the door. */
const AFTER = {
  farms: { won: ["Peg", "Well. You’re all coming on Friday, and you’re bringing your own cake."], lost: ["Hal", "Is it over? Did we win?"] },
  town: { won: ["Vera", "Very good. I’d say you were nearly on time."], lost: ["Otto", "There are rolls. I made enough for either way."] },
  airfield: { won: ["Tam", "I saw every one of those throws coming. It didn’t help."], lost: ["Birdie", "I’ll take the score round with the mail. Or I could drop it somewhere."] },
  forest: { won: ["Rowan", "That last one came off the old pine. I’ll be having a word with it."], lost: ["Edie", "You should try humming."] },
  mast: { won: ["Clement", "I’ll have to read that out in the morning. Slowly, I think."], lost: ["Maud", "Good race. I’m off up the mast, then. Somebody has to."] },
};
const NAILS = [["Joan", "There’s a nail for the picture. I put in five."], ["Eli", "That’s two up."], ["Wen", "Left a bit. No. The other left."], ["Ines", "One nail to go."], ["Joan", "That’s all five nails."]];
const HOME = {
  farms: ["Peg", "It’ll be on the dresser, by the good plates. Come and see it."], town: ["Otto", "We’ll keep it by the ovens. It’ll never have been so warm."],
  airfield: ["Bea", "It can go up in the tower, where everybody can see it."], forest: ["Edie", "We’ll put it by the window, so it can see the trees."], mast: ["Dot", "It can go on the piano. I’ll try not to make it rattle."],
};
const list = (names) => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
export const up = (words) => words[0].toUpperCase() + words.slice(1);
/** What's said before an evening. `turn` is how many weeks there have been, so the next one isn't the same. `holder` is who has the mug. */
export function before(week, turn, holder) {
  const n = week.evenings.length;
  const lines = [];
  if (n) {
    const { won, score } = week.evenings[n - 1];
    const said = SINCE[NIGHTS[n - 1].foe];
    lines.push(...((score[0] === score[1] && said[won ? "pensWon" : "pensLost"]) || said[won ? "won" : "lost"]));
  }
  else if (holder) lines.push(holder === "harbour" ? ["Ines", "It’s still ours. I gave it a wash."] : ["Ines", `It’s still with ${TEAMS[holder].the}. You can see the ring in the dust where it goes.`]);
  lines.push(...BEFORE[n][(turn + n) % 2]);
  if (n === NIGHTS.length - 1) lines.push(LAST[chances(week)]);
  return lines;
}
function told({ won, score }, pair) {
  const [winner, loser] = [won, pair.find((id) => id !== won)].map((id) => TEAMS[id].the);
  return score[0] === score[1] ? `${up(winner)} and ${loser} finished level, ${score.join(" – ")}, and ${winner} had it on penalties.` : `${up(winner)} beat ${loser}, ${score.join(" – ")}.`;
}
/** Once tonight's is over. */
export function after(week) {
  const n = week.evenings.length - 1;
  const { won, others } = week.evenings[n];
  return [AFTER[NIGHTS[n].foe][won ? "won" : "lost"], NAILS[n], ["Radio", others.map((one, i) => told(one, NIGHTS[n].others[i])).join(" ")]];
}
/** Tonight's ended level. */
export const drawn = (week) => [["Radio", `Harbour and ${TEAMS[NIGHTS[week.evenings.length].foe].the}, level at ${week.held.score.join(" – ")}. Penalties, everybody.`], ["Joan", "Three each. Then we just keep going until somebody doesn’t."]];
/** Harbour and somebody else have won as many as each other. */
export const tied = (week) => [["Radio", `So that’s Harbour level at the top with ${list(leaders(week).filter((id) => id !== "harbour").map((id) => TEAMS[id].the))}.`], ["Ines", "Penalties, then. For the mug."]];
/** The last night. */
export function end(week) {
  if (week.winner === "harbour") return [["Joan", "Go on. It goes where the ring is."], ["Wen", "It’s got a chip in it."], ["Eli", "It’s always had a chip in it."]];
  const { the } = TEAMS[week.winner];
  const top = leaders(week);
  return [...(top.length > 1 && !top.includes("harbour") ? [["Radio", `${up(list(top.map((id) => TEAMS[id].the)))} were level at the top, so they went out and took penalties. ${up(the)} have it.`]] : []), HOME[week.winner], ["Joan", "We’ll leave the ring in the dust, for next time."]];
}
