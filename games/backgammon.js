// ───── Backgammon / تخته‌نرد ─────
// points[0..23]: positiv = Weiß (zieht 23→0, Heimfeld 0..5), negativ = Schwarz (zieht 0→23, Heimfeld 18..23)
// Regeln: Pasch = 4 Züge, Bar zuerst, Abtragen nur wenn alle im Heimfeld, möglichst viele Würfel nutzen,
// sonst den höheren.

const START = () => {
  const p = Array(24).fill(0);
  p[23] = 2; p[12] = 5; p[7] = 3; p[5] = 5;
  p[0] = -2; p[11] = -5; p[16] = -3; p[18] = -5;
  return p;
};

const clone = (pos) => ({ points: [...pos.points], bar: { ...pos.bar }, off: { ...pos.off } });
const sign = (c) => (c === "w" ? 1 : -1);
const own = (pos, c, i) => pos.points[i] * sign(c) > 0;

function allHome(pos, c) {
  if (pos.bar[c]) return false;
  for (let i = 0; i < 24; i++) {
    if (!own(pos, c, i)) continue;
    if (c === "w" && i > 5) return false;
    if (c === "b" && i < 18) return false;
  }
  return true;
}

// Einzelzüge für einen Würfel
function singleMoves(pos, c, d) {
  const out = [];
  const open = (i) => pos.points[i] * sign(c) >= -1; // höchstens ein Gegner
  if (pos.bar[c]) {
    const to = c === "w" ? 24 - d : d - 1;
    if (open(to)) out.push({ from: "bar", to, d });
    return out;
  }
  const home = allHome(pos, c);
  for (let i = 0; i < 24; i++) {
    if (!own(pos, c, i)) continue;
    const to = c === "w" ? i - d : i + d;
    if (to >= 0 && to <= 23) {
      if (open(to)) out.push({ from: i, to, d });
    } else if (home) {
      const exact = c === "w" ? to === -1 : to === 24;
      // höherer Würfel darf abtragen, wenn kein Stein weiter hinten steht
      let higher = false;
      if (c === "w") for (let j = i + 1; j <= 5; j++) higher ||= own(pos, c, j);
      else for (let j = 18; j < i; j++) higher ||= own(pos, c, j);
      if (exact || !higher) out.push({ from: i, to: "off", d });
    }
  }
  return out;
}

function apply(pos, c, m) {
  const n = clone(pos);
  const sg = sign(c);
  const opp = c === "w" ? "b" : "w";
  if (m.from === "bar") n.bar[c]--;
  else n.points[m.from] -= sg;
  if (m.to === "off") n.off[c]++;
  else {
    if (n.points[m.to] * sg === -1) { n.points[m.to] = 0; n.bar[opp]++; m.hit = true; }
    n.points[m.to] += sg;
  }
  return n;
}

// Alle vollständigen Zugfolgen (für Pflichtregeln und Computer)
function sequences(pos, c, dice) {
  const res = [];
  let best = 0;
  const seen = new Set();
  function rec(p, left, seq) {
    let moved = false;
    const tried = new Set();
    for (let k = 0; k < left.length; k++) {
      if (tried.has(left[k])) continue;
      tried.add(left[k]);
      for (const m of singleMoves(p, c, left[k])) {
        moved = true;
        const rest = [...left.slice(0, k), ...left.slice(k + 1)];
        rec(apply(p, c, { ...m }), rest, [...seq, m]);
        if (res.length > 4000) return;
      }
    }
    if (!moved) {
      const key = JSON.stringify(p.points) + p.bar.w + p.bar.b + p.off.w + p.off.b + seq.length;
      if (seen.has(key)) return;
      seen.add(key);
      best = Math.max(best, seq.length);
      res.push({ seq, pos: p });
    }
  }
  rec(pos, dice, []);
  let full = res.filter((r) => r.seq.length === best);
  // nur ein Würfel nutzbar → den höheren nehmen, wenn möglich
  if (best === 1 && dice.length === 2 && dice[0] !== dice[1]) {
    const hi = Math.max(...dice);
    if (full.some((r) => r.seq[0].d === hi)) full = full.filter((r) => r.seq[0].d === hi);
  }
  return full;
}

function pips(pos, c) {
  let sum = pos.bar[c] * 25;
  for (let i = 0; i < 24; i++) if (own(pos, c, i)) sum += Math.abs(pos.points[i]) * (c === "w" ? i + 1 : 24 - i);
  return sum;
}

function evaluate(pos, c) {
  const opp = c === "w" ? "b" : "w";
  let score = pips(pos, opp) - pips(pos, c) + pos.off[c] * 8 + pos.bar[opp] * 15;
  for (let i = 0; i < 24; i++) {
    const v = pos.points[i] * sign(c);
    if (v === 1) score -= 9; // einzelner Stein = verwundbar
    if (v >= 2) score += 4 + ((c === "w" ? i <= 5 : i >= 18) ? 4 : 0);
  }
  return score;
}

export const backgammon = {
  min: 2,
  max: 2,
  bots: true,

  create(ids) {
    const [w, b] = Math.random() < 0.5 ? ids : [...ids].reverse();
    // Eröffnung: beide würfeln einen Würfel, höherer beginnt mit beiden Zahlen
    let d1, d2;
    do { d1 = 1 + Math.floor(Math.random() * 6); d2 = 1 + Math.floor(Math.random() * 6); } while (d1 === d2);
    const s = {
      white: w, black: b,
      pos: { points: START(), bar: { w: 0, b: 0 }, off: { w: 0, b: 0 } },
      turn: d1 > d2 ? "w" : "b",
      dice: [d1, d2],
      left: [d1, d2],
      phase: "move",
      lastMoves: [],
      winner: null,
    };
    this.prepare(s);
    return s;
  },

  colorOf(s, pid) { return s.white === pid ? "w" : s.black === pid ? "b" : null; },
  turnOf(s) { return s.winner ? null : s.turn === "w" ? s.white : s.black; },

  // Legale Züge berechnen; keine → automatisch weiter
  prepare(s) {
    if (s.phase !== "move") return;
    s.seqs = sequences(s.pos, s.turn, s.left);
    if (!s.seqs.length || !s.seqs[0].seq.length) {
      s.noMove = true;
      this.pass(s);
    } else s.noMove = false;
  },

  pass(s) {
    s.turn = s.turn === "w" ? "b" : "w";
    s.phase = "roll";
    s.left = [];
    s.seqs = null;
    s.botPlan = null;
  },

  legalNow(s) {
    if (s.phase !== "move" || !s.seqs) return [];
    const map = new Map();
    s.seqs.forEach((r) => { const m = r.seq[0]; if (m) map.set(m.from + ">" + m.to + ">" + m.d, m); });
    return [...map.values()];
  },

  action(s, pid, d = {}) {
    if (s.winner) throw new Error("gameOver");
    const c = this.colorOf(s, pid);
    if (!c) throw new Error("notYourGame");
    if (c !== s.turn) throw new Error("notYourTurn");

    if (d.type === "roll" && s.phase === "roll") {
      const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
      s.dice = [a, b];
      s.left = a === b ? [a, a, a, a] : [a, b];
      s.phase = "move";
      s.lastMoves = [];
      this.prepare(s);
      return s;
    }
    if (d.type === "move" && s.phase === "move") {
      const from = d.from === "bar" ? "bar" : Number(d.from);
      const to = d.to === "off" ? "off" : Number(d.to);
      const m = this.legalNow(s).find((x) => x.from === from && x.to === to && (d.d == null || x.d === Number(d.d)));
      if (!m) throw new Error("illegalMove");
      const mv = { ...m };
      s.pos = apply(s.pos, c, mv);
      s.lastMoves.push({ ...mv, c });
      s.left.splice(s.left.indexOf(m.d), 1);
      if (s.pos.off[c] === 15) { s.winner = pid; return s; }
      s.seqs = s.seqs.filter((r) => r.seq[0] && r.seq[0].from === m.from && r.seq[0].to === m.to && r.seq[0].d === m.d).map((r) => ({ seq: r.seq.slice(1), pos: r.pos }));
      if (!s.left.length || !s.seqs.length || !s.seqs[0].seq.length) this.pass(s);
      return s;
    }
    if (d.type === "resign") { s.winner = c === "w" ? s.black : s.white; return s; }
    throw new Error("invalid");
  },

  botMove(s) {
    if (s.phase === "roll") return { type: "roll" };
    // beste ganze Zugfolge wählen, dann deren ersten Zug spielen
    if (!s.botPlan || !s.botPlan.length) {
      let best = null, bestScore = -Infinity;
      for (const r of s.seqs) {
        const sc = evaluate(r.pos, s.turn) + Math.random();
        if (sc > bestScore) { bestScore = sc; best = r.seq; }
      }
      s.botPlan = [...best];
    }
    const m = s.botPlan.shift();
    return { type: "move", from: m.from, to: m.to, d: m.d };
  },

  view(s, pid) {
    const c = this.colorOf(s, pid);
    return {
      game: "backgammon",
      white: s.white, black: s.black,
      myColor: c,
      points: s.pos.points, bar: s.pos.bar, off: s.pos.off,
      turn: s.turn, phase: s.phase, dice: s.dice, left: s.left,
      moves: c === s.turn ? this.legalNow(s) : [],
      lastMoves: s.lastMoves,
      noMove: s.noMove,
      pips: { w: pips(s.pos, "w"), b: pips(s.pos, "b") },
      winner: s.winner,
    };
  },

  onLeave(s, pid) { return this.colorOf(s, pid) ? null : s; },
};
