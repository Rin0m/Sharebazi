// ───── Mau-Mau ─────
// 32 Karten (7 bis Ass), je 5 Karten. Gleiche Farbe oder gleicher Wert.
// 7: Nächster zieht 2 (stapelbar), 8: Nächster setzt aus, Bube: Farbe wünschen (auf alles).
// Wer nicht kann, zieht eine Karte und darf sie gleich legen. Wer zuerst keine Karten hat, gewinnt.
import { deck, shuffle, suit, rank, remove, SUITS } from "./common.js";

function top(s) { return s.pile[s.pile.length - 1]; }

function canPlay(s, c) {
  const t = top(s);
  if (s.drawPenalty) return rank(c) === 7;
  if (rank(c) === 11) return true; // Bube passt immer
  const wanted = s.wish || suit(t);
  return suit(c) === wanted || (!s.wish && rank(c) === rank(t));
}

function draw(s, seat, n) {
  for (let i = 0; i < n; i++) {
    if (!s.deck.length) {
      const t = s.pile.pop();
      s.deck = shuffle(s.pile);
      s.pile = [t];
    }
    if (s.deck.length) s.hands[seat].push(s.deck.pop());
  }
}

export const maumau = {
  seats: [2, 5],

  create(ids) {
    const d = shuffle(deck(7));
    const s = {
      players: ids,
      hands: ids.map(() => d.splice(0, 5)),
      deck: d,
      pile: [],
      wish: null,
      drawPenalty: 0,
      drew: false,
      turn: Math.floor(Math.random() * ids.length),
      dir: 1,
      last: null,
      result: null,
    };
    // Startkarte: keine Sonderkarte
    let i = s.deck.findIndex((c) => ![7, 8, 11].includes(rank(c)));
    s.pile.push(s.deck.splice(i, 1)[0]);
    return s;
  },

  turnOf: (s) => (s.result ? null : s.players[s.turn]),
  next(s, skip = 0) { s.turn = (s.turn + 1 + skip) % s.players.length; s.drew = false; },

  action(s, seat, d) {
    if (s.result) throw new Error("gameOver");
    if (seat !== s.turn) throw new Error("notYourTurn");
    const hand = s.hands[seat];

    if (d.type === "draw") {
      if (s.drawPenalty) { draw(s, seat, s.drawPenalty); s.last = { seat, drew: s.drawPenalty }; s.drawPenalty = 0; this.next(s); return s; }
      if (s.drew) { s.last = { seat, passed: true }; this.next(s); return s; } // schon gezogen → passen
      draw(s, seat, 1);
      s.drew = true;
      s.last = { seat, drew: 1 };
      const newCard = hand[hand.length - 1];
      if (!canPlay(s, newCard)) { this.next(s); } // gezogene Karte passt nicht → weiter
      return s;
    }
    if (d.type === "play") {
      if (!hand.includes(d.card) || !canPlay(s, d.card)) throw new Error("illegalMove");
      if (s.drew && d.card !== hand[hand.length - 1]) throw new Error("illegalMove"); // nur die gezogene Karte
      remove(hand, d.card);
      s.pile.push(d.card);
      s.wish = null;
      s.last = { seat, card: d.card };
      if (!hand.length) { s.result = { seat }; return s; }
      const r = rank(d.card);
      if (r === 11) s.wish = SUITS.includes(d.wish) ? d.wish : suit(d.card);
      if (r === 7) { s.drawPenalty += 2; this.next(s); }
      else if (r === 8) this.next(s, 1);
      else this.next(s);
      return s;
    }
    throw new Error("invalid");
  },

  botMove(s, seat) {
    const hand = s.hands[seat];
    const playable = (s.drew ? [hand[hand.length - 1]] : hand).filter((c) => canPlay(s, c));
    if (!playable.length) return { type: "draw" };
    // Sonderkarten 7/8 bevorzugen, Buben aufheben
    const sorted = [...playable].sort((a, b) => {
      const w = (c) => (rank(c) === 11 ? -10 : rank(c) === 7 || rank(c) === 8 ? 5 : 0) + rank(c) / 20;
      return w(b) - w(a);
    });
    const card = sorted[0];
    const counts = SUITS.map((st) => hand.filter((c) => suit(c) === st && c !== card).length);
    return { type: "play", card, wish: SUITS[counts.indexOf(Math.max(...counts))] };
  },

  view(s, seat) {
    const hand = seat >= 0 ? s.hands[seat] : [];
    const myTurn = seat === s.turn && !s.result;
    return {
      variant: "maumau",
      phase: s.result ? "end" : "play",
      hand: [...hand].sort((a, b) => SUITS.indexOf(suit(a)) - SUITS.indexOf(suit(b)) || rank(a) - rank(b)),
      legal: myTurn ? (s.drew ? [hand[hand.length - 1]] : hand).filter((c) => canPlay(s, c)) : [],
      counts: s.hands.map((h) => h.length),
      top: top(s),
      wish: s.wish,
      drawPenalty: s.drawPenalty,
      drew: s.drew,
      deck: s.deck.length,
      turn: s.turn,
      last: s.last,
      result: s.result,
    };
  },
};
