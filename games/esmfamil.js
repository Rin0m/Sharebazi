// ───── Stadt-Land-Fluss / اسم فامیل (übernommen aus esm-famil) ─────
// Ablauf: playing (Timer oder „Stopp!“) → collecting (kurz warten) → review (Gastgeber prüft) → nächste Runde

const POINTS_UNIQUE = 10;
const POINTS_SHARED = 5;
const GRACE_MS = 1200;

export const DEFAULTS = {
  fa: { categories: ["اسم", "فامیل", "شهر", "کشور", "غذا", "حیوان", "رنگ", "اشیا"], letters: "ا ب پ ت ج چ ح خ د ر ز س ش ص ع ف ق ک گ ل م ن و ه ی" },
  de: { categories: ["Name", "Stadt", "Land", "Fluss", "Tier", "Essen", "Beruf"], letters: "A B C D E F G H I K L M N O P R S T U V W Z" },
  en: { categories: ["Name", "City", "Country", "Animal", "Food", "Job", "Thing"], letters: "A B C D E F G H I J K L M N O P R S T U V W" },
};

function norm(s) {
  return String(s || "").trim().replace(/\s+/g, " ")
    .replace(/[ي]/g, "ی").replace(/[ك]/g, "ک").replace(/[آأإ]/g, "ا").replace(/[ؤ]/g, "و").replace(/[ة]/g, "ه")
    .replace(/[ً-ٰ‌]/g, "")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
const parseLetters = (str) => String(str || "").split(/[\s,،]+/).map((x) => x.trim()).filter(Boolean).slice(0, 60);
const parseCategories = (v) => (Array.isArray(v) ? v : String(v || "").split(/[\n,،]+/)).map((x) => String(x).trim().slice(0, 30)).filter(Boolean).slice(0, 15);

function pickLetter(s) {
  let pool = s.letters.filter((l) => !s.used.includes(l));
  if (!pool.length) { s.used = []; pool = s.letters; }
  const l = pool[Math.floor(Math.random() * pool.length)];
  s.used.push(l);
  return l;
}

function startRound(s) {
  s.round++;
  s.letter = pickLetter(s);
  s.answers = {};
  s.rejected = [];
  s.accepted = [];
  s.stoppedBy = null;
  s.phase = "playing";
  s.endsAt = Date.now() + s.time * 1000;
}

function buildReview(s) {
  const L = norm(s.letter);
  const cells = {};
  const roundPoints = {};
  s.players.forEach((pid) => { cells[pid] = []; roundPoints[pid] = 0; });
  s.categories.forEach((_, ci) => {
    const valid = {};
    s.players.forEach((pid) => {
      const word = String((s.answers[pid] || {})[ci] || "").trim();
      const n = norm(word);
      let status = "ok";
      if (!n) status = "empty";
      else if (!n.startsWith(L)) status = "wrongLetter";
      const key = pid + "|" + ci;
      if (s.rejected.includes(key) && status === "ok") status = "rejected";
      if (s.accepted.includes(key) && status === "wrongLetter") status = "ok";
      cells[pid][ci] = { word, status, points: 0, key: n };
      if (status === "ok") valid[n] = (valid[n] || 0) + 1;
    });
    s.players.forEach((pid) => {
      const c = cells[pid][ci];
      if (c.status === "ok") {
        c.points = valid[c.key] > 1 ? POINTS_SHARED : POINTS_UNIQUE;
        if (valid[c.key] > 1) c.status = "shared";
      }
      roundPoints[pid] += c.points;
      delete c.key;
    });
  });
  return { cells, roundPoints };
}

export const esmfamil = {
  min: 1,
  max: 50,

  create(ids, opts = {}) {
    const d = DEFAULTS[opts.lang] || DEFAULTS.fa;
    const cats = parseCategories(opts.categories);
    const letters = parseLetters(opts.letters);
    const s = {
      players: ids,
      host: ids[0],
      time: Math.min(600, Math.max(10, parseInt(opts.time, 10) || 60)),
      categories: cats.length ? cats : [...d.categories],
      letters: letters.length ? letters : parseLetters(d.letters),
      used: [],
      scores: Object.fromEntries(ids.map((id) => [id, 0])),
      round: 0,
    };
    startRound(s);
    return s;
  },

  turnOf: () => null,
  timer: (s) => (s.phase === "playing" || s.phase === "collecting" ? s.endsAt : null),
  onTimer(s) {
    if (s.phase === "playing") { s.phase = "collecting"; s.endsAt = Date.now() + GRACE_MS; }
    else if (s.phase === "collecting") s.phase = "review";
    return s;
  },

  action(s, pid, d = {}) {
    const isHost = pid === s.host;
    if (d.type === "answers") {
      if (!s.players.includes(pid) || !["playing", "collecting"].includes(s.phase)) return s;
      const clean = {};
      s.categories.forEach((_, i) => (clean[i] = String((d.answers || {})[i] || "").slice(0, 40)));
      s.answers[pid] = clean;
      return s;
    }
    if (d.type === "stop" && s.phase === "playing") {
      if (d.answers) this.action(s, pid, { type: "answers", answers: d.answers });
      const a = s.answers[pid] || {};
      if (!s.categories.every((_, i) => String(a[i] || "").trim())) throw new Error("ef_fillAll");
      s.stoppedBy = pid;
      s.phase = "collecting";
      s.endsAt = Date.now() + GRACE_MS;
      return s;
    }
    if (d.type === "toggle" && isHost && s.phase === "review") {
      const key = d.pid + "|" + d.ci;
      const cell = buildReview(s).cells[d.pid]?.[d.ci];
      if (!cell) throw new Error("invalid");
      if (s.rejected.includes(key)) s.rejected = s.rejected.filter((k) => k !== key);
      else if (s.accepted.includes(key)) s.accepted = s.accepted.filter((k) => k !== key);
      else if (cell.status === "wrongLetter") s.accepted.push(key);
      else if (cell.status === "ok" || cell.status === "shared") s.rejected.push(key);
      return s;
    }
    if (d.type === "confirm" && isHost && s.phase === "review") {
      const r = buildReview(s);
      s.players.forEach((p) => (s.scores[p] += r.roundPoints[p]));
      s.phase = "scores";
      return s;
    }
    if (d.type === "next" && isHost && s.phase === "scores") {
      startRound(s);
      return s;
    }
    throw new Error(isHost ? "invalid" : "onlyHost");
  },

  view(s, pid) {
    const filled = Object.fromEntries(s.players.map((p) => [p, Object.values(s.answers[p] || {}).filter((v) => String(v).trim()).length]));
    return {
      game: "esmfamil",
      phase: s.phase,
      round: s.round,
      letter: s.letter,
      endsAt: s.endsAt,
      total: s.time,
      categories: s.categories,
      players: s.players,
      host: s.host,
      inGame: s.players.includes(pid),
      filled,
      stoppedBy: s.stoppedBy,
      scores: s.scores,
      review: s.phase === "review" || s.phase === "scores" ? buildReview(s) : null,
    };
  },

  onLeave(s, pid) {
    s.players = s.players.filter((p) => p !== pid);
    if (!s.players.length) return null;
    if (s.host === pid) s.host = s.players[0];
    return s;
  },
};
