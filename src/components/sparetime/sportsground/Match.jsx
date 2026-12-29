import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KeyBar, Manual, Thumbs } from "@/components/sparetime/sportsground/Controls";
import Levels from "@/components/sparetime/sportsground/Levels";
import Panel from "@/components/sparetime/sportsground/Panel";
import Slate from "@/components/sparetime/sportsground/Slate";
import Squads from "@/components/sparetime/sportsground/Squads";
import { MATCH_SPORTS } from "@/components/sparetime/sportsground/sports";
import { useHands } from "@/components/sparetime/sportsground/useHands";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useSize } from "@/hooks/use-size";
import { useGameLoop } from "@/hooks/useGameLoop";
import { Light } from "@/lib/night-drive-light";
import { comeBack, createGame, createPractice, hasBall, keepGame, keptGame, lessonNow, play, playOn, shownIn } from "@/lib/sports-ground-game";
import { eveningOf } from "@/lib/sports-ground-match";
import { resultLine } from "@/lib/sports-ground-saved";

const PHOTO_EVERY = 3; // sixtieths between one picture of everybody standing about and the next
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
  if (ours === theirs) return { title: `Level, ${line([ours, theirs])}`, won: null };
  return ours > theirs ? { title: `Harbour win, ${line([ours, theirs])}`, won: 0 } : { title: `${foe} win, ${line([theirs, ours])}`, won: 1 };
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
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const size = useSize(boxRef);
  const width = size && size.width < 560 ? 450 : 800;
  const picture = useMemo(() => new Light(width, art.HIGH), [width, art]);
  const camera = useRef(null); // how far along the ground the picture starts
  const ticks = useRef(0);
  const playing = shown === "play";
  const photo = shown === "start" ? "before" : shown === "half" ? "tea" : shown === "over" ? "after" : null;

  // Closing the window, or going back to the ground, keeps a match that isn't finished.
  useEffect(() => {
    keepGame(keep, null);
    return () => keepGame(keep, game);
  }, [keep, game]);

  const hands = useHands({ playing, onPause: () => pause() });
  const { read, letGo, touching } = hands;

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
    }
    picture.show(context);
  }, [art, foe, game, picture, photo, reduceMotion, touching, width]);
  useEffect(() => {
    camera.current = null;
    draw();
  }, [draw]);

  const stop = (next) => {
    letGo();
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
      setNews(`${whistle}. ${outcomeOf(foe, score).title}.`);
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
  const panels = {
    start: { title: `Harbour v ${foe.replace(/^The /, "the ")}`, actions: [{ label: start, onClick: begin }, { label: "Practise first", onClick: () => go(createPractice(sport)) }] },
    paused: { title: "Paused", actions: [{ label: "Carry on", onClick: () => go() }, ...(cup && !game.practice ? [] : [{ label: game.practice ? "Leave practice" : "Start again", onClick: front }])] },
    half: { title: `Half time, ${line(match.score)}`, actions: [{ label: "Second half", onClick: () => { playOn(game); go(); } }] },
    over: { title: outcomeOf(foe, match.score).title, actions: cup ? [cup.next] : [{ label: replay, onClick: begin }, { label: "Practise", onClick: () => go(createPractice(sport)) }] },
  };
  const choosing = !cup && (shown === "start" || shown === "over");
  const results = resultLine(sports, sport, level);
  const card = playing ? (hands.touching ? words.saysPhone : words.says) : "";

  return (
    <div ref={boxRef} data-sport={sport} className="st-sport" onPointerDownCapture={hands.onTouch}>
      <div className={`st-sport-game ${hands.touching ? "st-sport-touch" : ""} ${playing ? "" : "st-sport-stopped"}`}>
        <div className="st-sport-line">
          <button type="button" onClick={leave} className="st-hand st-button">{cup ? "The clubhouse" : "The ground"}</button>
          <p className="min-w-0 text-center text-[15px] font-semibold tabular-nums">{lesson ? `Practice, ${lesson.number} of ${lesson.of}` : cup?.name ?? name}</p>
          <button type="button" onClick={pause} disabled={!playing} className="st-hand st-button">Pause</button>
        </div>
        <div className="st-sport-stage" style={{ "--wide": width, "--high": art.HIGH }}>
          <div className="st-sport-picture">
            <canvas
              ref={canvasRef}
              width={width}
              height={art.HIGH}
              tabIndex={0}
              aria-label={label}
              className="block h-auto w-full outline-none"
              style={{ imageRendering: "pixelated" }}
            />
            {slate && words.turn && playing ? <Slate match={match} plays={slate.plays(match)} picked={match.pick} onCall={(play) => { slate.call(match, play); canvasRef.current?.focus({ preventScroll: true }); }} /> : null}
            {lesson && playing ? <p className="st-sport-says">{lesson.praise ?? (hands.touching ? lesson.phone : lesson.says)}</p> : null}
            {card ? <p className="st-sport-says st-sport-card">{card}</p> : null}
          </div>
          {playing ? null : (
            <Panel {...panels[shown]}>
              {shown === "half" || shown === "over" ? <p className="mt-1.5 text-[15px] tabular-nums">{tally(match)}</p> : <Manual touching={hands.touching} rows={hands.touching ? thumbs : keys} />}
              {choosing ? <Levels who={foe} level={level} onLevel={onLevel} /> : null}
              {choosing && results ? <p className="mt-2 text-[15px] tabular-nums text-[var(--st-ink-soft)]">{results}</p> : null}
            </Panel>
          )}
        </div>
        <p aria-hidden="true" className="st-sport-radio">{words.said}</p>
        {hands.touching ? (playing ? <Thumbs hands={hands} fast={words.fast} pass={words.pass} shoot={words.shoot} want={want} /> : null) : <KeyBar down={hands.down} arrows={words.arrows ?? arrows} fast={words.fast} pass={words.pass} shoot={words.shoot} want={want} />}
      </div>
      <p role="status" className="sr-only">{lesson && playing ? lessonWords(game) : card || (playing && words.turn) || news}</p>
      {playing ? null : <Squads foe={foe} squads={squads} kit={kit} />}
    </div>
  );
}
