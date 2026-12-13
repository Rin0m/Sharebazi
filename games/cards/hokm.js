// ───── Hokm / حکم ─────
// 4 Spieler, Teams 0+2 gegen 1+3. Der Hakem sieht 5 Karten und wählt Trumpf.
// Wer zuerst 7 Stiche hat, gewinnt die Runde. Kot (7:0) = 2 Punkte (gegen den Hakem 3). Spiel bis 7.
import { deck, shuffle, sortHand, suit, rank, remove, legalTrick, trickWinner, botTrickCard, SUITS } from "./common.js";

const TARGET = 7;

function deal(s) {
  const d = shuffle(deck());
  s.hands = [0, 1, 2, 3].map((i) => d.slice(i * 13, i * 13 + 13));
  s.trump = null;
  s.trick = [];
  s.lastTrick = null;
  s.tricks = [0, 0];
  s.turn = s.hakem;
  s.phase = "trump";
}

export const hokm = {
  seats: [4, 4],

  create(ids) {
    const s = { players: ids, scores: [0, 0], hakem: Math.floor(Math.random() * 4), hand: 0, result: null };
    deal(s);
    return s;
  },

  turnOf: (s) => (s.result ? null : s.phase === "trump" ? s.players[s.hakem] : s.phase === "play" ? s.players[s.turn] : null),

  action(s, seat, d) {
    if (s.phase === "trump") {
      if (seat !== s.hakem || !SUITS.includes(d.suit)) throw new Error("notYourTurn");
      s.trump = d.suit;
      s.phase = "play";
      return s;
    }
    if (d.type === "next" && s.phase === "handEnd") { s.hand++; deal(s); return s; }
    if (s.phase !== "play" || seat !== s.turn) throw new Error("notYourTurn");
    const hand = s.hands[seat];
    if (!legalTrick(hand, s.trick).includes(d.card)) throw new Error("illegalMove");
    remove(hand, d.card);
    s.trick.push({ seat, card: d.card });
    if (s.trick.length < 4) { s.turn = (seat + 1) % 4; return s; }
    const w = trickWinner(s.trick, s.trump);
    s.tricks[w % 2]++;
    s.lastTrick = { cards: s.trick, winner: w };
    s.trick = [];
    s.turn = w;
    const team = s.tricks[0] === 7 ? 0 : s.tricks[1] === 7 ? 1 : -1;
    if (team >= 0) {
      const kot = s.tricks[1 - team] === 0;
      const hakemTeam = s.hakem % 2;
      s.scores[team] += kot ? (team !== hakemTeam ? 3 : 2) : 1;
      s.handWinner = { team, kot };
      if (team !== hakemTeam) s.hakem = (s.hakem + 1) % 4;
      if (s.scores[team] >= TARGET) s.result = { team };
      else s.phase = "handEnd";
    }
    return s;
  },

  botMove(s, seat) {
    if (s.phase === "trump") {
      const h = s.hands[seat].slice(0, 5);
      const score = (st) => h.filter((c) => suit(c) === st).reduce((a, c) => a + 10 + rank(c), 0);
      return { suit: [...SUITS].sort((a, b) => score(b) - score(a))[0] };
    }
    if (s.phase === "handEnd") return { type: "next" };
    return { card: botTrickCard(s.hands[seat], s.trick, s.trump, seat) };
  },

  view(s, seat) {
    const hand = seat >= 0 ? (s.phase === "trump" ? s.hands[seat].slice(0, 5) : s.hands[seat]) : [];
    return {
      variant: "hokm",
      phase: s.result ? "end" : s.phase,
      hand: sortHand(hand, s.trump),
      legal: seat === s.turn && s.phase === "play" ? legalTrick(s.hands[seat], s.trick) : [],
      counts: s.hands.map((h) => h.length),
      trick: s.trick,
      lastTrick: s.lastTrick,
      trump: s.trump,
      hakem: s.hakem,
      turn: s.turn,
      tricks: s.tricks,
      scores: s.scores,
      target: TARGET,
      handWinner: s.handWinner,
      result: s.result,
    };
  },
};
