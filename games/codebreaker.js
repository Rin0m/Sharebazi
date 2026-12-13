// ───── Codebreaker / رمزشکن ─────
// Mastermind-Stil: geheimen Zahlencode (Länge 4 oder 5, Ziffern 1–6) knacken.
// Feedback pro Versuch: exact (richtige Ziffer am richtigen Platz), partial (richtige Ziffer, falscher Platz).

const isBot = (id) => String(id).startsWith("bot");

function randomCode(len, digits = 6) {
  return Array.from({ length: len }, () => 1 + Math.floor(Math.random() * digits));
}

function evaluateGuess(secret, guess) {
  let exact = 0;
  const sRest = [];
  const gRest = [];
  for (let i = 0; i < secret.length; i++) {
    if (guess[i] === secret[i]) exact++;
    else {
      sRest.push(secret[i]);
      gRest.push(guess[i]);
    }
  }
  let partial = 0;
  for (const g of gRest) {
    const idx = sRest.indexOf(g);
    if (idx !== -1) {
      partial++;
      sRest.splice(idx, 1);
    }
  }
  return { exact, partial };
}

export const codebreaker = {
  min: 1,
  max: 50,
  minShown: 1,
  bots: true,
  limits: () => ({ min: 1, max: 50 }),

  create(ids, opts = {}) {
    const length = [4, 5].includes(Number(opts.length)) ? Number(opts.length) : 4;
    const maxAttempts = [8, 10, 12].includes(Number(opts.maxAttempts)) ? Number(opts.maxAttempts) : 10;
    const digits = 6;
    const secret = randomCode(length, digits);
    const attempts = {};
    const status = {}; // "playing" | "cracked" | "failed"
    for (const id of ids) {
      attempts[id] = [];
      status[id] = "playing";
    }
    return {
      length,
      digits,
      maxAttempts,
      secret,
      players: ids,
      attempts,
      status,
      startedAt: Date.now(),
      result: null, // { winner, reason }
    };
  },

  turnOf: () => null,

  // Für Demo-/Bot-Modus: ein Bot rät schrittweise
  botStep(s) {
    if (s.result) return null;
    const bot = s.players.find((id) => isBot(id) && s.status[id] === "playing");
    if (!bot) return null;
    const prev = s.attempts[bot];
    let guess;
    if (prev.length >= 4 && Math.random() < 0.45) {
      guess = [...s.secret];
    } else {
      guess = randomCode(s.length, s.digits);
    }
    return { who: bot, data: { type: "guess", code: guess } };
  },

  action(s, pid, d = {}) {
    if (s.result) throw new Error("gameOver");
    if (!s.players.includes(pid)) throw new Error("notYourGame");
    if (s.status[pid] !== "playing") throw new Error("invalid");

    if (d.type === "guess") {
      const code = Array.isArray(d.code) ? d.code.map(Number) : [];
      if (code.length !== s.length || code.some((n) => !(n >= 1 && n <= s.digits && Number.isInteger(n)))) {
        throw new Error("invalid");
      }
      const { exact, partial } = evaluateGuess(s.secret, code);
      s.attempts[pid].push({ code, exact, partial });

      if (exact === s.length) {
        s.status[pid] = "cracked";
        s.result = { winner: pid, reason: "cracked", attempts: s.attempts[pid].length };
        return s;
      }
      if (s.attempts[pid].length >= s.maxAttempts) {
        s.status[pid] = "failed";
        if (s.players.every((p) => s.status[p] !== "playing")) {
          s.result = { winner: null, reason: "outOfAttempts" };
        }
      }
      return s;
    }

    if (d.type === "giveup") {
      s.status[pid] = "failed";
      if (s.players.every((p) => s.status[p] !== "playing")) {
        s.result = { winner: null, reason: "giveup" };
      }
      return s;
    }

    throw new Error("invalid");
  },

  view(s, pid) {
    const inGame = s.players.includes(pid);
    const progress = Object.fromEntries(
      s.players.map((p) => [
        p,
        {
          count: s.attempts[p].length,
          status: s.status[p],
          bestExact: s.attempts[p].reduce((m, a) => Math.max(m, a.exact), 0),
        },
      ])
    );
    return {
      game: "codebreaker",
      length: s.length,
      digits: s.digits,
      maxAttempts: s.maxAttempts,
      players: s.players,
      inGame,
      myAttempts: inGame ? s.attempts[pid] : s.attempts[s.players[0]] || [],
      myStatus: inGame ? s.status[pid] : "spectating",
      progress,
      secret: s.result ? s.secret : null,
      result: s.result,
    };
  },

  onLeave(s, pid) {
    s.players = s.players.filter((p) => p !== pid);
    if (!s.players.length) return null;
    if (s.players.every((p) => s.status[p] !== "playing") && !s.result) {
      s.result = { winner: null, reason: "left" };
    }
    return s;
  },
};
