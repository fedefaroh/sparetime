import Paper from "@/components/sparetime/chat/Paper";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import { GAMES } from "@/lib/chat-games";

const INK = 0.07, WHITE = 0.98, GREY = 0.62;
// A small drawing for each, 30 by 30: something under a cloth, an open book, two doors, and an hourglass.
const DRAW = {
  twenty(l) { l.shape([[5, 26], [8, 11], [12, 5], [18, 5], [22, 11], [25, 26]], INK); l.shape([[6.5, 25], [9.4, 11.5], [12.8, 6.4], [17.2, 6.4], [20.6, 11.5], [23.5, 25]], (x) => (x > 18 ? GREY : WHITE)); for (const [a, b] of [[11, 14], [15, 16], [19, 13]]) l.line(a, b, a - (15 - a) * 0.3, 24, 0.4); l.rect(2, 26, 26, 2, INK); },
  story(l) { for (const s of [-1, 1]) { l.shape([[15, 9], [15 + s * 13, 6], [15 + s * 13, 23], [15, 26]], INK); l.shape([[15 + s, 10.4], [15 + s * 11.8, 7.8], [15 + s * 11.8, 21.6], [15 + s, 24.2]], s < 0 ? WHITE : 0.82); for (let i = 0; i < 4; i += 1) l.line(15 + s * 3, 13 + i * 3, 15 + s * 10, 11.6 + i * 3, 0.4); } l.rect(14, 9, 2, 17, INK); },
  rather(l) { for (const x of [2, 17]) { l.rect(x, 4, 11, 23, INK); l.rect(x + 1, 5, 9, 21, x > 9 ? 0.3 : WHITE); l.rect(x + 3, 7, 5, 7, x > 9 ? 0.52 : GREY); l.rect(x + 3, 16, 5, 8, x > 9 ? 0.52 : GREY); l.rect(x + 8, 15, 1, 2, x > 9 ? WHITE : INK); } l.rect(0, 27, 30, 2, INK); },
  minutes(l) { l.shape([[7, 5], [23, 5], [16, 15], [23, 25], [7, 25], [14, 15]], INK); l.shape([[9, 6], [21, 6], [15, 14.4]], WHITE); l.shape([[9, 24], [21, 24], [15, 15.6]], WHITE); l.shape([[11, 9], [19, 9], [15, 14.4]], GREY); l.shape([[10, 24], [20, 24], [15, 20]], GREY); l.rect(15, 14, 1, 8, GREY); for (const y of [2, 25]) l.rect(5, y, 20, 3, INK); },
};

/** What there is to do together, on the paper. */
export default function ToDo({ plan, place, part, onPlay }) {
  return (
    <Paper plan={plan} place={place} box={plan.sheet} part={part} label="Something to do">
      <h2>Something to do together</h2>
      <ul className="st-chat-do">
        {GAMES.map(([id, name, what]) => <li key={id}><button type="button" onClick={() => onPlay(id)} className="st-hand"><Drawn w={30} h={30} scale={plan.scale} draw={DRAW[id]} /><span><b>{name}</b>{what}</span></button></li>)}
      </ul>
    </Paper>
  );
}
