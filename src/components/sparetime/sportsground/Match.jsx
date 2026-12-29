import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Board, { Sides } from "@/components/sparetime/sportsground/Board";
import { KeyBar, Manual, Thumbs } from "@/components/sparetime/sportsground/Controls";
import Levels from "@/components/sparetime/sportsground/Levels";
import Slate from "@/components/sparetime/sportsground/Slate";
import Squads from "@/components/sparetime/sportsground/Squads";
import { MATCH_SPORTS } from "@/components/sparetime/sportsground/sports";
import { useHands } from "@/components/sparetime/sportsground/useHands";
import { besideBoard, useEscape, useYard } from "@/components/sparetime/sportsground/useYard";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { Light } from "@/lib/night-drive-light";
import { comeBack, createGame, createPractice, hasBall, keepGame, keptGame, lessonNow, play, playOn, shownIn } from "@/lib/sports-ground-game";
import { eveningOf } from "@/lib/sports-ground-match";
import { resultLine } from "@/lib/sports-ground-saved";

const PHOTO_EVERY = 3; // sixtieths between one picture of everybody standing about and the next
const DIM = 0.42; // how far down the floodlights go while it's paused
const newEvening = () => eveningOf(Math.random());
const same = (a, b) => Object.keys(b).every((key) => a[key] === b[key]);
const line = ([ours, theirs]) => `${ours} – ${theirs}`;

/** What's written round the picture, read off the game as it goes. */
const wordsOf = (game) => {
  const ball = hasBall(game);
  const { without, doing, turn, card } = MATCH_SPORTS[game.sport];
  const [says = "", saysPhone = says] = (!game.practice && card?.(game.match)) || [];
  const [pass, shoot, fast = "Sprint", arrows] = doing ? doing(game.match) : ball ? ["Pass", "Shoot"] : ["Switch", without(game.match)];
  return {
    said: game.practice ? "" : game.said,
    pass: game.replay ? "Skip" : pass,
    shoot: game.replay ? "Skip" : shoot,
    fast,
    arrows,
    says,
    saysPhone, // over the picture, between races
    turn: turn?.(game.match) ?? "", // when it's for you to choose, or to play
    lesson: game.practice ? game.match.lesson : null,
    praise: game.practice ? game.praise ?? game.hint : null,
  };
};

/** How a match against `foe` came out: the title, and who's pleased (0 for Harbour, 1 for them, or null). */
function outcomeOf(foe, [ours, theirs]) {
  if (ours === theirs) return { title: "Level", said: `Level, ${line([ours, theirs])}`, won: null };
  return ours > theirs ? { title: "Harbour win", said: `Harbour win, ${line([ours, theirs])}`, won: 0 } : { title: `${foe} win`, said: `${foe} win, ${line([theirs, ours])}`, won: 1 };
}

/**
 * A match, in whichever `sport` it is (sports.js). `sports` is what's been saved; `onResult(level, score, evening)` is told how each one ended, and `onLeave` goes back to the ground.
 * An evening in The Cup is the same match with `cup`: { keep, level, evening, name, next }. It's kept under `keep`, its level was chosen in the clubhouse,
 * it can't be started again, and `next` is what there is to press at the end of it.
 */
export default function Match({ sport, sports, cup = null, onLevel, onResult, onLeave }) {
  const { reduceMotion } = useSparetime();
  const level = cup?.level ?? sports.levels[sport];
  const keep = cup?.keep ?? sport;
  const newGame = (evening = newEvening()) => createGame({ sport, level, evening });
  const { name, foe, start, label, keys, thumbs, squads, kit, scored, next: decider, whistle = "Full time", replay = "Play again", arrows, slate, sound, tally, draw: art } = MATCH_SPORTS[sport];
  // The game on screen, and what's happening to it: "start", "play", "paused", "half" or "over".
  const [game, setGame] = useState(() => keptGame(keep) ?? newGame(cup?.evening));
  const [shown, setShown] = useState(() => (keptGame(keep) ? (keptGame(keep).match.state === "half" ? "half" : "paused") : "start"));
  const [words, setWords] = useState(() => wordsOf(game));
  const [news, setNews] = useState(""); // for anybody who can't see it
  const [side, setSide] = useState(null); // which side of the scoreboard is showing: null for the front, or "how" or "who"
  const yard = useYard();
  const canvasRef = useRef(null);
  const lamps = useRef(1);
  const playing = shown === "play";
  const photo = shown === "start" ? "before" : shown === "half" ? "tea" : shown === "over" ? "after" : null;
  const hands = useHands({ playing, onPause: () => pause() });
  const { read, letGo, touching } = hands;

  // The picture takes the room there is. Beside it, or under it on a phone, are the scoreboard or the boards that say what your hands do.
  const { w, h, tall, short } = yard;
  const over = touching && !tall; // thumbs go over the picture
  const [high, strip] = photo ? besideBoard(yard) : tall ? [Math.min(Math.round((w * 416) / 450), Math.round(h * (playing ? 0.62 : h < 700 ? 0.4 : 0.47))), 0] : playing && over ? [h, 0] : [h - (short ? 49 : 96), short ? 49 : 96];
  const width = tall ? 450 : Math.max(620, Math.min(900, Math.round((w / high) * 416)));
  const picture = useMemo(() => new Light(width, art.HIGH), [width, art]);
  const camera = useRef(null); // how far along the ground the picture starts
  const ticks = useRef(0);

  // Closing the window, or going back to the ground, keeps a match that isn't finished.
  useEffect(() => {
    keepGame(keep, null);
    return () => keepGame(keep, game);
  }, [keep, game]);

  // While everybody's having their picture taken, so there's no wait at the first pitch.
  useEffect(() => {
    if (!art.prepare) return undefined;
    const soon = setTimeout(() => art.prepare(game.evening), 250);
    return () => clearTimeout(soon);
  }, [art, game.evening]);

  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    game.scene ??= art.createScene(game.evening);
    if (photo) art.photo(picture, game.scene, photo, photo === "after" ? outcomeOf(foe, game.match.score).won : null, reduceMotion ? 0 : ticks.current + 1);
    else {
      const now = shownIn(game);
      camera.current = art.look(now, width, camera.current, { still: reduceMotion });
      art.match(picture, now, camera.current, game.scene, { still: reduceMotion, touching });
      if (game.replay) art.again(picture);
      if (!game.practice) art.board?.(picture, game.match);
      if (lamps.current < 1) for (let i = 0; i < picture.level.length; i += 1) picture.level[i] *= lamps.current;
    }
    picture.show(context);
  }, [art, foe, game, picture, photo, reduceMotion, touching, width]);
  useEffect(() => {
    camera.current = null;
    draw();
  }, [draw]);
  // Pausing puts the floodlights down.
  useEffect(() => {
    const want = playing || photo ? 1 : DIM;
    if (reduceMotion || photo) {
      lamps.current = want;
      draw();
      return undefined;
    }
    let frame = null;
    const go = () => {
      lamps.current += (want - lamps.current) * 0.16;
      if (Math.abs(want - lamps.current) < 0.01) lamps.current = want;
      else frame = requestAnimationFrame(go);
      if (!playing) draw();
    };
    frame = requestAnimationFrame(go);
    return () => cancelAnimationFrame(frame);
  }, [playing, photo, draw, reduceMotion]);

  const stop = (next) => {
    letGo();
    setSide(null);
    setShown(next);
  };
  const pause = () => playing && stop("paused");
  /** Puts a game on, or carries on with this one. */
  const go = (next = game) => {
    letGo();
    comeBack(next);
    setGame(next);
    setWords(wordsOf(next));
    setNews(next.practice ? lessonWords(next) : "");
    setSide(null);
    setShown("play");
    canvasRef.current?.focus({ preventScroll: true });
  };
  const leave = () => {
    keepGame(keep, game); // before the clubhouse looks to see whether there's one
    onLeave();
  };
  const lessonWords = (one) => {
    const { says, phone, praise } = lessonNow(one);
    return praise ?? (hands.touching ? phone : says);
  };
  const front = () => {
    const next = newGame(cup?.evening);
    letGo();
    setGame(next);
    setWords(wordsOf(next));
    setSide(null);
    setShown("start");
  };
  const begin = () => go(newGame(shown === "start" ? game.evening : undefined));

  const happened = (what) => {
    const { score } = game.match;
    if (["cut", "lesson", "hole", "line"].includes(what)) camera.current = null;
    if (["goal", "basket", "score", "against", "won", "lost", "halved", "hole", "go"].includes(what)) setNews(scored(what, game.match));
    if (what === "golden") setNews(`Level, ${line(score)}. The next ${decider} wins.`);
    if (what === "learnt") front();
    if (what === "half") {
      setNews(`Half time. ${line(score)}.`);
      stop("half");
    }
    if (what === "over") {
      setNews(`${whistle}. ${outcomeOf(foe, score).said}.`);
      onResult(game.level, score, game.evening);
      stop("over");
    }
  };

  useGameLoop({
    running: playing || (Boolean(photo) && !reduceMotion),
    onStep: () => {
      ticks.current += 1;
      if (!playing || game.match.state === "half" || game.match.state === "over") return;
      const what = play(game, read(), { calm: reduceMotion });
      sound(game.heard);
      if (what) happened(what);
      const next = wordsOf(game);
      setWords((now) => (same(now, next) ? now : next));
    },
    onDraw: () => {
      if (playing || ticks.current % PHOTO_EVERY === 0) draw();
    },
    onAway: pause,
  });

  const { match } = game;
  const lesson = game.practice ? lessonNow(game) : null;
  const want = lesson && playing && !lesson.praise ? lesson.keys : [];
  const away = { label: cup ? "The clubhouse" : "Back up the hill", onClick: leave };
  const practise = { label: "Practise first", onClick: () => go(createPractice(sport)) };
  const panels = {
    start: { title: name, actions: [{ label: start, onClick: begin }, practise] },
    paused: { title: lesson ? "Practice" : "Paused", actions: [{ label: "Carry on", onClick: () => go() }, ...(cup && !game.practice ? [] : [{ label: game.practice ? "Leave practice" : "Start again", onClick: front }])] },
    half: { title: "Half time", actions: [{ label: "Second half", onClick: () => { playOn(game); go(); } }] },
    over: { title: outcomeOf(foe, match.score).title, actions: cup ? [cup.next] : [{ label: replay, onClick: begin }, { ...practise, label: "Practise" }] },
  };
  const { title, actions } = playing ? { actions: [] } : panels[shown];
  const how = { label: "How to play", onClick: () => setSide("how") };
  const who = { label: "Who’s playing", onClick: () => setSide("who") };
  const turnBack = { label: "Turn it back", onClick: () => setSide(null) };
  useEscape(() => { // while it's being played, useHands has it
    if (side) setSide(null);
    else if (shown === "paused") go();
    else leave();
  });
  const choosing = !cup && (shown === "start" || shown === "over");
  const results = resultLine(sports, sport, level);
  const card = playing ? (touching ? words.saysPhone : words.says) : "";

  return (
    <div data-sport={sport} className={`st-sport-match ${touching ? "st-sport-touch" : ""} ${playing ? "st-sport-playing" : ""}`} onPointerDownCapture={hands.onTouch}>
      <div className="st-sport-picture" style={{ height: high }}>
        <canvas ref={canvasRef} width={width} height={art.HIGH} tabIndex={0} aria-label={label} />
        {slate && words.turn && playing ? <Slate match={match} plays={slate.plays(match)} picked={match.pick} onCall={(play) => { slate.call(match, play); canvasRef.current?.focus({ preventScroll: true }); }} /> : null}
        {lesson && playing ? <p className="st-sport-says">{lesson.praise ?? (touching ? lesson.phone : lesson.says)}</p> : null}
        {card ? <p className="st-sport-says st-sport-card">{card}</p> : null}
      </div>
      {playing ? (
        <div className="st-sport-fence" style={strip ? { height: strip } : undefined}>
          <p aria-hidden="true" className="st-sport-radio">{lesson ? `Practice, ${lesson.number} of ${lesson.of}` : words.said}</p>
          {touching ? <Thumbs hands={hands} fast={words.fast} pass={words.pass} shoot={words.shoot} want={want} onPause={pause} /> : <KeyBar down={hands.down} arrows={words.arrows ?? arrows} fast={words.fast} pass={words.pass} shoot={words.shoot} want={want} onPause={pause} />}
        </div>
      ) : (
        <>
          {strip ? <div aria-hidden="true" className="st-sport-fence st-sport-bare" style={{ height: strip }} /> : null}
          {side === "how" ? <Board title="How to play" long actions={[turnBack, who]}><Manual touching={touching} rows={touching ? thumbs : keys} /></Board> : null}
          {side === "who" ? <Board title="Who’s playing" long actions={[turnBack, how]}><Squads foe={foe} squads={squads} kit={kit} /></Board> : null}
          {side ? null : (
            <Board title={title} actions={[...actions, how, ...(shown === "over" && cup?.next.away ? [] : [away])]}>
              {cup ? <p>{cup.name}</p> : null}
              <Sides foe={foe} score={shown === "start" || lesson ? null : match.score} />
              {shown === "half" || shown === "over" ? <p>{tally(match)}</p> : null}
              {choosing ? <Levels who={foe} level={level} onLevel={onLevel} /> : null}
              {choosing && results ? <p>{results}</p> : null}
            </Board>
          )}
        </>
      )}
      <p role="status" className="sr-only">{lesson && playing ? lessonWords(game) : card || (playing && words.turn) || news}</p>
    </div>
  );
}
