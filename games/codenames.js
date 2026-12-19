// ───── Codenames ─────
// Zwei Teams (rot/blau). Je ein Hinweisgeber sieht die Farben der 25 Wörter
// und gibt einen Hinweis (Wort + Zahl). Das Team tippt Wörter an.
// Schwarzes Wort (Attentäter) = sofort verloren.

const WORDS = {
  fa: "سیب کتاب ماه خورشید دریا کوه درخت گل ماشین هواپیما قطار کشتی خانه مدرسه بیمارستان بازار پل برج قلعه دیوار در پنجره کلید قفل ساعت آینه چراغ شمع آتش آب یخ برف باران ابر باد رعد ستاره سیاره موشک ربات کامپیوتر تلفن دوربین فیلم موسیقی گیتار پیانو طبل رقص توپ فوتبال شطرنج کارت تاس شیر ببر فیل اسب گربه سگ ماهی پرنده عقاب مار زنبور مورچه عنکبوت اژدها پری غول جادوگر شاه ملکه سرباز دزد پلیس دکتر آشپز معلم دانشمند نان پنیر چای قهوه شکلات نمک فلفل عسل انار هندوانه پرتقال لیمو زیتون فرش لباس کفش کلاه عینک انگشتر طلا نقره الماس پول بانک نقشه قطب‌نما جنگل بیابان جزیره رودخانه دریاچه آتشفشان غار تونل خیابان پارک باغ".split(" "),
  de: "Apfel Buch Mond Sonne Meer Berg Baum Blume Auto Flugzeug Zug Schiff Haus Schule Krankenhaus Markt Brücke Turm Burg Mauer Tür Fenster Schlüssel Schloss Uhr Spiegel Lampe Kerze Feuer Wasser Eis Schnee Regen Wolke Wind Donner Stern Planet Rakete Roboter Computer Telefon Kamera Film Musik Gitarre Klavier Trommel Tanz Ball Fußball Schach Karte Würfel Löwe Tiger Elefant Pferd Katze Hund Fisch Vogel Adler Schlange Biene Ameise Spinne Drache Fee Riese Zauberer König Königin Soldat Dieb Polizei Arzt Koch Lehrer Forscher Brot Käse Tee Kaffee Schokolade Salz Pfeffer Honig Granatapfel Melone Orange Zitrone Olive Teppich Kleid Schuh Hut Brille Ring Gold Silber Diamant Geld Bank Landkarte Kompass Wald Wüste Insel Fluss See Vulkan Höhle Tunnel Straße Park Garten".split(" "),
  en: "Apple Book Moon Sun Sea Mountain Tree Flower Car Plane Train Ship House School Hospital Market Bridge Tower Castle Wall Door Window Key Lock Clock Mirror Lamp Candle Fire Water Ice Snow Rain Cloud Wind Thunder Star Planet Rocket Robot Computer Phone Camera Film Music Guitar Piano Drum Dance Ball Football Chess Card Dice Lion Tiger Elephant Horse Cat Dog Fish Bird Eagle Snake Bee Ant Spider Dragon Fairy Giant Wizard King Queen Soldier Thief Police Doctor Cook Teacher Scientist Bread Cheese Tea Coffee Chocolate Salt Pepper Honey Pomegranate Melon Orange Lemon Olive Carpet Dress Shoe Hat Glasses Ring Gold Silver Diamond Money Bank Map Compass Forest Desert Island River Lake Volcano Cave Tunnel Street Park Garden".split(" "),
};

const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const other = (team) => (team === "red" ? "blue" : "red");

const isBot = (id) => String(id).startsWith("bot");

export const codenames = {
  min: 4,
  max: 50,
  minShown: 2,
  bots: true,
  limits: () => ({ min: 2, max: 50 }),
  fillSeats: true,
  botFill: (h, o) => (h < 4 || o.vsBot ? 1 : 0), // unter 4 Spielern: Computer-Team als Gegner

  // Computer-Team: gibt sich selbst einen Hinweis und deckt meist ein eigenes Wort auf
  botStep(s) {
    if (s.result) return null;
    const team = s.turn;
    const m = s.spymaster[team];
    if (!isBot(m)) return null;
    if (s.phase === "clue") return { who: m, data: { type: "clue", word: "🤖", count: 1 } };
    if (s.clue && s.clue.left < 2) return { who: m, data: { type: "pass" } };
    const free = (k) => s.key.map((x, i) => (x === k && !s.revealed[i] ? i : -1)).filter((i) => i >= 0);
    const r = Math.random();
    let pool = free(team);
    if (r > 0.8 && free("neutral").length) pool = free("neutral");
    const idx = pool[Math.floor(Math.random() * pool.length)];
    return { who: m, data: { type: "guess", index: idx } };
  },

  create(ids, opts = {}) {
    const lang = WORDS[opts.lang] ? opts.lang : "fa";
    const words = shuffle(WORDS[lang]).slice(0, 25);
    const first = Math.random() < 0.5 ? "red" : "blue";
    const key = shuffle([...Array(first === "red" ? 9 : 8).fill("red"), ...Array(first === "blue" ? 9 : 8).fill("blue"), ...Array(7).fill("neutral"), "assassin"]);
    const teams = { red: [], blue: [] };
    const pref = (id) => opts.prefs?.[id] || {};
    let spymaster;
    if (ids.some(isBot)) {
      // Menschen spielen zusammen gegen das Computer-Team
      teams.red = ids.filter((id) => !isBot(id));
      teams.blue = ids.filter(isBot).slice(0, 1);
    } else {
      // Wunsch-Team respektieren, „automatisch“ auf das kleinere Team verteilen
      for (const id of ids) if (pref(id).team === "red" || pref(id).team === "blue") teams[pref(id).team].push(id);
      for (const id of shuffle(ids.filter((id) => !teams.red.includes(id) && !teams.blue.includes(id)))) {
        teams[teams.red.length <= teams.blue.length ? "red" : "blue"].push(id);
      }
      // Kein Team darf leer sein
      if (!teams.red.length) teams.red.push(teams.blue.pop());
      if (!teams.blue.length) teams.blue.push(teams.red.pop());
    }
    // Hinweisgeber: wer es sich wünscht, sonst „automatisch“, möglichst nicht wer Agent sein will
    const pickMaster = (list) =>
      list.find((id) => pref(id).role === "master") || list.find((id) => pref(id).role !== "agent") || list[0];
    spymaster = { red: pickMaster(teams.red), blue: pickMaster(teams.blue) };
    return {
      lang, words, key,
      revealed: Array(25).fill(false),
      teams,
      spymaster,
      turn: first,
      phase: "clue", // clue → guess
      clue: null, // { word, count, left }
      log: [],
      result: null, // { winner, reason }
      total: { red: first === "red" ? 9 : 8, blue: first === "blue" ? 9 : 8 },
      turnSeconds: [0, 120, 180, 300].includes(Number(opts.turnSeconds)) ? Number(opts.turnSeconds) : 180,
      endsAt: null,
      marks: {}, // Vorschläge: Kartenindex → [Spieler]
      markOrder: {}, // Auswahlreihenfolge pro Spieler (für FIFO bei Limit)
    };
  },

  turnOf: () => null,

  // Rundenzeit: läuft ab, wenn das Team dran ist (0 = ohne Zeit)
  timer: (s) => (s.result || !s.turnSeconds ? null : (s.endsAt ??= Date.now() + s.turnSeconds * 1000)),
  onTimer(s) {
    if (s.result) return s;
    s.log.push({ kind: "timeout", team: s.turn });
    this.endTurn(s);
    return s;
  },

  action(s, pid, d = {}) {
    if (s.result) throw new Error("gameOver");
    const team = s.teams.red.includes(pid) ? "red" : s.teams.blue.includes(pid) ? "blue" : null;
    if (!team) throw new Error("notYourGame");
    const isMaster = s.spymaster[team] === pid;

    if (d.type === "clue") {
      if (team !== s.turn || !isMaster || s.phase !== "clue") throw new Error("notYourTurn");
      const word = String(d.word || "").trim().slice(0, 30);
      const count = Math.max(0, Math.min(9, Number(d.count) || 0));
      if (!word) throw new Error("invalid");
      s.clue = { word, count, left: count === 0 ? 99 : count + 1 };
      s.phase = "guess";
      s.log.push({ kind: "clue", team, by: pid, word, count });
      return s;
    }
    if (d.type === "mark") {
      if (team !== s.turn || (isMaster && s.teams[team].length > 1) || s.phase !== "guess") throw new Error("notYourTurn");
      const i = Number(d.index);
      if (!(i >= 0 && i < 25) || s.revealed[i]) throw new Error("invalid");
      s.markOrder ||= {};
      const ord = (s.markOrder[pid] ||= []).filter((k) => !s.revealed[k] && (s.marks[k] || []).includes(pid));
      if (!ord.includes(i)) {
        // Bis zu clue.count Wörter gleichzeitig markierbar (bei 0/unbegrenzt bzw. Bonuswurf entsprechend clue.left)
        const maxMarks = Math.max(1, s.clue?.count > 0 ? Math.min(s.clue.count, s.clue.left) : (s.clue?.left || 1));
        while (ord.length >= maxMarks) {
          const drop = ord.shift();
          if (s.marks[drop]) {
            s.marks[drop] = s.marks[drop].filter((p) => p !== pid);
            if (!s.marks[drop].length) delete s.marks[drop];
          }
        }
        ord.push(i);
        (s.marks[i] ||= []).push(pid);
      }
      s.markOrder[pid] = ord;
      return s;
    }
    if (d.type === "guess") {
      if (team !== s.turn || (isMaster && s.teams[team].length > 1) || s.phase !== "guess") throw new Error("notYourTurn");
      const i = Number(d.index);
      if (!(i >= 0 && i < 25) || s.revealed[i]) throw new Error("invalid");
      s.revealed[i] = true;
      delete s.marks[i];
      if (s.markOrder) {
        for (const p of Object.keys(s.markOrder)) s.markOrder[p] = s.markOrder[p].filter((k) => k !== i);
      }
      const color = s.key[i];
      s.log.push({ kind: "guess", team, by: pid, word: s.words[i], color });
      const leftOf = (tm) => s.key.filter((k, j) => k === tm && !s.revealed[j]).length;
      if (color === "assassin") s.result = { winner: other(team), reason: "assassin" };
      else if (leftOf("red") === 0) s.result = { winner: "red", reason: "allFound" };
      else if (leftOf("blue") === 0) s.result = { winner: "blue", reason: "allFound" };
      else if (color !== team) this.endTurn(s);
      else if (--s.clue.left <= 0) this.endTurn(s);
      return s;
    }
    if (d.type === "pass") {
      if (team !== s.turn || s.phase !== "guess") throw new Error("notYourTurn");
      s.log.push({ kind: "pass", team, by: pid });
      this.endTurn(s);
      return s;
    }
    throw new Error("invalid");
  },

  endTurn(s) {
    s.turnNo = (s.turnNo || 0) + 1;
    s.turn = other(s.turn);
    s.phase = "clue";
    s.clue = null;
    s.marks = {};
    s.markOrder = {};
    s.endsAt = s.turnSeconds ? Date.now() + s.turnSeconds * 1000 : null;
  },

  view(s, pid) {
    const team = s.teams.red.includes(pid) ? "red" : s.teams.blue.includes(pid) ? "blue" : null;
    const master = team && s.spymaster[team] === pid;
    const seeAll = master || !!s.result;
    return {
      game: "codenames",
      words: s.words,
      cards: s.words.map((_, i) => (s.revealed[i] || seeAll ? s.key[i] : null)),
      revealed: s.revealed,
      teams: s.teams,
      spymaster: s.spymaster,
      myTeam: team,
      inGame: !!team,
      amMaster: !!master,
      turn: s.turn,
      phase: s.phase,
      clue: s.clue,
      left: { red: s.key.filter((k, j) => k === "red" && !s.revealed[j]).length, blue: s.key.filter((k, j) => k === "blue" && !s.revealed[j]).length },
      log: s.log.slice(-80),
      turnNo: s.turnNo || 0,
      total: s.total,
      marks: s.marks,
      endsAt: s.turnSeconds && !s.result ? (s.endsAt ??= Date.now() + s.turnSeconds * 1000) : null,
      turnSeconds: s.turnSeconds,
      result: s.result,
    };
  },

  onLeave(s, pid) {
    for (const tm of ["red", "blue"]) {
      if (!s.teams[tm].includes(pid)) continue;
      s.teams[tm] = s.teams[tm].filter((p) => p !== pid);
      if (s.teams[tm].length < 2 && !s.teams[tm].some(isBot)) return null; // Team zu klein
      if (s.spymaster[tm] === pid) s.spymaster[tm] = s.teams[tm][0];
    }
    return s;
  },
};
