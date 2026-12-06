// ───── Mafia / مافیا ─────
// Rollen: Mafia, Arzt, Detektiv, Bürger. Der Server ist Spielleiter.
// Ablauf: night (Mafia tötet, Arzt rettet, Detektiv prüft) → day (Gespräch, Timer) → vote → night …

const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const NIGHT_MS = 60 * 1000;
const VOTE_MS = 90 * 1000;

const isBot = (id) => String(id).startsWith("bot");
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export const mafia = {
  min: 5,
  max: 50,
  minShown: 2,
  bots: true,
  fillSeats: true,
  // zu wenige Spieler → Computer füllt auf (gegen Computer: mindestens 6)
  botFill: (h, o) => Math.max(0, (o.vsBot ? 6 : 5) - h),

  // Computer handelt nachts nach Rolle und stimmt tagsüber ab
  botStep(s) {
    if (s.result) return null;
    const alive = s.players.filter((p) => s.alive[p]);
    const bots = alive.filter(isBot);
    if (s.phase === "night") {
      for (const b of bots) {
        const r = s.role[b];
        if (r === "mafia" && !s.night.kill[b]) {
          const mates = Object.values(s.night.kill);
          const t = mates.length ? mates[0] : pick(alive.filter((p) => s.role[p] !== "mafia"));
          return { who: b, data: { type: "kill", target: t } };
        }
        if (r === "doctor" && !s.night.save) return { who: b, data: { type: "save", target: pick(alive) } };
        if (r === "detective" && !s.night.check) {
          const known = (s.checks[b] || []).map((c) => c.target);
          const opts = alive.filter((p) => p !== b && !known.includes(p));
          if (opts.length) return { who: b, data: { type: "check", target: pick(opts) } };
        }
      }
    }
    if (s.phase === "vote") {
      const b = bots.find((p) => !s.votes[p]);
      if (!b) return null;
      const others = alive.filter((p) => p !== b);
      let t;
      if (s.role[b] === "mafia") t = pick(others.filter((p) => s.role[p] !== "mafia")) || pick(others);
      else {
        const found = (s.checks[b] || []).find((c) => c.mafia && s.alive[c.target]);
        // sonst der Mehrheit folgen oder zufällig
        const counts = {};
        Object.values(s.votes).forEach((v) => v !== "skip" && v !== b && (counts[v] = (counts[v] || 0) + 1));
        const lead = Object.keys(counts).sort((x, y) => counts[y] - counts[x])[0];
        t = found ? found.target : lead && Math.random() < 0.6 ? lead : pick(others);
      }
      return { who: b, data: { type: "vote", target: t } };
    }
    return null;
  },

  create(ids, opts = {}) {
    const n = ids.length;
    const mafiaCount = n >= 10 ? 3 : n >= 7 ? 2 : 1;
    const roles = shuffle([...Array(mafiaCount).fill("mafia"), "doctor", "detective", ...Array(n - mafiaCount - 2).fill("citizen")]);
    const role = {};
    shuffle(ids).forEach((id, i) => (role[id] = roles[i]));
    const s = {
      players: ids,
      role,
      alive: Object.fromEntries(ids.map((id) => [id, true])),
      dayMinutes: [2, 3, 5].includes(Number(opts.minutes)) ? Number(opts.minutes) : 3,
      day: 1,
      phase: "night",
      endsAt: Date.now() + NIGHT_MS,
      night: { kill: {}, save: null, check: null },
      checks: {}, // Detektiv: [{ target, mafia }]
      lastNight: null, // { killed, saved }
      votes: {},
      lastVote: null, // { out, role, tie }
      result: null,
    };
    return s;
  },

  turnOf: () => null,
  timer: (s) => (s.result ? null : s.endsAt),
  onTimer(s) {
    if (s.phase === "night") this.resolveNight(s);
    else if (s.phase === "day") { s.phase = "vote"; s.endsAt = Date.now() + VOTE_MS; }
    else if (s.phase === "vote") this.resolveVote(s);
    return s;
  },

  aliveWith(s, r) { return s.players.filter((p) => s.alive[p] && s.role[p] === r); },

  checkWin(s) {
    const alive = s.players.filter((p) => s.alive[p]);
    const m = alive.filter((p) => s.role[p] === "mafia").length;
    if (m === 0) s.result = { winner: "town" };
    else if (m >= alive.length - m) s.result = { winner: "mafia" };
    return !!s.result;
  },

  nightDone(s) {
    const mafiaAlive = this.aliveWith(s, "mafia");
    const killChosen = mafiaAlive.every((p) => s.night.kill[p]);
    const docOk = !this.aliveWith(s, "doctor").length || s.night.save;
    const detOk = !this.aliveWith(s, "detective").length || s.night.check;
    return killChosen && docOk && detOk;
  },

  resolveNight(s) {
    // Mafia-Ziel: Mehrheit der Mafia-Stimmen (bei Gleichstand das erste)
    const count = {};
    Object.values(s.night.kill).forEach((v) => (count[v] = (count[v] || 0) + 1));
    const target = Object.keys(count).sort((a, b) => count[b] - count[a])[0] || null;
    const saved = target && s.night.save === target;
    if (target && !saved) s.alive[target] = false;
    s.lastNight = { killed: saved ? null : target, saved: !!saved };
    s.night = { kill: {}, save: null, check: null };
    if (this.checkWin(s)) return;
    s.phase = "day";
    s.endsAt = Date.now() + s.dayMinutes * 60 * 1000;
    s.votes = {};
  },

  resolveVote(s) {
    const count = {};
    Object.values(s.votes).forEach((v) => (count[v] = (count[v] || 0) + 1));
    const max = Math.max(0, ...Object.values(count));
    const top = Object.keys(count).filter((k) => count[k] === max);
    const alive = s.players.filter((p) => s.alive[p]).length;
    let out = null;
    // nur raus, wenn eindeutig und mehr als die Hälfte der "nicht-Enthaltungen"
    if (top.length === 1 && top[0] !== "skip" && max > 0) out = top[0];
    if (out) s.alive[out] = false;
    s.lastVote = { out, role: out ? s.role[out] : null, tie: top.length > 1 };
    s.votes = {};
    if (this.checkWin(s)) return;
    s.day++;
    s.phase = "night";
    s.endsAt = Date.now() + NIGHT_MS;
  },

  action(s, pid, d = {}) {
    if (s.result) throw new Error("gameOver");
    if (!s.players.includes(pid)) throw new Error("notYourGame");
    if (!s.alive[pid]) throw new Error("invalid");
    const r = s.role[pid];
    const target = d.target;
    const validTarget = (x) => s.players.includes(x) && s.alive[x];

    if (s.phase === "night") {
      if (r === "mafia" && d.type === "kill" && validTarget(target) && s.role[target] !== "mafia") s.night.kill[pid] = target;
      else if (r === "doctor" && d.type === "save" && validTarget(target)) s.night.save = target;
      else if (r === "detective" && d.type === "check" && validTarget(target) && !s.night.check) {
        s.night.check = target;
        (s.checks[pid] ||= []).push({ target, mafia: s.role[target] === "mafia" });
      } else throw new Error("invalid");
      if (this.nightDone(s)) this.resolveNight(s);
      return s;
    }
    if (s.phase === "day" && d.type === "startVote") {
      s.phase = "vote";
      s.endsAt = Date.now() + VOTE_MS;
      return s;
    }
    if (s.phase === "vote" && d.type === "vote") {
      if (target !== "skip" && (!validTarget(target) || target === pid)) throw new Error("invalid");
      s.votes[pid] = target;
      const alive = s.players.filter((p) => s.alive[p]);
      if (alive.every((p) => s.votes[p])) this.resolveVote(s);
      return s;
    }
    throw new Error("invalid");
  },

  view(s, pid) {
    const r = s.role[pid];
    const done = !!s.result;
    const roles = {};
    s.players.forEach((p) => {
      if (done || p === pid || (r === "mafia" && s.role[p] === "mafia")) roles[p] = s.role[p];
    });
    // Tote und aufgedeckte Rollen sieht jeder nicht – nur bei Spielende
    return {
      game: "mafia",
      phase: done ? "end" : s.phase,
      day: s.day,
      endsAt: s.endsAt,
      total: s.phase === "day" ? s.dayMinutes * 60 : s.phase === "night" ? NIGHT_MS / 1000 : VOTE_MS / 1000,
      players: s.players,
      alive: s.alive,
      myRole: r || null,
      amAlive: !!s.alive[pid],
      roles,
      myNight: s.phase === "night" ? (r === "mafia" ? s.night.kill[pid] : r === "doctor" ? s.night.save : r === "detective" ? s.night.check : null) : null,
      mafiaPicks: r === "mafia" ? s.night.kill : null,
      checks: r === "detective" ? s.checks[pid] || [] : [],
      lastNight: s.lastNight,
      lastVote: s.lastVote,
      votes: s.phase === "vote" ? s.votes : {},
      result: s.result,
    };
  },

  onLeave(s, pid) {
    if (!s.players.includes(pid)) return s;
    s.alive[pid] = false;
    if (this.checkWin(s)) return s;
    if (s.phase === "night" && this.nightDone(s)) this.resolveNight(s);
    if (s.phase === "vote" && s.players.filter((p) => s.alive[p]).every((p) => s.votes[p])) this.resolveVote(s);
    return s;
  },
};
