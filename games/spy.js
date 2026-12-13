// ───── Spion / جاسوس ─────
// Alle außer dem Spion kennen den Ort. Man stellt sich Fragen, dann wird abgestimmt.
// Ablauf: talk (Timer) → vote → reveal (Spion darf Ort raten, wenn er erwischt wurde) → end

const LOCATIONS = {
  fa: ["فرودگاه", "بیمارستان", "مدرسه", "رستوران", "سینما", "ساحل", "کتابخانه", "بانک", "ایستگاه قطار", "پارک", "بازار", "مسجد", "باشگاه ورزشی", "آرایشگاه", "هتل", "کشتی", "زیردریایی", "ایستگاه فضایی", "سیرک", "باغ وحش", "ایستگاه پلیس", "آتش‌نشانی", "دانشگاه", "عروسی", "کافه", "استخر", "موزه", "کوه", "اتوبوس", "مزرعه"],
  de: ["Flughafen", "Krankenhaus", "Schule", "Restaurant", "Kino", "Strand", "Bibliothek", "Bank", "Bahnhof", "Park", "Basar", "Moschee", "Fitnessstudio", "Friseur", "Hotel", "Schiff", "U-Boot", "Raumstation", "Zirkus", "Zoo", "Polizeiwache", "Feuerwehr", "Universität", "Hochzeit", "Café", "Schwimmbad", "Museum", "Berg", "Bus", "Bauernhof"],
  en: ["Airport", "Hospital", "School", "Restaurant", "Cinema", "Beach", "Library", "Bank", "Train station", "Park", "Bazaar", "Mosque", "Gym", "Barber shop", "Hotel", "Ship", "Submarine", "Space station", "Circus", "Zoo", "Police station", "Fire station", "University", "Wedding", "Café", "Swimming pool", "Museum", "Mountain", "Bus", "Farm"],
};

const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const isBot = (id) => String(id).startsWith("bot");
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export const spy = {
  min: 3,
  max: 50,
  minShown: 2,
  bots: true,
  fillSeats: true,
  // zu wenige Spieler → Computer füllt auf (gegen Computer: mindestens 4)
  botFill: (h, o) => Math.max(0, (o.vsBot ? 4 : 3) - h),

  // Computer stimmt ab und rät als Spion
  botStep(s) {
    if (s.result) return null;
    if (s.phase === "vote") {
      const who = s.players.find((p) => isBot(p) && !s.votes[p]);
      if (who) {
        const others = s.players.filter((p) => p !== who);
        // Nicht-Spion-Computer hat eine kleine Chance, den Spion zu erkennen
        const target = who !== s.spy && Math.random() < 0.35 ? s.spy : pick(others);
        return { who, data: { type: "vote", target: target === who ? others[0] : target } };
      }
    }
    if (s.phase === "spyGuess" && isBot(s.spy)) return { who: s.spy, data: { type: "guess", location: Math.floor(Math.random() * 30) } };
    return null;
  },

  create(ids, opts = {}) {
    const lang = LOCATIONS[opts.lang] ? opts.lang : "fa";
    const minutes = [3, 5, 8].includes(Number(opts.minutes)) ? Number(opts.minutes) : 5;
    const idx = Math.floor(Math.random() * LOCATIONS[lang].length);
    return {
      lang, minutes,
      players: ids,
      spy: ids[Math.floor(Math.random() * ids.length)],
      location: idx,
      first: ids[Math.floor(Math.random() * ids.length)],
      phase: "talk",
      endsAt: Date.now() + minutes * 60 * 1000,
      votes: {},
      accused: null,
      guess: null,
      result: null, // { winner: "spy"|"town", reason }
    };
  },

  turnOf: () => null,
  timer: (s) => (s.phase === "talk" ? s.endsAt : null),
  onTimer(s) { s.phase = "vote"; return s; },

  action(s, pid, d = {}) {
    if (!s.players.includes(pid)) throw new Error("notYourGame");
    if (s.result) throw new Error("gameOver");

    if (d.type === "startVote" && s.phase === "talk") { s.phase = "vote"; return s; }

    if (d.type === "vote" && s.phase === "vote") {
      if (!s.players.includes(d.target) || d.target === pid) throw new Error("invalid");
      s.votes[pid] = d.target;
      if (Object.keys(s.votes).length === s.players.length) {
        const count = {};
        Object.values(s.votes).forEach((v) => (count[v] = (count[v] || 0) + 1));
        const max = Math.max(...Object.values(count));
        const top = Object.keys(count).filter((k) => count[k] === max);
        s.accused = top.length === 1 ? top[0] : null;
        if (s.accused === s.spy) s.phase = "spyGuess"; // Spion erwischt → darf noch raten
        else s.result = { winner: "spy", reason: s.accused ? "wrongAccused" : "tie" };
      }
      return s;
    }

    // Spion kann jederzeit (auch beim Erwischtwerden) den Ort raten
    if (d.type === "guess" && pid === s.spy && (s.phase === "talk" || s.phase === "vote" || s.phase === "spyGuess")) {
      s.guess = Number(d.location);
      s.result = s.guess === s.location ? { winner: "spy", reason: "guessed" } : { winner: "town", reason: s.phase === "spyGuess" ? "caught" : "wrongGuess" };
      return s;
    }
    throw new Error("invalid");
  },

  view(s, pid) {
    const inGame = s.players.includes(pid);
    const done = !!s.result;
    return {
      game: "spy",
      phase: done ? "end" : s.phase,
      players: s.players,
      first: s.first,
      endsAt: s.endsAt,
      total: s.minutes * 60,
      isSpy: pid === s.spy,
      inGame,
      location: (inGame && pid !== s.spy) || done ? LOCATIONS[s.lang][s.location] : null,
      locations: LOCATIONS[s.lang],
      voted: Object.keys(s.votes),
      myVote: s.votes[pid] || null,
      accused: s.accused,
      spy: done ? s.spy : null,
      guess: done && s.guess != null ? LOCATIONS[s.lang][s.guess] : null,
      result: s.result,
    };
  },

  onLeave(s, pid) {
    if (pid === s.spy || s.players.length <= 3) return null;
    s.players = s.players.filter((p) => p !== pid);
    delete s.votes[pid];
    return s;
  },
};
