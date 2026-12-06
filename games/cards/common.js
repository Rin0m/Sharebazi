// Gemeinsame Kartenfunktionen. Karte = "S14" (Farbe S♠ H♥ D♦ C♣, Wert 2..14; 11=J 12=Q 13=K 14=A)
export const SUITS = ["S", "H", "D", "C"];
export const isBot = (id) => String(id).startsWith("bot");
export const suit = (c) => c[0];
export const rank = (c) => Number(c.slice(1));

export function deck(minRank = 2) {
  const d = [];
  for (const s of SUITS) for (let r = minRank; r <= 14; r++) d.push(s + r);
  return d;
}
export function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function sortHand(h, trump) {
  const order = trump ? [trump, ...SUITS.filter((s) => s !== trump)] : SUITS;
  return [...h].sort((a, b) => order.indexOf(suit(a)) - order.indexOf(suit(b)) || rank(b) - rank(a));
}
export const remove = (hand, c) => { const i = hand.indexOf(c); if (i >= 0) hand.splice(i, 1); };

// ───── Stichspiel (Hokm und Schelem) ─────
export function legalTrick(hand, trick) {
  if (!trick.length) return [...hand];
  const led = suit(trick[0].card);
  const follow = hand.filter((c) => suit(c) === led);
  return follow.length ? follow : [...hand];
}
export function trickWinner(trick, trump) {
  const led = suit(trick[0].card);
  let best = trick[0];
  for (const t of trick.slice(1)) {
    const b = best.card, c = t.card;
    if (suit(c) === suit(b) && rank(c) > rank(b)) best = t;
    else if (suit(c) === trump && suit(b) !== trump) best = t;
    else if (suit(c) === led && suit(b) !== led && suit(b) !== trump) best = t;
  }
  return best.seat;
}

// Einfacher Computer für Stichspiele: Partner sitzt gegenüber (seat+2)
export function botTrickCard(hand, trick, trump, seat) {
  const legal = legalTrick(hand, trick);
  const low = (arr) => [...arr].sort((a, b) => rank(a) - rank(b))[0];
  const high = (arr) => [...arr].sort((a, b) => rank(b) - rank(a))[0];
  if (!trick.length) {
    // Ass ohne Trumpf zuerst, sonst niedrigste Karte der längsten Nicht-Trumpf-Farbe
    const aces = legal.filter((c) => rank(c) === 14 && suit(c) !== trump);
    if (aces.length) return aces[0];
    const nonTrump = legal.filter((c) => suit(c) !== trump);
    return low(nonTrump.length ? nonTrump : legal);
  }
  const winner = trickWinner(trick, trump);
  const partnerWins = (winner + 2) % 4 === seat % 4 && trick.length >= 2;
  if (partnerWins) return low(legal);
  const winning = legal.filter((c) => trickWinner([...trick, { seat, card: c }], trump) === seat);
  if (winning.length) {
    // spät im Stich: niedrigste gewinnende; früh: hohe
    return trick.length === 3 ? low(winning) : high(winning);
  }
  return low(legal);
}
