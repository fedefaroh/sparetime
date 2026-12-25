// Chess rules and saved games. Plain JavaScript so the Node tests can use it.
// Squares are 0 (a8) to 63 (h1), read like a printed board. Pieces are the usual
// letters, capitals for White; an empty square is "". A move is written "e2e4",
// or "e7e8q" when a pawn is promoted.
export const CHESS_KEY = "sparetime.chess";
export const PROMOTIONS = ["q", "r", "b", "n"];
export const LEVELS = ["easy", "medium", "hard"];
export const LEVEL_NAMES = { easy: "Easy", medium: "Medium", hard: "Hard" };

const FILES = "abcdefgh";
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const STRAIGHT = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAGONAL = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const EVERY_WAY = [...STRAIGHT, ...DIAGONAL];
const SLIDES = { b: DIAGONAL, r: STRAIGHT, q: EVERY_WAY };
const STEPS = { n: KNIGHT, k: EVERY_WAY };
// Moving from or capturing on one of these squares ends that castling right.
const CASTLE_SQUARES = { 0: "q", 4: "kq", 7: "k", 56: "Q", 60: "KQ", 63: "K" };

export const squareName = (square) => FILES[square % 8] + (8 - Math.floor(square / 8));
const squareIndex = (name) => (8 - Number(name[1])) * 8 + FILES.indexOf(name[0]);
export const colorOf = (piece) => (piece === "" ? null : piece === piece.toUpperCase() ? "w" : "b");
export const other = (color) => (color === "w" ? "b" : "w");
const pieceFor = (type, color) => (color === "w" ? type.toUpperCase() : type);

/** The square `dr` rows and `dc` columns away, or -1 when that is off the board. */
function shift(square, dr, dc) {
  const row = Math.floor(square / 8) + dr;
  const col = (square % 8) + dc;
  return row < 0 || row > 7 || col < 0 || col > 7 ? -1 : row * 8 + col;
}

/** Reads a position in standard FEN notation. */
export function fromFen(fen) {
  const [rows, turn, castling, ep, halfmove] = fen.split(" ");
  const board = [...rows.replaceAll("/", "")].flatMap((c) => (/\d/.test(c) ? Array(Number(c)).fill("") : [c]));
  return { board, turn, castling: castling === "-" ? "" : castling, ep: ep === "-" ? -1 : squareIndex(ep), halfmove: Number(halfmove) };
}

function isAttacked(board, square, by) {
  const pawnRow = by === "w" ? 1 : -1;
  for (const dc of [-1, 1]) {
    const from = shift(square, pawnRow, dc);
    if (from >= 0 && board[from] === pieceFor("p", by)) return true;
  }
  for (const [type, steps] of Object.entries(STEPS)) {
    for (const [dr, dc] of steps) {
      const from = shift(square, dr, dc);
      if (from >= 0 && board[from] === pieceFor(type, by)) return true;
    }
  }
  for (const [dr, dc] of EVERY_WAY) {
    let from = shift(square, dr, dc);
    while (from >= 0 && board[from] === "") from = shift(from, dr, dc);
    if (from < 0 || colorOf(board[from]) !== by) continue;
    const type = board[from].toLowerCase();
    if (type === "q" || type === (dr === 0 || dc === 0 ? "r" : "b")) return true;
  }
  return false;
}

export const kingSquare = ({ board }, color) => board.indexOf(pieceFor("k", color));
export const inCheck = (position, color = position.turn) =>
  isAttacked(position.board, kingSquare(position, color), other(color));

/** Moves that follow how each piece travels, before asking whether the king is left in check. */
export function candidateMoves({ board, turn, castling, ep }) {
  const moves = [];
  board.forEach((piece, from) => {
    if (colorOf(piece) !== turn) return;
    const type = piece.toLowerCase();
    if (type === "p") {
      const dr = turn === "w" ? -1 : 1;
      const row = Math.floor(from / 8);
      const add = (to) => {
        if (row + dr === 0 || row + dr === 7) PROMOTIONS.forEach((promotion) => moves.push({ from, to, promotion }));
        else moves.push({ from, to });
      };
      const one = shift(from, dr, 0);
      if (board[one] === "") {
        add(one);
        const two = shift(from, dr * 2, 0);
        if (row === (turn === "w" ? 6 : 1) && board[two] === "") add(two);
      }
      for (const dc of [-1, 1]) {
        const to = shift(from, dr, dc);
        if (to >= 0 && (colorOf(board[to]) === other(turn) || to === ep)) add(to);
      }
      return;
    }
    for (const [dr, dc] of SLIDES[type] ?? STEPS[type]) {
      let to = shift(from, dr, dc);
      while (to >= 0 && colorOf(board[to]) !== turn) {
        moves.push({ from, to });
        if (board[to] !== "" || STEPS[type]) break;
        to = shift(to, dr, dc);
      }
    }
    if (type === "k") {
      const open = (...squares) => squares.every((square) => board[square] === "");
      const safe = (...squares) => squares.every((square) => !isAttacked(board, square, other(turn)));
      if (castling.includes(pieceFor("k", turn)) && open(from + 1, from + 2) && safe(from, from + 1, from + 2)) moves.push({ from, to: from + 2 });
      if (castling.includes(pieceFor("q", turn)) && open(from - 1, from - 2, from - 3) && safe(from, from - 1, from - 2)) moves.push({ from, to: from - 2 });
    }
  });
  return moves;
}

/** The position after a move. The move must be one `legalMoves` gave. */
export function applyMove(position, { from, to, promotion }) {
  const { turn, ep } = position;
  const board = [...position.board];
  const piece = board[from];
  const type = piece.toLowerCase();
  const captured = board[to];
  board[from] = "";
  board[to] = promotion ? pieceFor(promotion, turn) : piece;
  if (type === "p" && to === ep) board[to + (turn === "w" ? 8 : -8)] = "";
  if (type === "k" && Math.abs(to - from) === 2) {
    const [rookFrom, rookTo] = to > from ? [from + 3, from + 1] : [from - 4, from - 1];
    board[rookTo] = board[rookFrom];
    board[rookFrom] = "";
  }
  const lost = (CASTLE_SQUARES[from] ?? "") + (CASTLE_SQUARES[to] ?? "");
  return {
    board,
    turn: other(turn),
    castling: [...position.castling].filter((right) => !lost.includes(right)).join(""),
    ep: type === "p" && Math.abs(to - from) === 16 ? (from + to) / 2 : -1,
    halfmove: type === "p" || captured !== "" ? 0 : position.halfmove + 1,
  };
}

export const legalMoves = (position) =>
  candidateMoves(position).filter((move) => !inCheck(applyMove(position, move), position.turn));

// ---------- Games ----------

export const moveText = ({ from, to, promotion = "" }) => squareName(from) + squareName(to) + promotion;

/**
 * A game is its moves, plus every position they passed through (one more than the
 * moves). `opponent` is null for two people, or the computer's { side, level }.
 * `resigned` is the side that gave up, only on a game that ended that way.
 */
export const newGame = (opponent = null) => ({ opponent, moves: [], positions: [fromFen(START)] });
export const currentPosition = (game) => game.positions.at(-1);

/** Plays a legal move; anything else, or any move after the end, returns the same game. */
export function play(game, text) {
  if (outcome(game)) return game;
  const position = currentPosition(game);
  const move = legalMoves(position).find((candidate) => moveText(candidate) === text);
  return move ? { ...game, moves: [...game.moves, text], positions: [...game.positions, applyMove(position, move)] } : game;
}

const back = (game, count) => ({ ...game, moves: game.moves.slice(0, -count), positions: game.positions.slice(0, -count) });

/** Ends the game with `side` giving up. A finished game stays as it is. */
export const resign = (game, side) => (outcome(game) ? game : { ...game, resigned: side });

/**
 * Takes back a move, or a friend's resignation. Against the computer, goes back to
 * the person's own last turn; a finished game stays finished, since it was counted.
 */
export function undo(game) {
  if (game.opponent && outcome(game)) return game;
  if (game.resigned) {
    const { resigned: _taken, ...going } = game;
    return going;
  }
  const against = game.opponent && currentPosition(game).turn !== game.opponent.side;
  const count = against ? 2 : 1;
  return game.moves.length >= count ? back(game, count) : game;
}

// Two positions are the same only when the same moves are possible, so an en
// passant square counts only while a pawn can really capture there.
export function positionKey(position) {
  const { board, turn, castling, ep } = position;
  const canPass = ep >= 0 && legalMoves(position).some(({ from, to }) => to === ep && board[from].toLowerCase() === "p");
  return [board.map((piece) => piece || ".").join(""), turn, castling, canPass ? ep : ""].join("|");
}

/** True when neither side has enough left to give checkmate. */
function tooFewPieces(board) {
  const left = board.flatMap((piece, square) => (piece === "" || piece.toLowerCase() === "k" ? [] : [{ type: piece.toLowerCase(), shade: (Math.floor(square / 8) + square) % 2 }]));
  if (left.length === 0 || (left.length === 1 && "bn".includes(left[0].type))) return true;
  return left.every(({ type, shade }) => type === "b" && shade === left[0].shade);
}

/** null while the game goes on, else { reason, winner }; a draw has no winner. */
export function outcome(game) {
  if (game.resigned) return { reason: "resigned", winner: other(game.resigned) };
  const position = currentPosition(game);
  if (legalMoves(position).length === 0) {
    return inCheck(position) ? { reason: "checkmate", winner: other(position.turn) } : { reason: "stalemate", winner: null };
  }
  if (tooFewPieces(position.board)) return { reason: "material", winner: null };
  if (position.halfmove >= 100) return { reason: "fifty", winner: null };
  // Only positions since the last capture or pawn move can come round again.
  const recent = game.positions.slice(-(position.halfmove + 1));
  if (recent.length >= 9) {
    const key = positionKey(position);
    if (recent.filter((past) => positionKey(past) === key).length >= 3) return { reason: "repetition", winner: null };
  }
  return null;
}

export const saveText = (game) => JSON.stringify({
  version: 1, moves: game.moves, ...(game.opponent && { opponent: game.opponent }), ...(game.resigned && { resigned: game.resigned }),
});

const readOpponent = (saved) =>
  saved && ["w", "b"].includes(saved.side) && LEVELS.includes(saved.level) ? { side: saved.side, level: saved.level } : null;

/** The saved game, replayed move by move; a new game when it is missing or damaged. */
export function parseChess(raw) {
  try {
    const { version, moves, opponent, resigned } = JSON.parse(raw);
    if (version !== 1 || !Array.isArray(moves)) return newGame();
    let game = newGame(readOpponent(opponent));
    for (const text of moves) {
      const next = play(game, text);
      if (next === game) return newGame();
      game = next;
    }
    return resigned === "w" || resigned === "b" ? resign(game, resigned) : game;
  } catch {
    return newGame();
  }
}

// ---------- Reading a game back ----------

/** A legal move in standard notation, such as "Nf3", "exd5", "O-O" or "Qh7#". */
export function moveName(position, move, next = applyMove(position, move)) {
  const { from, to, promotion } = move;
  const type = position.board[from].toLowerCase();
  const mark = inCheck(next) ? (legalMoves(next).length ? "+" : "#") : "";
  if (type === "k" && Math.abs(to - from) === 2) return (to > from ? "O-O" : "O-O-O") + mark;
  const takes = position.board[to] !== "" || (type === "p" && to === position.ep);
  const [file, rank] = squareName(from);
  if (type === "p") return (takes ? `${file}x` : "") + squareName(to) + (promotion ? `=${promotion.toUpperCase()}` : "") + mark;
  // Say which piece moved only when another of its kind could have gone there too.
  const rivals = legalMoves(position).filter((m) => m.to === to && m.from !== from && position.board[m.from] === position.board[from]).map((m) => squareName(m.from));
  const which = !rivals.length ? "" : !rivals.some((name) => name[0] === file) ? file : !rivals.some((name) => name[1] === rank) ? rank : file + rank;
  return type.toUpperCase() + which + (takes ? "x" : "") + squareName(to) + mark;
}

/** Every move of the game in standard notation. */
export const moveNames = ({ moves, positions }) => moves.map((text, index) => {
  const [from, to] = [text.slice(0, 2), text.slice(2, 4)].map(squareIndex);
  return moveName(positions[index], { from, to, ...(text[4] && { promotion: text[4] }) }, positions[index + 1]);
});

const WORTH = { q: 9, r: 5, b: 3, n: 3, p: 1 };
const howMany = (board, piece) => board.filter((held) => held === piece).length;

/**
 * What each side has taken after `count` moves, strongest first, and how many
 * points White is ahead by on the board (below 0 when Black is).
 */
export function captures({ positions }, count = positions.length - 1) {
  const taken = { w: [], b: [] };
  for (let i = 1; i <= count; i += 1) {
    const by = positions[i - 1].turn;
    const gone = Object.keys(WORTH).find((type) => howMany(positions[i].board, pieceFor(type, other(by))) < howMany(positions[i - 1].board, pieceFor(type, other(by))));
    if (gone) taken[by].push(gone);
  }
  const strongest = Object.keys(WORTH);
  for (const list of Object.values(taken)) list.sort((a, b) => strongest.indexOf(a) - strongest.indexOf(b));
  const lead = positions[count].board.reduce((sum, piece) => sum + (WORTH[piece.toLowerCase()] ?? 0) * (colorOf(piece) === "w" ? 1 : -1), 0);
  return { taken, lead };
}
