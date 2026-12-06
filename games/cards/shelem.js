// ───── Schelem / شلم ─────
// 4 Spieler, Teams 0+2 gegen 1+3. Je 12 Karten, 4 im Talon.
// Reizen 100–165 (5er-Schritte). Der Gewinner nimmt den Talon, legt 4 ab, wählt Trumpf.
// Punkte: Ass/10 = 10, 5 = 5, jeder Stich 5 (Talon zählt als Stich). Erfüllt: + erzielte Punkte
// (Schelem 165 doppelt), nicht erfüllt: − Gebot. Gegner bekommen immer ihre Punkte. Spiel bis 1165.
import { deck, shuffle, sortHand, suit, rank, remove, legalTrick, trickWinner, botTrickCard, SUITS } from "./common.js";

const TARGET = 1165;
const cardPoints = (c) => (rank(c) === 14 || rank(c) === 10 ? 10 : rank(c) === 5 ? 5 : 0);

function deal(s) {
  const d = shuffle(deck());
  s.hands = [0, 1, 2, 3].map((i) => d.slice(i * 12, i * 12 + 12));
  s.widow = d.slice(48);
  s.discard = [];
  s.trump = null;
  s.trick = [];
  s.lastTrick = null;
  s.won = [[], []]; // gewonnene Karten pro Team
  s.trickCount = [0, 0];
  s.bid = 95;
  s.bidder = null;
  s.passed = [false, false, false, false];
  s.turn = (s.dealer + 1) % 4;
  s.phase = "bid";
}

export const shelem = {
  seats: [4, 4],

  create(ids) {
    const s = { players: ids, scores: [0, 0], dealer: Math.floor(Math.random() * 4), result: null, last: null };
    deal(s);
    return s;
  },

  turnOf: (s) => (s.result || s.phase === "handEnd" ? null : s.players[s.turn]),

  nextBidder(s) {
    for (let k = 1; k <= 4; k++) {
      const n = (s.turn + k) % 4;
      if (!s.passed[n]) return n;
    }
    return s.turn;
  },

  action(s, seat, d) {
    if (d.type === "next" && s.phase === "handEnd") { s.dealer = (s.dealer + 1) % 4; deal(s); return s; }
    if (seat !== s.turn) throw new Error("notYourTurn");

    if (s.phase === "bid") {
      if (d.type === "pass") s.passed[seat] = true;
      else {
        const v = Number(d.value);
        if (!(v > s.bid && v <= 165 && v % 5 === 0)) throw new Error("invalid");
        s.bid = v; s.bidder = seat;
      }
      const left = [0, 1, 2, 3].filter((i) => !s.passed[i]);
      if (left.length === 0) { s.bidder = (s.dealer + 1) % 4; s.bid = 100; } // alle passen → Pflichtgebot 100
      if (left.length <= 1 && (s.bidder !== null || left.length === 0)) {
        if (s.bidder === null) { s.bidder = left[0]; s.bid = 100; }
        s.hands[s.bidder].push(...s.widow);
        s.widow = [];
        s.turn = s.bidder;
        s.phase = "discard";
        return s;
      }
      s.turn = this.nextBidder(s);
      return s;
    }
    if (s.phase === "discard") {
      const cards = Array.isArray(d.cards) ? d.cards : [];
      const hand = s.hands[seat];
      if (cards.length !== 4 || new Set(cards).size !== 4 || !cards.every((c) => hand.includes(c))) throw new Error("invalid");
      if (!SUITS.includes(d.trump)) throw new Error("invalid");
      cards.forEach((c) => remove(hand, c));
      s.discard = cards;
      s.trump = d.trump;
      s.phase = "play";
      return s;
    }
    if (s.phase === "play") {
      const hand = s.hands[seat];
      if (!legalTrick(hand, s.trick).includes(d.card)) throw new Error("illegalMove");
      remove(hand, d.card);
      s.trick.push({ seat, card: d.card });
      if (s.trick.length < 4) { s.turn = (seat + 1) % 4; return s; }
      const w = trickWinner(s.trick, s.trump);
      s.won[w % 2].push(...s.trick.map((t) => t.card));
      s.trickCount[w % 2]++;
      s.lastTrick = { cards: s.trick, winner: w };
      s.trick = [];
      s.turn = w;
      if (s.hands.every((h) => !h.length)) this.scoreHand(s);
      return s;
    }
    throw new Error("invalid");
  },

  scoreHand(s) {
    const bt = s.bidder % 2;
    const pts = [0, 1].map((t) => s.won[t].reduce((a, c) => a + cardPoints(c), 0) + s.trickCount[t] * 5);
    pts[bt] += s.discard.reduce((a, c) => a + cardPoints(c), 0) + 5; // Talon = ein Stich
    const made = pts[bt] >= s.bid;
    const gain = [0, 0];
    gain[bt] = made ? (s.bid === 165 ? 330 : pts[bt]) : -s.bid;
    gain[1 - bt] = pts[1 - bt];
    s.scores[0] += gain[0]; s.scores[1] += gain[1];
    s.last = { pts, gain, made, bid: s.bid, bidder: s.bidder };
    s.hand = (s.hand || 0) + 1;
    const win = [0, 1].filter((t) => s.scores[t] >= TARGET);
    if (win.length || s.hand >= 20) s.result = { team: s.scores[0] >= s.scores[1] ? 0 : 1 }; // höchstens 20 Runden
    else s.phase = "handEnd";
  },

  botMove(s, seat) {
    const hand = s.hands[seat];
    if (s.phase === "handEnd") return { type: "next" };
    if (s.phase === "bid") {
      // Stärke grob schätzen: Punktkarten + hohe Karten + lange Farbe
      const strength = hand.reduce((a, c) => a + cardPoints(c) + (rank(c) >= 12 ? 4 : 0), 0) +
        Math.max(...SUITS.map((st) => hand.filter((c) => suit(c) === st).length)) * 6;
      const raw = 70 + strength * 0.55;
      const max = Math.min(165, raw - (raw % 5));
      const next = s.bid + 5;
      return next <= max && next <= 165 ? { type: "bid", value: next } : { type: "pass" };
    }
    if (s.phase === "discard") {
      const count = (st) => hand.filter((c) => suit(c) === st).length + hand.filter((c) => suit(c) === st).reduce((a, c) => a + rank(c), 0) / 20;
      const trump = [...SUITS].sort((a, b) => count(b) - count(a))[0];
      const cards = [...hand].filter((c) => suit(c) !== trump).sort((a, b) => cardPoints(a) - cardPoints(b) || rank(a) - rank(b)).slice(0, 4);
      while (cards.length < 4) cards.push(hand.find((c) => !cards.includes(c)));
      return { cards, trump };
    }
    return { card: botTrickCard(hand, s.trick, s.trump, seat) };
  },

  view(s, seat) {
    return {
      variant: "shelem",
      phase: s.result ? "end" : s.phase,
      hand: seat >= 0 ? sortHand(s.hands[seat], s.trump) : [],
      legal: seat === s.turn && s.phase === "play" ? legalTrick(s.hands[seat], s.trick) : [],
      counts: s.hands.map((h) => h.length),
      trick: s.trick,
      lastTrick: s.lastTrick,
      trump: s.trump,
      bid: s.bid,
      bidder: s.bidder,
      passed: s.passed,
      dealer: s.dealer,
      turn: s.turn,
      trickCount: s.trickCount,
      scores: s.scores,
      target: TARGET,
      last: s.last,
      result: s.result,
    };
  },
};
