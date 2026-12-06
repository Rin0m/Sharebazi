// ───── Kartenspiele: Hokm, Schelem, Pasur, Mau-Mau ─────
// Rahmen um die Varianten: Sitzplätze, Computer, automatische nächste Runde.
import { hokm } from "./cards/hokm.js";
import { shelem } from "./cards/shelem.js";
import { pasur } from "./cards/pasur.js";
import { maumau } from "./cards/maumau.js";

const VARIANTS = { hokm, shelem, pasur, maumau };
const isBot = (id) => String(id).startsWith("bot");

// Teamspiele: Team Rot sitzt auf Platz 0 und 2, Team Blau auf 1 und 3 (Partner gegenüber).
// Wunsch-Team wird respektiert, der Rest verteilt sich, freie Plätze bekommt der Computer.
function seatTeams(ids, prefs) {
  const humans = ids.filter((id) => !isBot(id));
  const bots = ids.filter(isBot);
  const team = { red: [], blue: [] };
  for (const id of humans) {
    const want = prefs[id]?.team;
    if ((want === "red" || want === "blue") && team[want].length < 2) team[want].push(id);
  }
  for (const id of humans.filter((h) => !team.red.includes(h) && !team.blue.includes(h))) {
    const t = team.red.length <= team.blue.length ? "red" : "blue";
    if (team[t].length < 2) team[t].push(id);
  }
  let n = 90;
  for (const t of ["red", "blue"]) while (team[t].length < 2) team[t].push(bots.shift() || "bot" + n++);
  return [team.red[0], team.blue[0], team.red[1], team.blue[1]];
}
const NEXT_HAND_MS = 6000;
const V = (o) => VARIANTS[o?.variant] || hokm;

export const cards = {
  min: 2,
  max: 5,
  minShown: 2,
  bots: true,
  fillSeats: true,
  botDelay: 700,

  checkOptions: (o) => (VARIANTS[o.variant] ? null : "invalid"),
  limits: (o) => ({ min: V(o).seats[0], max: V(o).seats[1] }),
  // Hokm/Schelem immer zu viert; sonst gewählte Plätze (gegen Computer) oder alle Menschen
  botFill(h, o) {
    const [min, max] = V(o).seats;
    const want = min === max ? min : o.vsBot ? Math.min(max, Math.max(min, Number(o.seats) || max)) : Math.max(min, h);
    return Math.max(0, want - h);
  },

  create(ids, o) {
    const variant = VARIANTS[o.variant] ? o.variant : "hokm";
    if (variant === "hokm" || variant === "shelem") ids = seatTeams(ids, o.prefs || {});
    return { variant, ids: [...ids], inner: VARIANTS[variant].create([...ids], o), nextAt: null };
  },

  turnOf: (s) => VARIANTS[s.variant].turnOf(s.inner),

  afterChange(s) {
    if (s.inner.phase === "handEnd" && !s.inner.result) s.nextAt ??= Date.now() + NEXT_HAND_MS;
    else s.nextAt = null;
  },

  action(s, pid, d = {}) {
    const seat = s.ids.indexOf(pid);
    if (seat < 0) throw new Error("notYourGame");
    if (s.inner.result) throw new Error("gameOver");
    VARIANTS[s.variant].action(s.inner, seat, d);
    this.afterChange(s);
    return s;
  },

  botMove: (s, who) => VARIANTS[s.variant].botMove(s.inner, s.ids.indexOf(who)),

  timer: (s) => s.nextAt,
  onTimer(s) {
    VARIANTS[s.variant].action(s.inner, -1, { type: "next" });
    s.nextAt = null;
    this.afterChange(s);
    return s;
  },

  view(s, pid) {
    const seat = s.ids.indexOf(pid);
    return { game: "cards", ...VARIANTS[s.variant].view(s.inner, seat), seat, players: s.ids, nextAt: s.nextAt };
  },

  // Wer geht, wird vom Computer ersetzt
  onLeave(s, pid) {
    const seat = s.ids.indexOf(pid);
    if (seat < 0) return s;
    s.ids[seat] = "bot" + (seat + 11);
    s.inner.players[seat] = s.ids[seat];
    return s;
  },
};
