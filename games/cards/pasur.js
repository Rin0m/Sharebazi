// ───── Pasur / پاسور (auch Chahar Barg) ─────
// 2–4 Spieler, jeder für sich. Je 4 Karten, 4 offen auf dem Tisch.
// Zahlenkarte (A=1 … 10) nimmt Karten, die zusammen mit ihr 11 ergeben.
// Bube nimmt alles außer Dame und König. Dame nimmt eine Dame, König einen König.
// Tisch leergeräumt (nicht mit Bube) = Sur, 5 Punkte.
// Wertung: meiste Kreuz (ab 7) = 7, Kreuz-2 = 2, Karo-10 = 3, jedes Ass und jeder Bube = 1. Spiel bis 62.
import { deck, shuffle, suit, rank, remove } from "./common.js";

const TARGET = 62;
const val = (c) => (rank(c) === 14 ? 1 : rank(c)); // Ass = 1
const isNum = (c) => val(c) <= 10;

// Beste Auswahl an Tischkarten für eine gespielte Karte (möglichst viele Karten)
export function capture(table, card) {
  const r = rank(card);
  if (r === 11) return table.filter((c) => rank(c) !== 12 && rank(c) !== 13);
  if (r === 12 || r === 13) { const m = table.find((c) => rank(c) === r); return m ? [m] : []; }
  const need = 11 - val(card);
  const nums = table.filter(isNum);
  // alle Teilmengen mit Summe = need
  const groups = [];
  const n = nums.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    let sum = 0;
    for (let i = 0; i < n; i++) if (mask & (1 << i)) sum += val(nums[i]);
    if (sum === need) groups.push(mask);
  }
  // größte Kombination disjunkter Gruppen
  let best = 0, bestCount = 0;
  const bits = (m) => { let k = 0; while (m) { k += m & 1; m >>= 1; } return k; };
  (function rec(i, used) {
    if (bits(used) > bestCount) { bestCount = bits(used); best = used; }
    for (let j = i; j < groups.length; j++) if (!(groups[j] & used)) rec(j + 1, used | groups[j]);
  })(0, 0);
  return nums.filter((_, i) => best & (1 << i));
}

function dealRound(s) {
  const n = s.players.length;
  for (let i = 0; i < n; i++) s.hands[i] = s.deck.splice(0, 4);
}

function startHand(s) {
  let d = shuffle(deck());
  // keine Buben in der Startauslage
  let table = [];
  while (table.length < 4) {
    const c = d.shift();
    if (rank(c) === 11) d.push(c); else table.push(c);
  }
  s.deck = d;
  s.table = table;
  s.hands = s.players.map(() => []);
  s.taken = s.players.map(() => []);
  s.surs = s.players.map(() => 0);
  s.lastTaker = null;
  s.lastPlay = null;
  s.turn = (s.dealer + 1) % s.players.length;
  dealRound(s);
  s.phase = "play";
}

function scoreHand(s) {
  const n = s.players.length;
  if (s.lastTaker !== null) s.taken[s.lastTaker].push(...s.table);
  s.table = [];
  const clubs = s.taken.map((t) => t.filter((c) => suit(c) === "C").length);
  const maxC = Math.max(...clubs);
  const pts = s.taken.map((t, i) => {
    let p = s.surs[i] * 5;
    if (clubs[i] === maxC && clubs.filter((x) => x === maxC).length === 1 && maxC >= 7) p += 7;
    t.forEach((c) => {
      if (c === "C2") p += 2;
      if (c === "D10") p += 3;
      if (rank(c) === 14 || rank(c) === 11) p += 1;
    });
    return p;
  });
  pts.forEach((p, i) => (s.scores[i] += p));
  s.last = { pts, clubs, surs: [...s.surs] };
  const top = Math.max(...s.scores);
  if (top >= TARGET) s.result = { seat: s.scores.indexOf(top) };
  else s.phase = "handEnd";
}

export const pasur = {
  seats: [2, 4],

  create(ids) {
    const s = { players: ids, scores: ids.map(() => 0), dealer: Math.floor(Math.random() * ids.length), result: null, last: null };
    startHand(s);
    return s;
  },

  turnOf: (s) => (s.result || s.phase === "handEnd" ? null : s.players[s.turn]),

  action(s, seat, d) {
    if (d.type === "next" && s.phase === "handEnd") { s.dealer = (s.dealer + 1) % s.players.length; startHand(s); return s; }
    if (s.phase !== "play" || seat !== s.turn) throw new Error("notYourTurn");
    const hand = s.hands[seat];
    if (!hand.includes(d.card)) throw new Error("illegalMove");
    remove(hand, d.card);
    const got = capture(s.table, d.card);
    const lastOfHand = !s.deck.length && s.hands.every((h) => !h.length);
    if (got.length) {
      s.table = s.table.filter((c) => !got.includes(c));
      s.taken[seat].push(d.card, ...got);
      s.lastTaker = seat;
      const sur = !s.table.length && rank(d.card) !== 11 && !lastOfHand;
      if (sur) s.surs[seat]++;
      s.lastPlay = { seat, card: d.card, got, sur };
    } else {
      s.table.push(d.card);
      s.lastPlay = { seat, card: d.card, got: [] };
    }
    s.turn = (seat + 1) % s.players.length;
    if (s.hands.every((h) => !h.length)) {
      if (s.deck.length >= 4 * s.players.length) dealRound(s);
      else scoreHand(s);
    }
    return s;
  },

  botMove(s, seat) {
    if (s.phase === "handEnd") return { type: "next" };
    const hand = s.hands[seat];
    const worth = (cards) => cards.reduce((a, c) => a + 1 + (suit(c) === "C" ? 1 : 0) + (c === "C2" ? 4 : 0) + (c === "D10" ? 6 : 0) + (rank(c) === 14 || rank(c) === 11 ? 2 : 0), 0);
    let best = null, bestScore = -Infinity;
    for (const c of hand) {
      const got = capture(s.table, c);
      let sc = got.length ? worth([c, ...got]) + (got.length === s.table.length && rank(c) !== 11 ? 12 : 0) : -worth([c]) - (rank(c) === 11 ? 8 : 0);
      sc += Math.random() * 0.5;
      if (sc > bestScore) { bestScore = sc; best = c; }
    }
    return { card: best };
  },

  view(s, seat) {
    return {
      variant: "pasur",
      phase: s.result ? "end" : s.phase,
      hand: seat >= 0 ? [...s.hands[seat]].sort((a, b) => val(a) - val(b)) : [],
      legal: seat === s.turn && s.phase === "play" ? s.hands[seat] : [],
      preview: seat === s.turn && s.phase === "play" ? Object.fromEntries(s.hands[seat].map((c) => [c, capture(s.table, c)])) : {},
      counts: s.hands.map((h) => h.length),
      table: s.table,
      taken: s.taken.map((t) => t.length),
      surs: s.surs,
      deck: s.deck.length,
      turn: s.turn,
      lastPlay: s.lastPlay,
      scores: s.scores,
      target: TARGET,
      last: s.last,
      result: s.result,
    };
  },
};
