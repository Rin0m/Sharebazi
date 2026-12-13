// ───── Mensch ärgere dich nicht / منچ (Ludo-Regeln) ─────
// Jede Farbe hat 4 Figuren. Fortschritt p: -1 = Haus, 0..50 Laufbahn, 51..55 Zielgerade, 56 = im Ziel.
// 6 = raus aus dem Haus und nochmal würfeln. Schlagen schickt ins Haus. Sichere Felder: Startfelder und Sterne.

export const COLORS = ["red", "green", "yellow", "blue"];
const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
const FINISH = 56;

const abs = (ci, p) => (p >= 0 && p <= 50 ? (p + ci * 13) % 52 : null);

function movable(s, seat, die) {
  const ci = s.seats[seat].color;
  return s.tokens[seat]
    .map((p, i) => {
      if (p === FINISH) return null;
      if (p === -1) return die === 6 ? i : null;
      if (p + die > FINISH) return null;
      return i;
    })
    .filter((i) => i !== null);
}

function target(p, die) { return p === -1 ? 0 : p + die; }

export const ludo = {
  min: 2,
  max: 4,
  bots: true,
  fillSeats: true, // freie Plätze bekommt der Computer

  create(ids) {
    // 2 Spieler sitzen gegenüber (rot/gelb)
    const colorIdx = ids.length === 2 ? [0, 2] : ids.length === 3 ? [0, 1, 2] : [0, 1, 2, 3];
    return {
      seats: ids.map((id, i) => ({ id, color: colorIdx[i] })),
      tokens: ids.map(() => [-1, -1, -1, -1]),
      turn: 0,
      phase: "roll", // roll → move
      die: null,
      sixes: 0,
      lastMove: null,
      winner: null,
    };
  },

  seatOf(s, pid) { return s.seats.findIndex((x) => x.id === pid); },
  turnOf(s) { return s.winner != null ? null : s.seats[s.turn].id; },

  nextTurn(s, again) {
    if (!again) { s.turn = (s.turn + 1) % s.seats.length; s.sixes = 0; }
    s.phase = "roll";
  },

  action(s, pid, d = {}) {
    if (s.winner != null) throw new Error("gameOver");
    const seat = this.seatOf(s, pid);
    if (seat < 0) throw new Error("notYourGame");
    if (seat !== s.turn) throw new Error("notYourTurn");

    if (d.type === "roll" && s.phase === "roll") {
      s.die = 1 + Math.floor(Math.random() * 6);
      s.sixes = s.die === 6 ? s.sixes + 1 : 0;
      s.lastMove = null;
      if (s.sixes === 3) { s.sixes = 0; this.nextTurn(s, false); return s; } // dreimal 6 → Zug verfällt
      if (!movable(s, seat, s.die).length) this.nextTurn(s, false);
      else s.phase = "move";
      return s;
    }

    if (d.type === "move" && s.phase === "move") {
      const i = Number(d.token);
      if (!movable(s, seat, s.die).includes(i)) throw new Error("illegalMove");
      const ci = s.seats[seat].color;
      const from = s.tokens[seat][i];
      const to = target(from, s.die);
      s.tokens[seat][i] = to;
      let captured = false;
      const a = abs(ci, to);
      if (a !== null && !SAFE.includes(a)) {
        s.seats.forEach((other, os) => {
          if (os === seat) return;
          s.tokens[os].forEach((p, j) => {
            if (abs(other.color, p) === a) { s.tokens[os][j] = -1; captured = true; }
          });
        });
      }
      s.lastMove = { seat, token: i, from, to, captured };
      if (s.tokens[seat].every((p) => p === FINISH)) { s.winner = seat; return s; }
      // Nochmal würfeln bei 6, Schlagen oder Figur im Ziel
      this.nextTurn(s, s.die === 6 || captured || to === FINISH);
      return s;
    }
    throw new Error("invalid");
  },

  // Computer: schlagen > ins Ziel > raus > sicher > am weitesten
  botMove(s) {
    if (s.phase === "roll") return { type: "roll" };
    const seat = s.turn;
    const ci = s.seats[seat].color;
    let best = null, bestScore = -Infinity;
    for (const i of movable(s, seat, s.die)) {
      const from = s.tokens[seat][i];
      const to = target(from, s.die);
      const a = abs(ci, to);
      let score = to;
      if (to === FINISH) score += 200;
      if (from === -1) score += 150;
      if (a !== null && !SAFE.includes(a)) {
        s.seats.forEach((o, os) => { if (os !== seat && s.tokens[os].some((p) => abs(o.color, p) === a)) score += 300; });
      }
      if (a !== null && SAFE.includes(a)) score += 40;
      score += Math.random() * 5;
      if (score > bestScore) { bestScore = score; best = i; }
    }
    return { type: "move", token: best };
  },

  view(s, pid) {
    const seat = this.seatOf(s, pid);
    return {
      game: "ludo",
      seats: s.seats,
      tokens: s.tokens,
      turn: s.turn,
      phase: s.phase,
      die: s.die,
      mySeat: seat,
      movable: seat === s.turn && s.phase === "move" ? movable(s, seat, s.die) : [],
      lastMove: s.lastMove,
      winner: s.winner,
    };
  },

  onLeave(s, pid) {
    const seat = this.seatOf(s, pid);
    if (seat < 0) return s;
    s.seats[seat].id = "bot" + (seat + 21); // Computer übernimmt (eindeutige ID)
    return s;
  },
};
