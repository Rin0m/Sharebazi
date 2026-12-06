import { Chess } from "chess.js";

export const BOT_ID = "bot";

// ───────────── Spielregeln (über chess.js) ─────────────
// state = { chess, white, black, level, lastMove, result }
// result = null | { type: "checkmate"|"stalemate"|"draw"|"resign", winner: playerId|null }

function finish(state) {
  const c = state.chess;
  if (!c.isGameOver()) return;
  if (c.isCheckmate()) {
    const loserColor = c.turn();
    state.result = { type: "checkmate", winner: loserColor === "w" ? state.black : state.white };
  } else if (c.isStalemate()) {
    state.result = { type: "stalemate", winner: null };
  } else {
    state.result = { type: "draw", winner: null };
  }
}

const colorOf = (state, playerId) =>
  state.white === playerId ? "w" : state.black === playerId ? "b" : null;

export const chess = {
  min: 2,
  max: 2,
  bots: true, // darf mit Computer aufgefüllt werden

  create(playerIds, options = {}) {
    const [a, b] = Math.random() < 0.5 ? playerIds : [...playerIds].reverse();
    return {
      chess: new Chess(),
      white: a,
      black: b,
      level: ["easy", "medium", "hard"].includes(options.level) ? options.level : "medium",
      lastMove: null,
      result: null,
    };
  },

  turnOf(state) {
    if (state.result) return null;
    return state.chess.turn() === "w" ? state.white : state.black;
  },

  action(state, playerId, data = {}) {
    if (state.result) throw new Error("gameOver");
    const color = colorOf(state, playerId);
    if (!color) throw new Error("notYourGame");

    if (data.type === "resign") {
      state.result = { type: "resign", winner: color === "w" ? state.black : state.white };
      return state;
    }

    if (data.type === "move") {
      if (state.chess.turn() !== color) throw new Error("notYourTurn");
      let move;
      try {
        move = state.chess.move({
          from: String(data.from),
          to: String(data.to),
          promotion: ["q", "r", "b", "n"].includes(data.promotion) ? data.promotion : "q",
        });
      } catch {
        throw new Error("illegalMove");
      }
      state.lastMove = { from: move.from, to: move.to };
      finish(state);
      return state;
    }
    throw new Error("invalid");
  },

  // Was ein Spieler sieht (Zuschauer sehen alles außer eigenen Zugmöglichkeiten)
  view(state, playerId) {
    const c = state.chess;
    const myColor = colorOf(state, playerId);
    const myTurn = !state.result && myColor === c.turn();
    return {
      game: "chess",
      fen: c.fen(),
      white: state.white,
      black: state.black,
      myColor,
      turn: c.turn(),
      inCheck: c.inCheck(),
      lastMove: state.lastMove,
      history: c.history(),
      result: state.result,
      level: state.level,
      moves: myTurn ? c.moves({ verbose: true }).map((m) => ({ from: m.from, to: m.to, promotion: m.promotion || null })) : [],
    };
  },

  onLeave(state, playerId) {
    return colorOf(state, playerId) ? null : state; // Zuschauer dürfen gehen
  },

  botMove(state) {
    return { type: "move", ...safeBotMove(state.chess, state.level) };
  },
};

// ───────────── Computergegner (Minimax mit Alpha-Beta) ─────────────
const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

// Bonus für gute Felder (aus Sicht von Weiß, Reihe 8 oben)
const PST = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
};

// Bewertung aus Sicht der Seite, die am Zug ist
function evaluate(c) {
  let score = 0;
  const board = c.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (!sq) continue;
      const idx = sq.color === "w" ? r * 8 + f : (7 - r) * 8 + f;
      const v = VALUE[sq.type] + PST[sq.type][idx];
      score += sq.color === "w" ? v : -v;
    }
  }
  return c.turn() === "w" ? score : -score;
}

const MATE = 100000;

// Schläge und Umwandlungen zuerst → Alpha-Beta schneidet mehr ab
function ordered(c) {
  return c
    .moves({ verbose: true })
    .map((m) => ({ m, s: (m.captured ? 10 * VALUE[m.captured] - VALUE[m.piece] : 0) + (m.promotion ? 800 : 0) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.m);
}

let deadline = 0;
const TIMEOUT = Symbol("timeout");

function negamax(c, depth, alpha, beta, ply) {
  if (Date.now() > deadline) throw TIMEOUT;
  if (depth === 0) return evaluate(c);
  const moves = ordered(c);
  if (moves.length === 0) return c.inCheck() ? -MATE + ply : 0; // matt oder patt
  let best = -Infinity;
  for (const m of moves) {
    c.move(m);
    const score = -negamax(c, depth - 1, -beta, -alpha, ply + 1);
    c.undo();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

function searchRoot(c, depth, noise) {
  let best = null;
  let bestScore = -Infinity;
  for (const m of ordered(c)) {
    c.move(m);
    if (c.isCheckmate()) { c.undo(); return m; } // Matt in 1 immer nehmen
    let score;
    try {
      score = -negamax(c, depth - 1, -Infinity, -bestScore + noise, 1);
    } finally {
      c.undo();
    }
    score += Math.random() * noise;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

// Iterative Vertiefung: so tief wie es die Zeit erlaubt.
// Tiefe 1 läuft immer ohne Zeitlimit (sonst bleibt der Computer auf langsamen Servern hängen).
function pickBotMove(c, level) {
  const maxDepth = level === "easy" ? 1 : level === "hard" ? 3 : 2;
  const noise = level === "easy" ? 120 : level === "medium" ? 25 : 5; // etwas Zufall
  const timeLimit = level === "hard" ? 1500 : 700;
  deadline = Infinity;
  let best = searchRoot(c, 1, noise);
  deadline = Date.now() + timeLimit;
  for (let d = 2; d <= maxDepth; d++) {
    try {
      best = searchRoot(c, d, noise);
    } catch (e) {
      if (e !== TIMEOUT) throw e;
      break;
    }
  }
  return { from: best.from, to: best.to, promotion: best.promotion || "q" };
}

// Sicherheitsnetz: bei jedem Fehler wenigstens einen gültigen Zug machen
function safeBotMove(c, level) {
  try {
    return pickBotMove(c, level);
  } catch (e) {
    console.error("Schach-Computer:", e.message);
    const moves = c.moves({ verbose: true });
    const m = moves[Math.floor(Math.random() * moves.length)];
    return { from: m.from, to: m.to, promotion: m.promotion || "q" };
  }
}
