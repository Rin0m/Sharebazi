import express from "express";
import http from "http";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Server } from "socket.io";
import { Bot, InlineKeyboard, webhookCallback } from "grammy";
import { GAMES, BOT_ID } from "./games/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const STATS_FILE = path.join(DATA_DIR, "stats.json");

const {
  BOT_TOKEN,                 // Token von @BotFather
  PUBLIC_URL,                // z. B. https://shahrbazi.onrender.com (ohne / am Ende)
  BOT_USERNAME = "Opwl_bot",
  ALLOW_GUEST,               // "1" = Testen im normalen Browser ohne Telegram
  PORT = 3000,
} = process.env;

const MAX_ROOM_PLAYERS = 50; // praktisch unbegrenzt

// ───────────────────────── Statistik & Bestenliste ─────────────────────────
function loadStats() {
  try {
    if (fs.existsSync(STATS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATS_FILE, "utf8"));
      return {
        players: parsed.players || {},
        monthly: parsed.monthly || {},
      };
    }
  } catch (e) {
    console.error("Stats laden fehlgeschlagen:", e.message);
  }
  return { players: {}, monthly: {} };
}

let stats = loadStats();
let saveTimer = null;
function saveStats() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2));
    } catch (e) {
      console.error("Stats speichern fehlgeschlagen:", e.message);
    }
  }, 250);
}

const currentMonth = () => new Date().toISOString().slice(0, 7);

function ensurePlayerStat(user) {
  if (!user || isBot(user.id)) return null;
  const cur = stats.players[user.id] || {
    id: user.id,
    name: user.name,
    username: user.username || null,
    photo: user.photo || null,
    points: 0,
    wins: 0,
    played: 0,
    byGame: {},
  };
  cur.name = user.name || cur.name;
  if (user.username) cur.username = user.username;
  if (user.photo) cur.photo = user.photo;
  stats.players[user.id] = cur;
  return cur;
}

function getProfile(userId) {
  const p = stats.players[userId];
  return p
    ? { id: p.id, name: p.name, username: p.username, points: p.points, wins: p.wins, played: p.played, byGame: p.byGame }
    : { id: userId, name: "", username: null, points: 0, wins: 0, played: 0, byGame: {} };
}

function getLeaderboard(limit = 20) {
  return Object.values(stats.players)
    .filter((p) => p.played > 0 || p.points > 0)
    .sort((a, b) => b.points - a.points || b.wins - a.wins || a.played - b.played)
    .slice(0, limit)
    .map((p) => ({ id: p.id, name: p.name, username: p.username, points: p.points, wins: p.wins, played: p.played }));
}

function getMonthlyRanking(gameId, month = currentMonth(), limit = 20) {
  const bucket = stats.monthly?.[month]?.[gameId] || {};
  const entries = Object.values(bucket)
    .sort((a, b) => b.points - a.points || b.wins - a.wins || a.played - b.played)
    .slice(0, limit)
    .map((p) => ({ id: p.id, name: p.name, username: p.username, points: p.points, wins: p.wins, played: p.played }));
  return { month, game: gameId, entries };
}

function extractOutcome(gameId, state) {
  if (!state) return null;
  const deltas = {};
  const add = (pid, points, won) => {
    if (!pid || isBot(pid)) return;
    deltas[pid] = { points: (deltas[pid]?.points || 0) + points, won: (deltas[pid]?.won || 0) + (won ? 1 : 0) };
  };

  if (gameId === "chess" && state.result) {
    const players = [state.white, state.black];
    for (const p of players) {
      if (!state.result.winner) add(p, 1, false);
      else if (state.result.winner === p) add(p, 3, true);
      else add(p, 0, false);
    }
    return { key: "end", deltas };
  }
  if (gameId === "backgammon" && state.winner) {
    for (const p of [state.white, state.black]) add(p, state.winner === p ? 3 : 0, state.winner === p);
    return { key: "end", deltas };
  }
  if (gameId === "ludo" && state.winner != null) {
    const winId = state.seats[state.winner]?.id;
    for (const seat of state.seats) add(seat.id, seat.id === winId ? 3 : 0, seat.id === winId);
    return { key: "end", deltas };
  }
  if (gameId === "codenames" && state.result) {
    for (const tm of ["red", "blue"]) {
      const won = state.result.winner === tm;
      for (const p of state.teams[tm]) add(p, won ? 2 : 0, won);
    }
    return { key: "end", deltas };
  }
  if (gameId === "spy" && state.result) {
    for (const p of state.players) {
      const won = state.result.winner === "spy" ? p === state.spy : p !== state.spy;
      add(p, won ? (state.result.winner === "spy" ? 3 : 2) : 0, won);
    }
    return { key: "end", deltas };
  }
  if (gameId === "mafia" && state.result) {
    for (const p of state.players) {
      const isMafia = state.role[p] === "mafia";
      const won = state.result.winner === "mafia" ? isMafia : !isMafia;
      add(p, won ? 2 : 0, won);
    }
    return { key: "end", deltas };
  }
  if (gameId === "draw" && state.phase === "end") {
    const maxScore = Math.max(0, ...state.players.map((p) => state.scores[p] || 0));
    for (const p of state.players) {
      const sc = state.scores[p] || 0;
      const won = maxScore > 0 && sc === maxScore;
      add(p, won ? 3 : sc > 0 ? 1 : 0, won);
    }
    return { key: "end", deltas };
  }
  if (gameId === "esmfamil" && state.phase === "scores") {
    const pts = state.players.map((p) => state.scores[p] || 0);
    const maxScore = Math.max(0, ...pts);
    for (const p of state.players) {
      const sc = state.scores[p] || 0;
      const won = maxScore > 0 && sc === maxScore;
      add(p, won ? 2 : sc > 0 ? 1 : 0, won);
    }
    return { key: "round-" + state.round, deltas };
  }
  if (gameId === "cards" && state.inner?.result) {
    const r = state.inner.result;
    const pls = state.inner.players || [];
    if (r.team != null) {
      pls.forEach((p, idx) => {
        const won = idx % 2 === r.team;
        add(p, won ? 3 : 0, won);
      });
    } else if (r.seat != null) {
      pls.forEach((p, idx) => add(p, idx === r.seat ? 3 : 0, idx === r.seat));
    }
    return { key: "end", deltas };
  }
  if (gameId === "sudoku" && state.result) {
    const bonus = state.difficulty === "hard" ? 4 : state.difficulty === "easy" ? 2 : 3;
    for (const p of state.players) {
      const won = state.result.winner === p;
      add(p, won ? bonus : 0, won);
    }
    return { key: "end", deltas };
  }
  if (gameId === "codebreaker" && state.result) {
    for (const p of state.players) {
      const won = state.result.winner === p;
      add(p, won ? 3 : 0, won);
    }
    return { key: "end", deltas };
  }
  return null;
}

function maybeRecordOutcome(room) {
  if (!room || room.status !== "playing" || room.isDemo || !room.state) return null;
  const out = extractOutcome(room.game, room.state);
  if (!out) return null;
  if (room.scoredKey === out.key) return null;
  room.scoredKey = out.key;

  const month = currentMonth();
  stats.monthly[month] ||= {};
  stats.monthly[month][room.game] ||= {};
  room.scores ||= {};

  for (const [pid, d] of Object.entries(out.deltas)) {
    const rp = room.players.find((x) => x.id === pid);
    const p = ensurePlayerStat(rp || { id: pid });
    if (!p) continue;
    p.points += d.points;
    p.wins += d.won;
    p.played += 1;
    p.byGame[room.game] ||= { points: 0, wins: 0, played: 0 };
    p.byGame[room.game].points += d.points;
    p.byGame[room.game].wins += d.won;
    p.byGame[room.game].played += 1;

    const mp = (stats.monthly[month][room.game][pid] ||= {
      id: pid,
      name: p.name,
      username: p.username || null,
      points: 0,
      wins: 0,
      played: 0,
    });
    mp.name = p.name;
    if (p.username) mp.username = p.username;
    mp.points += d.points;
    mp.wins += d.won;
    mp.played += 1;

    const rs = (room.scores[pid] ||= { id: pid, name: p.name, username: p.username || null, points: 0, wins: 0, played: 0 });
    rs.name = p.name;
    if (p.username) rs.username = p.username;
    rs.points += d.points;
    rs.wins += d.won;
    rs.played += 1;
  }
  saveStats();
  return out.deltas;
}

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));
app.get("/health", (_req, res) => res.send("ok"));
app.get("/config", (_req, res) =>
  res.json({
    botUsername: BOT_USERNAME,
    month: currentMonth(),
    games: Object.fromEntries(
      Object.entries(GAMES).map(([id, g]) => [
        id,
        { min: g.min, minShown: g.minShown ?? g.min, max: g.max, bots: !!g.bots },
      ])
    ),
  })
);

// ───────────────────────── Telegram-Bot ─────────────────────────
const BOT_TEXT = {
  fa: {
    caption: "🎲 <b>شهربازی</b>\nشطرنج، تخته‌نرد، حکم، شلم، پاسور، مافیا، جاسوس، کدنیمز، نقاشی، منچ، سودوکو، رمزشکن و اسم فامیل – برای ۱ تا ۱۲ نفر.\nمیز را باز کن و دوستانت را دعوت کن؛ هرکس روی گوشی خودش بازی می‌کند.",
    play: "🎲 ورود به میز", practice: "🤖 تمرین با کامپیوتر", invite: "دعوت دوستان", rules: "📖 راهنمای بازی‌ها", other: "Deutsch", otherLang: "de",
    shareText: "بیا تو شهربازی با هم بازی کنیم! 🎲",
    rulesText: "📖 <b>راهنمای کوتاه</b>\n\n♞ <b>شطرنج</b> – ۲ نفر یا با کامپیوتر\n🎲 <b>تخته‌نرد</b> – ۲ نفر یا با کامپیوتر\n🎯 <b>منچ</b> – ۲ تا ۴ نفر، جای خالی = کامپیوتر\n🃏 <b>ورق</b> – حکم، شلم، پاسور، ماو ماو\n🌙 <b>مافیا</b> – شب‌ها مافیا می‌کشد، روزها رأی می‌دهید\n🕵️ <b>جاسوس</b> – همه مکان را می‌دانند جز جاسوس\n🔤 <b>کدنیمز</b> – راهنما یک کلمه و عدد می‌دهد\n🖌️ <b>نقاشی</b> – یکی می‌کشد، بقیه حدس می‌زنند\n📝 <b>اسم فامیل</b> – با یک حرف، همه دسته‌ها را پر کن\n🔢 <b>سودوکو</b> – جدول ۹×۹ را سریع‌تر حل کن\n🔐 <b>رمزشکن</b> – رمز مخفی را با کمترین تلاش بشکن\n\nمیز را باز کن، «دعوت دوستان» را بزن و بازی را انتخاب کن.",
    description: "شطرنج، تخته‌نرد، حکم، شلم، پاسور، مافیا، جاسوس، کدنیمز، نقاشی، منچ، سودوکو، رمزشکن و اسم فامیل.\n\nمیز را باز کن و دوستانت را دعوت کن. هرکس روی گوشی خودش بازی می‌کند.",
    about: "بازی‌های گروهی ایرانی و جهانی – با دوستان یا با کامپیوتر 🎲",
  },
  de: {
    caption: "🎲 <b>Party-Runde</b>\nSchach, Backgammon, Hokm, Schelem, Pasur, Mafia, Spion, Codenames, Montagsmaler, Mensch ärgere dich nicht, Sudoku, Codeknacker und Stadt-Land-Fluss.\nMach einen Tisch auf und lade deine Freunde ein. Alle spielen auf ihrem eigenen Handy.",
    play: "🎲 Zum Tisch", practice: "🤖 Üben mit Computer", invite: "Freunde einladen", rules: "📖 Spielregeln", other: "فارسی", otherLang: "fa",
    shareText: "Lass uns zusammen spielen! 🎲",
    rulesText: "📖 <b>Kurzanleitung</b>\n\n♞ <b>Schach</b> – zu zweit oder gegen Computer\n🎲 <b>Backgammon</b> – zu zweit oder gegen Computer\n🎯 <b>Mensch ärgere dich nicht</b> – 2–4, freie Plätze = Computer\n🃏 <b>Karten</b> – Hokm, Schelem, Pasur, Mau-Mau\n🌙 <b>Mafia</b> – nachts tötet die Mafia, tagsüber wird abgestimmt\n🕵️ <b>Spion</b> – alle kennen den Ort, nur der Spion nicht\n🔤 <b>Codenames</b> – ein Wort und eine Zahl als Hinweis\n🖌️ <b>Montagsmaler</b> – einer zeichnet, die anderen raten\n📝 <b>Stadt-Land-Fluss</b> – ein Buchstabe, alle Kategorien füllen\n🔢 <b>Sudoku</b> – 9×9-Rätsel lösen\n🔐 <b>Codeknacker</b> – geheimen Code erraten\n\nTisch öffnen, „Freunde einladen“ tippen, Spiel wählen.",
    description: "Schach, Backgammon, Hokm, Schelem, Pasur, Mafia, Spion, Codenames, Montagsmaler, Mensch ärgere dich nicht, Sudoku, Codeknacker und Stadt-Land-Fluss.\n\nMach einen Tisch auf und lade deine Freunde ein.",
    about: "Gruppenspiele mit Freunden oder gegen den Computer 🎲",
  },
};

if (BOT_TOKEN) {
  const bot = new Bot(BOT_TOKEN, process.env.TELEGRAM_API_ROOT ? { client: { apiRoot: process.env.TELEGRAM_API_ROOT } } : {});
  const appUrl = PUBLIC_URL || "https://example.com";

  const seen = new Set();
  bot.use((ctx, next) => {
    const id = ctx.update.update_id;
    if (seen.has(id)) return;
    seen.add(id);
    if (seen.size > 1000) seen.delete(seen.values().next().value);
    return next();
  });

  const keyboard = (l) => {
    const T = BOT_TEXT[l];
    const share = `https://t.me/share/url?url=${encodeURIComponent("https://t.me/" + BOT_USERNAME)}&text=${encodeURIComponent(T.shareText)}`;
    return new InlineKeyboard()
      .webApp(T.play, appUrl).row()
      .webApp(T.practice, appUrl + "/?practice=1").url(T.invite, share).row()
      .text(T.rules, "rules:" + l).text(T.other, "lang:" + T.otherLang);
  };
  const startLang = (ctx) => (ctx.from?.language_code?.startsWith("de") ? "de" : "fa");

  bot.command("start", (ctx) => {
    const l = startLang(ctx);
    const code = /^r_([A-Z0-9]{4,8})$/i.exec(ctx.match || "")?.[1]?.toUpperCase();
    if (code) {
      const text = l === "de" ? `🎲 Einladung in Raum <b>${code}</b>` : `🎲 دعوت به اتاق <b>${code}</b>`;
      return ctx.reply(text, {
        parse_mode: "HTML",
        reply_markup: new InlineKeyboard().webApp(l === "de" ? "▶️ Raum betreten" : "▶️ ورود به اتاق", `${appUrl}/?room=${code}`),
      });
    }
    return ctx.replyWithPhoto(appUrl + "/banner.jpg", { caption: BOT_TEXT[l].caption, parse_mode: "HTML", reply_markup: keyboard(l) })
      .catch(() => ctx.reply(BOT_TEXT[l].caption, { parse_mode: "HTML", reply_markup: keyboard(l) }));
  });
  bot.callbackQuery(/^lang:(fa|de)$/, async (ctx) => {
    const l = ctx.match[1];
    await ctx.answerCallbackQuery();
    await ctx.editMessageCaption({ caption: BOT_TEXT[l].caption, parse_mode: "HTML", reply_markup: keyboard(l) }).catch(() => {});
  });
  bot.callbackQuery(/^rules:(fa|de)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.reply(BOT_TEXT[ctx.match[1]].rulesText, { parse_mode: "HTML" });
  });
  bot.command("myid", (ctx) => ctx.reply(`ID: ${ctx.from.id}`));

  const setTexts = async () => {
    for (const [l, code] of [["fa", undefined], ["fa", "fa"], ["de", "de"]]) {
      await bot.api.setMyDescription(BOT_TEXT[l].description, code ? { language_code: code } : {});
      await bot.api.setMyShortDescription(BOT_TEXT[l].about, code ? { language_code: code } : {});
    }
    await bot.api.setMyCommands([{ command: "start", description: "🎲 شروع / Start" }]);
  };

  if (PUBLIC_URL) {
    const secretPath = "/tg/" + crypto.createHash("sha256").update(BOT_TOKEN).digest("hex").slice(0, 32);
    app.post(secretPath, express.json(), webhookCallback(bot, "express", { onTimeout: "return" }));
    bot.api
      .setWebhook(PUBLIC_URL + secretPath)
      .then(() => bot.api.setChatMenuButton({ menu_button: { type: "web_app", text: "بازی", web_app: { url: PUBLIC_URL } } }))
      .then(setTexts)
      .catch((e) => console.error("Bot-Einrichtung:", e.message));
  } else {
    bot.start();
    setTexts().catch(() => {});
  }
}

// ─────────────── Telegram-Login prüfen (initData) ───────────────
function verifyInitData(initData) {
  if (!BOT_TOKEN) return { reason: "noToken" };
  if (!initData) return { reason: "noInitData" };
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return { reason: "noHash" };
  params.delete("hash");

  const secret = crypto.createHmac("sha256", "WebAppData").update(BOT_TOKEN.trim()).digest();
  const sign = (entries) =>
    crypto
      .createHmac("sha256", secret)
      .update(
        entries
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
          .map(([k, v]) => `${k}=${v}`)
          .join("\n")
      )
      .digest("hex");

  const all = [...params.entries()];
  const ok = sign([...all]) === hash || sign(all.filter(([k]) => k !== "signature")) === hash;
  if (!ok) return { reason: "badHash" };
  if (Date.now() / 1000 - Number(params.get("auth_date")) > 24 * 3600) return { reason: "expired" };

  const u = JSON.parse(params.get("user") || "null");
  if (!u) return { reason: "noUser" };
  return {
    user: {
      id: String(u.id),
      name: [u.first_name, u.last_name].filter(Boolean).join(" ").slice(0, 32),
      username: u.username ? String(u.username).slice(0, 32) : null,
      photo: u.photo_url || null,
    },
  };
}

io.use((socket, next) => {
  const { initData, guestId, guestName } = socket.handshake.auth || {};
  const result = verifyInitData(initData);
  let user = result.user;
  if (!user) console.log("Login abgelehnt:", result.reason);
  if (!user && ALLOW_GUEST === "1") {
    const id = String(guestId || "").replace(/[^a-z0-9]/gi, "").slice(0, 24) || crypto.randomUUID().slice(0, 8);
    user = {
      id: "g_" + id,
      name: String(guestName || "Gast").slice(0, 24),
      username: null,
      photo: null,
    };
  }
  if (!user) return next(new Error("auth:" + result.reason));
  ensurePlayerStat(user);
  socket.data.user = user;
  next();
});

// ─────────────────────────── Räume ───────────────────────────
const rooms = new Map();
const userRoom = new Map();
const connections = new Map();

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => {
  let code;
  do code = Array.from(crypto.randomBytes(5), (b) => ALPHABET[b % ALPHABET.length]).join("");
  while (rooms.has(code));
  return code;
};

const publicRoom = (room) => ({
  code: room.code,
  hostId: room.hostId,
  game: room.game,
  status: room.status,
  isDemo: !!room.isDemo,
  players: room.players.map(({ id, name, username, photo, connected }) => ({
    id,
    name,
    username: username || null,
    photo,
    connected,
    points: stats.players[id]?.points || 0,
  })),
  scores: room.scores || {},
  prefs: room.prefs || {},
  settings: room.settings || {},
});

function emitStatsForUser(userId, gameId) {
  io.to("u:" + userId).emit("stats", {
    profile: getProfile(userId),
    leaderboard: getLeaderboard(),
    monthly: getMonthlyRanking(gameId || "codenames"),
  });
}

function broadcast(room) {
  const scored = maybeRecordOutcome(room);
  io.to(room.code).emit("room", publicRoom(room));
  if (room.status === "playing") {
    for (const p of room.players) {
      io.to("u:" + p.id).emit("game", { view: GAMES[room.game].view(room.state, p.id), now: Date.now() });
      if (scored?.[p.id]?.won > 0) {
        io.to("u:" + p.id).emit("win:celebrate", { game: room.game, points: scored[p.id].points || 0 });
      }
    }
  }
  if (scored) {
    for (const p of room.players) emitStatsForUser(p.id, room.game);
  }
  scheduleTimer(room);
}

function scheduleTimer(room) {
  const game = GAMES[room.game];
  clearTimeout(room.timer);
  if (room.status !== "playing" || !game?.timer) return;
  const at = game.timer(room.state);
  if (!at) return;
  const state = room.state;
  room.timer = setTimeout(() => {
    if (room.state !== state || room.status !== "playing") return;
    try {
      room.state = game.onTimer(state);
      broadcast(room);
      runBot(room);
    } catch (e) {
      console.error("Timer-Fehler:", e.message);
    }
  }, Math.max(0, at - Date.now()));
}

function joinRoom(socket, room) {
  const user = socket.data.user;
  let player = room.players.find((p) => p.id === user.id);
  if (!player) {
    player = { ...user, connected: true };
    room.players.push(player);
  }
  player.connected = true;
  player.name = user.name;
  player.username = user.username;
  userRoom.set(user.id, room.code);
  socket.join(room.code);
  broadcast(room);
  emitStatsForUser(user.id, room.game);
}

function leaveRoom(userId) {
  const code = userRoom.get(userId);
  const room = rooms.get(code);
  userRoom.delete(userId);
  if (!room) return;

  room.players = room.players.filter((p) => p.id !== userId);
  if (room.prefs) delete room.prefs[userId];
  io.in("u:" + userId).socketsLeave(code);

  if (room.players.length === 0) {
    clearTimeout(room.timer);
    rooms.delete(code);
    return;
  }
  if (room.hostId === userId) room.hostId = room.players[0].id;
  if (room.status === "playing" && !room.isDemo) {
    const game = GAMES[room.game];
    const next = game.onLeave ? game.onLeave(room.state, userId) : null;
    if (next) room.state = next;
    else {
      room.status = "lobby";
      room.state = null;
      room.scoredKey = null;
      clearTimeout(room.timer);
      io.to(code).emit("notice", "playerLeft");
    }
  }
  broadcast(room);
  runBot(room);
}

const isBot = (id) => String(id).startsWith(BOT_ID);
function nextBotStep(game, state) {
  if (game.botStep) return game.botStep(state);
  const who = game.turnOf?.(state);
  return who && isBot(who) ? { who } : null;
}
function runBot(room) {
  const game = GAMES[room.game];
  if (room.status !== "playing" || room.botBusy || (!game.botMove && !game.botStep)) return;
  if (!nextBotStep(game, room.state)) return;
  room.botBusy = true;
  const state = room.state;
  setTimeout(() => {
    room.botBusy = false;
    if (room.state !== state || room.status !== "playing") return;
    const step = nextBotStep(game, state);
    if (!step) return;
    try {
      const data = step.data ?? game.botMove(state, step.who);
      room.state = game.action(state, step.who, data);
      room.botErrors = 0;
      broadcast(room);
    } catch (e) {
      console.error("Bot-Fehler:", room.game, e.message);
      if (++room.botErrors > 3) return;
    }
    runBot(room);
  }, room.isDemo ? 900 : (game.botDelay ?? 600));
}

const getRoom = (socket) => rooms.get(userRoom.get(socket.data.user.id));
const isHost = (socket, room) => room && room.hostId === socket.data.user.id;

io.on("connection", (socket) => {
  const user = socket.data.user;
  socket.join("u:" + user.id);
  connections.set(user.id, (connections.get(user.id) || 0) + 1);
  socket.emit("me", { ...user, points: stats.players[user.id]?.points || 0 });
  emitStatsForUser(user.id, "codenames");

  const existing = getRoom(socket);
  if (existing) joinRoom(socket, existing);

  socket.on("stats:get", ({ game } = {}, cb = () => {}) => {
    const data = {
      profile: getProfile(user.id),
      leaderboard: getLeaderboard(),
      monthly: getMonthlyRanking(GAMES[game] ? game : "codenames"),
    };
    socket.emit("stats", data);
    cb({ ok: true, ...data });
  });

  socket.on("room:create", (_data, cb = () => {}) => {
    leaveRoom(user.id);
    const room = { code: newCode(), hostId: user.id, game: "codenames", status: "lobby", state: null, players: [], scores: {}, isDemo: false, scoredKey: null };
    rooms.set(room.code, room);
    joinRoom(socket, room);
    cb({ ok: true, code: room.code });
  });

  socket.on("room:join", ({ code } = {}, cb = () => {}) => {
    code = String(code || "").toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) return cb({ error: "roomNotFound" });
    const already = room.players.some((p) => p.id === user.id);
    if (!already) {
      if (room.players.length >= MAX_ROOM_PLAYERS) return cb({ error: "roomFull" });
      if (userRoom.get(user.id) !== code) leaveRoom(user.id);
    }
    joinRoom(socket, room);
    cb({ ok: true, code });
  });

  socket.on("room:leave", (_data, cb = () => {}) => {
    leaveRoom(user.id);
    cb({ ok: true });
  });

  socket.on("room:selectGame", ({ game } = {}, cb = () => {}) => {
    const room = getRoom(socket);
    if (!isHost(socket, room)) return cb({ error: "onlyHost" });
    if (room.status !== "lobby" || !GAMES[game]) return cb({ error: "invalid" });
    room.game = game;
    broadcast(room);
    emitStatsForUser(user.id, game);
    cb({ ok: true });
  });

  socket.on("room:start", (opts = {}, cb = () => {}) => {
    const room = getRoom(socket);
    if (!isHost(socket, room)) return cb({ error: "onlyHost" });
    const game = GAMES[room.game];
    if (game.checkOptions) {
      const err = game.checkOptions(opts);
      if (err) return cb({ error: err });
    }
    const limits = game.limits ? game.limits(opts) : { min: game.min, max: game.max };
    const humans = room.players.filter((p) => p.connected).map((p) => p.id);
    humans.sort((a, b) => (a === room.hostId ? -1 : b === room.hostId ? 1 : 0));
    const vsBot = !!opts.vsBot && !!game.bots;

    const minRequired = Math.max(room.game === "codenames" ? game.min : 0, limits.min);
    if (!vsBot && humans.length < minRequired) {
      return cb({ error: "playerCount" });
    }

    let ids = vsBot && limits.max === 2 ? [room.hostId] : humans.slice(0, limits.max);
    if (game.bots && (vsBot || game.fillSeats)) {
      const want = game.botFill ? ids.length + game.botFill(ids.length, opts) : Math.max(game.min, limits.min, Number(opts.seats) || 0);
      let n = 1;
      while (ids.length < Math.min(limits.max, want)) ids.push(BOT_ID + n++);
    }
    if (game.bots) {
      let n = 50;
      while (ids.length < limits.min) ids.push(BOT_ID + n++);
    }

    const prefs = Object.fromEntries(ids.map((id) => [id, room.prefs?.[id]?.[room.game] || {}]));
    room.options = { ...opts, vsBot, prefs };
    room.botErrors = 0;
    room.isDemo = false;
    room.scoredKey = null;
    room.state = game.create(ids, room.options);
    room.status = "playing";
    broadcast(room);
    runBot(room);
    cb({ ok: true });
  });

  // Live-Spiel zuschauen oder Bot-Demo starten
  socket.on("room:watch", (opts = {}, cb = () => {}) => {
    const room = getRoom(socket);
    if (!room) return cb({ error: "roomNotFound" });
    if (room.status === "playing") {
      socket.emit("game", { view: GAMES[room.game].view(room.state, user.id), now: Date.now() });
      return cb({ ok: true });
    }
    const game = GAMES[room.game];
    if (!game?.bots) return cb({ error: "noDemo" });
    const count = room.game === "codenames" || room.game === "cards" ? 4 : room.game === "mafia" ? 5 : room.game === "spy" ? 3 : 2;
    const botIds = Array.from({ length: count }, (_, i) => BOT_ID + (i + 1));
    room.options = { ...(room.settings?.[room.game] || {}), ...opts, vsBot: true, prefs: {} };
    room.botErrors = 0;
    room.isDemo = true;
    room.scoredKey = null;
    room.state = game.create(botIds, room.options);
    room.status = "playing";
    broadcast(room);
    runBot(room);
    cb({ ok: true });
  });

  socket.on("game:action", (data, cb = () => {}) => {
    const room = getRoom(socket);
    if (!room || room.status !== "playing") return cb({ error: "invalid" });
    try {
      room.state = GAMES[room.game].action(room.state, user.id, data);
      broadcast(room);
      runBot(room);
      cb({ ok: true });
    } catch (e) {
      cb({ error: e.message });
    }
  });

  socket.on("room:pref", ({ game, data } = {}, cb = () => {}) => {
    const room = getRoom(socket);
    if (!room || room.status !== "lobby" || !GAMES[game]) return cb({ error: "invalid" });
    const clean = {};
    for (const [k, v] of Object.entries(data || {})) if (/^[a-z]{1,12}$/i.test(k) && /^[a-z]{1,12}$/i.test(String(v))) clean[k] = String(v);
    room.prefs ||= {};
    room.prefs[user.id] = { ...(room.prefs[user.id] || {}), [game]: clean };
    broadcast(room);
    cb({ ok: true });
  });

  socket.on("room:settings", ({ game, data } = {}, cb = () => {}) => {
    const room = getRoom(socket);
    if (!isHost(socket, room) || room.status !== "lobby" || !GAMES[game]) return cb({ error: "invalid" });
    const clean = {};
    for (const [k, v] of Object.entries(data || {})) if (/^[a-z]{1,16}$/i.test(k) && ["string", "number", "boolean"].includes(typeof v)) clean[k] = typeof v === "string" ? v.slice(0, 40) : v;
    room.settings ||= {};
    room.settings[game] = clean;
    broadcast(room);
    cb({ ok: true });
  });

  socket.on("game:event", (data) => {
    const room = getRoom(socket);
    const game = room && GAMES[room.game];
    if (!room || room.status !== "playing" || !game.event) return;
    try {
      const out = game.event(room.state, user.id, data);
      if (out?.all) io.to(room.code).emit("game:event", out);
      else if (out) socket.to(room.code).emit("game:event", out);
    } catch {}
  });

  socket.on("room:toLobby", (_data, cb = () => {}) => {
    const room = getRoom(socket);
    if (!room) return cb({ error: "roomNotFound" });
    if (!isHost(socket, room) && !room.isDemo) return cb({ error: "onlyHost" });
    room.status = "lobby";
    room.state = null;
    room.isDemo = false;
    room.scoredKey = null;
    clearTimeout(room.timer);
    broadcast(room);
    cb({ ok: true });
  });

  socket.on("disconnect", () => {
    const left = (connections.get(user.id) || 1) - 1;
    if (left > 0) return connections.set(user.id, left);
    connections.delete(user.id);

    const room = getRoom(socket);
    if (!room) return;
    const player = room.players.find((p) => p.id === user.id);
    if (player) player.connected = false;
    broadcast(room);

    setTimeout(() => {
      const r = rooms.get(room.code);
      const p = r?.players.find((x) => x.id === user.id);
      if (r && p && !p.connected && r.status === "lobby") leaveRoom(user.id);
    }, 2 * 60 * 1000);
  });
});

setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    if (room.players.some((p) => p.connected)) { room.emptySince = null; continue; }
    room.emptySince ??= now;
    if (now - room.emptySince > 30 * 60 * 1000) {
      clearTimeout(room.timer);
      room.players.forEach((p) => userRoom.delete(p.id));
      rooms.delete(room.code);
    }
  }
}, 60 * 1000);

server.listen(PORT, () => console.log(`شهربازی läuft auf Port ${PORT}`));
