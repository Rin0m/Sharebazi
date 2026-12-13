// ───── Sudoku / سودوکو ─────
// Solo oder Multiplayer-Rennen: alle lösen dasselbe 9×9-Rätsel.
// Wer zuerst alle 81 Felder fehlerfrei füllt (oder bei Zeitablauf die meisten hat), gewinnt.

const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function generatePuzzle(difficulty = "medium") {
  // Basis-Muster eines gültigen 9×9-Sudoku
  const base = (r, c) => (r * 3 + Math.floor(r / 3) + c) % 9;
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const rBands = shuffle([0, 1, 2]);
  const cBands = shuffle([0, 1, 2]);
  const rows = rBands.flatMap((b) => shuffle([0, 1, 2]).map((r) => b * 3 + r));
  const cols = cBands.flatMap((b) => shuffle([0, 1, 2]).map((c) => b * 3 + c));
  const transpose = Math.random() < 0.5;

  const solution = Array(81).fill(0);
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const val = nums[base(rows[r], cols[c])];
      const idx = transpose ? c * 9 + r : r * 9 + c;
      solution[idx] = val;
    }
  }

  const givensCount = difficulty === "easy" ? 42 : difficulty === "hard" ? 26 : 34;
  const clues = new Set(shuffle([...Array(81).keys()]).slice(0, givensCount));
  const puzzle = solution.map((v, i) => (clues.has(i) ? v : 0));
  return { puzzle, solution };
}

const isBot = (id) => String(id).startsWith("bot");

export const sudoku = {
  min: 1,
  max: 50,
  minShown: 1,
  bots: true,
  limits: () => ({ min: 1, max: 50 }),

  create(ids, opts = {}) {
    const difficulty = ["easy", "medium", "hard"].includes(opts.difficulty) ? opts.difficulty : "medium";
    const timeLimit = [0, 300, 600, 900].includes(Number(opts.timeLimit)) ? Number(opts.timeLimit) : 600;
    const { puzzle, solution } = generatePuzzle(difficulty);
    const boards = {};
    const mistakes = {};
    const finishedAt = {};
    const doneCount = {};
    const givenCount = puzzle.filter(Boolean).length;
    for (const id of ids) {
      boards[id] = [...puzzle];
      mistakes[id] = 0;
      finishedAt[id] = null;
      doneCount[id] = givenCount;
    }
    return {
      difficulty,
      timeLimit,
      puzzle,
      solution,
      players: ids,
      boards,
      mistakes,
      finishedAt,
      doneCount,
      startedAt: Date.now(),
      endsAt: timeLimit ? Date.now() + timeLimit * 1000 : null,
      result: null, // { winner, reason, times }
    };
  },

  turnOf: () => null,

  // Für Demo-/Bot-Modus: ein Bot füllt alle paar Sekunden ein Feld
  botStep(s) {
    if (s.result) return null;
    const bot = s.players.find((id) => isBot(id) && !s.finishedAt[id]);
    if (!bot) return null;
    const empty = s.boards[bot].map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
    if (!empty.length) return null;
    const idx = empty[Math.floor(Math.random() * empty.length)];
    return { who: bot, data: { type: "set", index: idx, value: s.solution[idx] } };
  },

  timer: (s) => (s.result || !s.endsAt ? null : s.endsAt),
  onTimer(s) {
    if (s.result) return s;
    const ranked = [...s.players].sort((a, b) => (s.doneCount[b] - s.doneCount[a]) || (s.mistakes[a] - s.mistakes[b]));
    s.result = { winner: ranked[0], reason: "timeout" };
    return s;
  },

  action(s, pid, d = {}) {
    if (s.result) throw new Error("gameOver");
    if (!s.players.includes(pid)) throw new Error("notYourGame");

    if (d.type === "set") {
      const idx = Number(d.index);
      const val = Number(d.value);
      if (!(idx >= 0 && idx < 81) || s.puzzle[idx] !== 0) throw new Error("invalid");
      if (!(val >= 0 && val <= 9)) throw new Error("invalid");

      if (val === 0) {
        s.boards[pid][idx] = 0;
      } else {
        if (val !== s.solution[idx]) {
          s.mistakes[pid] += 1;
        }
        s.boards[pid][idx] = val;
      }
      s.doneCount[pid] = s.boards[pid].filter((v, i) => v !== 0 && v === s.solution[i]).length;

      if (s.doneCount[pid] === 81) {
        s.finishedAt[pid] = Date.now();
        s.result = {
          winner: pid,
          reason: "solved",
          elapsed: Math.max(1, Math.round((s.finishedAt[pid] - s.startedAt) / 1000)),
        };
      }
      return s;
    }

    if (d.type === "hint") {
      const empty = s.boards[pid].map((v, i) => (v !== s.solution[i] ? i : -1)).filter((i) => i >= 0);
      if (!empty.length) throw new Error("invalid");
      const idx = empty[Math.floor(Math.random() * empty.length)];
      s.boards[pid][idx] = s.solution[idx];
      s.mistakes[pid] += 1;
      s.doneCount[pid] = s.boards[pid].filter((v, i) => v !== 0 && v === s.solution[i]).length;
      if (s.doneCount[pid] === 81) {
        s.finishedAt[pid] = Date.now();
        s.result = {
          winner: pid,
          reason: "solved",
          elapsed: Math.max(1, Math.round((s.finishedAt[pid] - s.startedAt) / 1000)),
        };
      }
      return s;
    }

    if (d.type === "giveup") {
      if (s.players.length === 1) {
        s.result = { winner: null, reason: "giveup" };
      } else {
        const others = s.players.filter((p) => p !== pid).sort((a, b) => s.doneCount[b] - s.doneCount[a]);
        s.result = { winner: others[0] || null, reason: "giveup" };
      }
      return s;
    }
    throw new Error("invalid");
  },

  view(s, pid) {
    const inGame = s.players.includes(pid);
    const board = inGame ? s.boards[pid] : s.boards[s.players[0]];
    const conflicts = board.map((v, i) => v !== 0 && s.puzzle[i] === 0 && v !== s.solution[i]);
    return {
      game: "sudoku",
      difficulty: s.difficulty,
      puzzle: s.puzzle,
      board,
      conflicts,
      solution: s.result ? s.solution : null,
      players: s.players,
      inGame,
      mistakes: s.mistakes,
      doneCount: s.doneCount,
      startedAt: s.startedAt,
      endsAt: s.endsAt,
      total: s.timeLimit,
      result: s.result,
    };
  },

  onLeave(s, pid) {
    s.players = s.players.filter((p) => p !== pid);
    if (!s.players.length) return null;
    return s;
  },
};
