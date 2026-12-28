import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KeyBar, Manual, Thumbs } from "@/components/sparetime/sportsground/Controls";
import Panel from "@/components/sparetime/sportsground/Panel";
import Squads from "@/components/sparetime/sportsground/Squads";
import { useHands } from "@/components/sparetime/sportsground/useHands";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useSize } from "@/hooks/use-size";
import { useGameLoop } from "@/hooks/useGameLoop";
import { pitchMoment, pitchSound } from "@/lib/game-sounds";
import { Light } from "@/lib/night-drive-light";
import { LESSONS, createGame, createPractice, hasBall, keepGame, keptGame, lessonNow, play, playOn, shownIn } from "@/lib/sports-ground-game";
import { HIGH, createScene, drawBoard, drawMatch, drawPhoto, drawReplayMark, eveningOf, look } from "@/lib/sports-ground-match";
import { LEVEL_NAMES, resultLine } from "@/lib/sports-ground-saved";

const PHOTO_EVERY = 3; // sixtieths between one picture of everybody standing about and the next
const newEvening = () => eveningOf(Math.random());
const same = (a, b) => Object.keys(b).every((key) => a[key] === b[key]);
const line = ([ours, theirs]) => `${ours} – ${theirs}`;

/** What's written round the picture, read off the game as it goes. */
const wordsOf = (game) => {
  const ball = hasBall(game);
  return {
    said: game.practice ? "" : game.said,
    pass: game.replay ? "Skip" : ball ? "Pass" : "Switch",
    shoot: game.replay ? "Skip" : ball ? "Shoot" : "Steal",
    lesson: game.practice ? game.match.lesson : null,
    praise: game.practice ? game.praise : null,
  };
};

/** How a match came out: the title, and who's pleased (0 for Harbour, 1 for Hill Farms, or null). */
function outcomeOf([ours, theirs]) {
  if (ours === theirs) return { title: `Level, ${line([ours, theirs])}`, won: null };
  return ours > theirs ? { title: `Harbour win, ${line([ours, theirs])}`, won: 0 } : { title: `Hill Farms win, ${line([theirs, ours])}`, won: 1 };
}

function Levels({ level, onLevel }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
      <span id="st-sport-level">Hill Farms are</span>
      <div role="group" aria-labelledby="st-sport-level" className="st-night-switch st-night-many">
        {Object.entries(LEVEL_NAMES).map(([id, name]) => (
          <button key={id} type="button" aria-pressed={level === id} onClick={() => onLevel(id)} className={`st-hand st-button ${level === id ? "st-on" : ""}`}>{name}</button>
        ))}
      </div>
    </div>
  );
}

/** Five a side against Hill Farms. `sports` is what's been saved; `onResult(level, score)` is told how each match ended, and `onLeave` goes back to the ground. */
export default function Soccer({ sports, onLevel, onResult, onLeave }) {
  const { reduceMotion } = useSparetime();
  const { level } = sports;
  // The game on screen, and what's happening to it: "start", "play", "paused", "half" or "over".
  const [game, setGame] = useState(() => keptGame() ?? createGame({ level, evening: newEvening() }));
  const [shown, setShown] = useState(() => (keptGame() ? (keptGame().match.state === "half" ? "half" : "paused") : "start"));
  const [words, setWords] = useState(() => wordsOf(game));
  const [news, setNews] = useState(""); // for anybody who can't see it
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const size = useSize(boxRef);
  const width = size && size.width < 560 ? 450 : 800;
  const picture = useMemo(() => new Light(width, HIGH), [width]);
  const camera = useRef(null); // how far along the pitch the picture starts
  const ticks = useRef(0);
  const playing = shown === "play";
  const photo = shown === "start" ? "before" : shown === "half" ? "tea" : shown === "over" ? "after" : null;

  // Closing the window, or going back to the ground, keeps a match that isn't finished.
  useEffect(() => {
    keepGame(null);
    return () => keepGame(game);
  }, [game]);

  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    game.scene ??= createScene(game.evening);
    if (photo) drawPhoto(picture, game.scene, photo, photo === "after" ? outcomeOf(game.match.score).won : null, reduceMotion ? 0 : ticks.current + 1);
    else {
      const now = shownIn(game);
      camera.current = look(now, width, camera.current);
      drawMatch(picture, now, camera.current, game.scene, { still: reduceMotion });
      if (game.replay) drawReplayMark(picture);
      if (!game.practice) drawBoard(picture, game.match);
    }
    picture.show(context);
  }, [game, picture, photo, reduceMotion, width]);
  useEffect(() => {
    camera.current = null;
    draw();
  }, [draw]);

  const hands = useHands({ playing, onPause: () => pause() });
  const { read, letGo } = hands;
  const stop = (next) => {
    letGo();
    setShown(next);
  };
  const pause = () => playing && stop("paused");
  /** Puts a game on, or carries on with this one. */
  const go = (next = game) => {
    letGo();
    setGame(next);
    setWords(wordsOf(next));
    setNews(next.practice ? lessonWords(next) : "");
    setShown("play");
    canvasRef.current?.focus({ preventScroll: true });
  };
  const lessonWords = (one) => {
    const { says, phone, praise } = lessonNow(one);
    return praise ?? (hands.touching ? phone : says);
  };
  const front = () => {
    const next = createGame({ level, evening: newEvening() });
    letGo();
    setGame(next);
    setWords(wordsOf(next));
    setShown("start");
  };
  const kickOff = () => go(createGame({ level, evening: shown === "start" ? game.evening : newEvening() }));

  const happened = (what) => {
    const { score } = game.match;
    if (what === "cut" || what === "lesson") camera.current = null;
    if (what === "goal" || what === "against") setNews(`Goal to ${what === "goal" ? "Harbour" : "Hill Farms"}. ${line(score)}.`);
    if (what === "learnt") front();
    if (what === "half") {
      setNews(`Half time. ${line(score)}.`);
      stop("half");
    }
    if (what === "over") {
      setNews(`Full time. ${outcomeOf(score).title}.`);
      onResult(game.level, score);
      stop("over");
    }
  };

  useGameLoop({
    running: playing || (Boolean(photo) && !reduceMotion),
    onStep: () => {
      ticks.current += 1;
      if (!playing || game.match.state === "half" || game.match.state === "over") return;
      const what = play(game, read(), { calm: reduceMotion });
      pitchSound(pitchMoment(game.heard));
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
  const tally = <p className="mt-1.5 text-[15px] tabular-nums">Shots {line(match.shots)}. Steals {line(match.steals)}.</p>;
  const panels = {
    start: { title: "Harbour v Hill Farms", actions: [{ label: "Kick off", onClick: kickOff }, { label: "Practise first", onClick: () => go(createPractice()) }] },
    paused: { title: "Paused", actions: [{ label: "Carry on", onClick: () => go() }, { label: game.practice ? "Leave practice" : "Start again", onClick: front }] },
    half: { title: `Half time, ${line(match.score)}`, actions: [{ label: "Second half", onClick: () => { playOn(game); go(); } }] },
    over: { title: outcomeOf(match.score).title, actions: [{ label: "Play again", onClick: kickOff }, { label: "Practise", onClick: () => go(createPractice()) }] },
  };
  const choosing = shown === "start" || shown === "over";
  const results = resultLine(sports, level);

  return (
    <div ref={boxRef} className="st-sport" onPointerDownCapture={hands.onTouch}>
      <div className={`st-sport-game ${hands.touching ? "st-sport-touch" : ""} ${playing ? "" : "st-sport-stopped"}`}>
        <div className="st-sport-line">
          <button type="button" onClick={onLeave} className="st-hand st-button">The ground</button>
          <p className="min-w-0 text-center text-[15px] font-semibold tabular-nums">{lesson ? `Practice, ${lesson.number} of ${LESSONS.length}` : "Soccer"}</p>
          <button type="button" onClick={pause} disabled={!playing} className="st-hand st-button">Pause</button>
        </div>
        <div className="st-sport-stage" style={{ "--wide": width, "--high": HIGH }}>
          <div className="st-sport-picture">
            <canvas
              ref={canvasRef}
              width={width}
              height={HIGH}
              tabIndex={0}
              aria-label="The soccer match. The arrow keys run, Space sprints, A passes or switches player, S shoots or steals, and P pauses."
              className="block h-auto w-full outline-none"
              style={{ imageRendering: "pixelated" }}
            />
            {lesson && playing ? <p className="st-sport-says">{lesson.praise ?? (hands.touching ? lesson.phone : lesson.says)}</p> : null}
          </div>
          {playing ? null : (
            <Panel {...panels[shown]}>
              {shown === "half" || shown === "over" ? tally : <Manual touching={hands.touching} />}
              {choosing ? <Levels level={level} onLevel={onLevel} /> : null}
              {choosing && results ? <p className="mt-2 text-[15px] tabular-nums text-[var(--st-ink-soft)]">{results}</p> : null}
            </Panel>
          )}
        </div>
        <p aria-hidden="true" className="st-sport-radio">{words.said}</p>
        {hands.touching ? (playing ? <Thumbs hands={hands} pass={words.pass} shoot={words.shoot} want={want} /> : null) : <KeyBar down={hands.down} pass={words.pass} shoot={words.shoot} want={want} />}
      </div>
      <p role="status" className="sr-only">{lesson && playing ? lessonWords(game) : news}</p>
      {playing ? null : <Squads />}
    </div>
  );
}
