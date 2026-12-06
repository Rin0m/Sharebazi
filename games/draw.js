// ───── Montagsmaler / نقاشی ─────
// Reihum zeichnet einer, die anderen raten. Wer früher rät, bekommt mehr Punkte.
// Ablauf: choose (Zeichner wählt 1 von 3 Wörtern) → draw (Timer) → reveal → nächster Zeichner … → end

const WORDS = {
  fa: "خانه درخت ماشین گربه سگ ماهی خورشید ماه ستاره گل سیب موز هندوانه کیک بستنی پیتزا ساعت عینک کلاه کفش چتر توپ دوچرخه هواپیما قطار کشتی موشک ربات گیتار پیانو کتاب مداد قیچی چاقو قاشق فنجان تلفن تلویزیون کامپیوتر لامپ کلید در پنجره پل کوه آتشفشان ابر باران برف رنگین‌کمان دریا جزیره فیل زرافه شیر مار پروانه زنبور عنکبوت لاک‌پشت اسب مرغ اردک پنگوئن جغد دایناسور اژدها روح آدم‌برفی تاج شمشیر قلعه چادر کمپ ماهیگیری فوتبال شنا اسکی دندان چشم دست قلب مغز اسکلت".split(" "),
  de: "Haus Baum Auto Katze Hund Fisch Sonne Mond Stern Blume Apfel Banane Melone Kuchen Eis Pizza Uhr Brille Hut Schuh Regenschirm Ball Fahrrad Flugzeug Zug Schiff Rakete Roboter Gitarre Klavier Buch Bleistift Schere Messer Löffel Tasse Telefon Fernseher Computer Lampe Schlüssel Tür Fenster Brücke Berg Vulkan Wolke Regen Schnee Regenbogen Meer Insel Elefant Giraffe Löwe Schlange Schmetterling Biene Spinne Schildkröte Pferd Huhn Ente Pinguin Eule Dinosaurier Drache Geist Schneemann Krone Schwert Burg Zelt Lagerfeuer Angeln Fußball Schwimmen Ski Zahn Auge Hand Herz Gehirn Skelett".split(" "),
  en: "House Tree Car Cat Dog Fish Sun Moon Star Flower Apple Banana Melon Cake Ice-cream Pizza Clock Glasses Hat Shoe Umbrella Ball Bicycle Plane Train Ship Rocket Robot Guitar Piano Book Pencil Scissors Knife Spoon Cup Phone TV Computer Lamp Key Door Window Bridge Mountain Volcano Cloud Rain Snow Rainbow Sea Island Elephant Giraffe Lion Snake Butterfly Bee Spider Turtle Horse Chicken Duck Penguin Owl Dinosaur Dragon Ghost Snowman Crown Sword Castle Tent Campfire Fishing Football Swimming Ski Tooth Eye Hand Heart Brain Skeleton".split(" "),
};

const CHOOSE_MS = 15000;
const REVEAL_MS = 5000;
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = (s) => String(s || "").trim().toLowerCase().replace(/[ي]/g, "ی").replace(/[ك]/g, "ک").replace(/[‌\s-]+/g, "");

function nextTurn(s) {
  s.turnIndex++;
  if (s.turnIndex >= s.order.length) { s.phase = "end"; s.endsAt = null; return; }
  s.drawer = s.order[s.turnIndex];
  s.options = shuffle(WORDS[s.lang].filter((w) => !s.usedWords.includes(w))).slice(0, 3);
  s.word = null;
  s.guessed = [];
  s.strokes = [];
  s.phase = "choose";
  s.endsAt = Date.now() + CHOOSE_MS;
}

function chooseWord(s, i) {
  s.word = s.options[i] ?? s.options[0];
  s.usedWords.push(s.word);
  s.phase = "draw";
  s.startedAt = Date.now();
  s.endsAt = Date.now() + s.seconds * 1000;
}

function endDraw(s) {
  s.phase = "reveal";
  s.endsAt = Date.now() + REVEAL_MS;
  s.chat.push({ sys: "word", word: s.word });
}

export const draw = {
  min: 1,
  max: 50,

  create(ids, opts = {}) {
    const rounds = [1, 2, 3].includes(Number(opts.rounds)) ? Number(opts.rounds) : 1;
    const players = shuffle(ids);
    const s = {
      lang: WORDS[opts.lang] ? opts.lang : "fa",
      seconds: [60, 80, 100].includes(Number(opts.seconds)) ? Number(opts.seconds) : 80,
      players,
      order: Array.from({ length: rounds }, () => players).flat(),
      turnIndex: -1,
      scores: Object.fromEntries(ids.map((id) => [id, 0])),
      usedWords: [],
      chat: [],
    };
    nextTurn(s);
    return s;
  },

  turnOf: () => null,
  timer: (s) => (s.phase === "end" ? null : s.endsAt),
  onTimer(s) {
    if (s.phase === "choose") chooseWord(s, Math.floor(Math.random() * 3));
    else if (s.phase === "draw") endDraw(s);
    else if (s.phase === "reveal") nextTurn(s);
    return s;
  },

  // Striche gehen direkt an alle anderen (ohne kompletten Zustand)
  event(s, pid, d) {
    if (s.phase !== "draw" || pid !== s.drawer) return null;
    if (d?.type === "stroke" && Array.isArray(d.pts) && d.pts.length <= 400) {
      const stroke = { c: String(d.c).slice(0, 9), w: Math.min(30, Math.max(1, +d.w || 4)), pts: d.pts.map(Number).slice(0, 400) };
      if (s.strokes.length < 3000) s.strokes.push(stroke);
      return { type: "stroke", ...stroke };
    }
    if (d?.type === "clear") { s.strokes = []; return { type: "clear" }; }
    if (d?.type === "undo") { s.strokes.pop(); return { type: "redraw", strokes: s.strokes, all: true }; }
    return null;
  },

  action(s, pid, d = {}) {
    if (d.type === "choose" && s.phase === "choose" && pid === s.drawer) { chooseWord(s, Number(d.index)); return s; }
    if (d.type === "guess" && s.phase === "draw" && pid !== s.drawer && s.players.includes(pid) && !s.guessed.includes(pid)) {
      const text = String(d.text || "").trim().slice(0, 40);
      if (!text) return s;
      if (norm(text) === norm(s.word)) {
        const elapsed = (Date.now() - s.startedAt) / 1000;
        s.scores[pid] += Math.max(10, Math.round(100 - (elapsed / s.seconds) * 80) - s.guessed.length * 5);
        s.scores[s.drawer] += 25;
        s.guessed.push(pid);
        s.chat.push({ sys: "correct", pid });
        if (s.guessed.length >= s.players.length - 1) endDraw(s);
      } else {
        s.chat.push({ pid, text });
      }
      s.chat = s.chat.slice(-30);
      return s;
    }
    if (d.type === "skip" && s.phase === "draw" && pid === s.drawer) { endDraw(s); return s; }
    throw new Error("invalid");
  },

  view(s, pid) {
    const isDrawer = pid === s.drawer;
    const show = isDrawer || s.phase === "reveal" || s.phase === "end" || s.guessed?.includes(pid);
    return {
      game: "draw",
      phase: s.phase,
      turn: s.turnIndex + 1,
      turns: s.order.length,
      drawer: s.drawer,
      isDrawer,
      options: isDrawer && s.phase === "choose" ? s.options : null,
      word: show ? s.word : null,
      hint: s.word && !show ? s.word.replace(/[^\s‌-]/g, "_") : null,
      endsAt: s.endsAt,
      total: s.phase === "draw" ? s.seconds : s.phase === "choose" ? CHOOSE_MS / 1000 : REVEAL_MS / 1000,
      players: s.players,
      guessed: s.guessed || [],
      scores: s.scores,
      chat: s.chat.slice(-12),
      strokes: s.strokes || [],
      inGame: s.players.includes(pid),
    };
  },

  onLeave(s, pid) {
    s.players = s.players.filter((p) => p !== pid);
    if (s.players.length < 2) return null;
    s.order = s.order.map((p, i) => (i > s.turnIndex && p === pid ? null : p)).filter((p, i) => p !== null || i <= s.turnIndex);
    if (s.drawer === pid && s.phase !== "end") nextTurn(s);
    return s;
  },
};
