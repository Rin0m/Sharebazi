// ───────────────────────── Grundgerüst der Mini App ─────────────────────────
const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();

const $ = (sel) => document.querySelector(sel);
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
window.GAME_UI = {}; // Spiele tragen sich hier ein (public/games/*.js)

// ── Sprache ──
const tgLang = tg?.initDataUnsafe?.user?.language_code || navigator.language || "fa";
let lang = store.get("lang") || (tgLang.startsWith("de") ? "de" : tgLang.startsWith("en") ? "en" : "fa");
const t = (key, vars = {}) => String(I18N[lang][key] ?? I18N.en[key] ?? key).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? "");
const gameName = (id) => GAME_LIST.find((g) => g.id === id)?.name[lang] || id;

function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  document.querySelectorAll(".langs button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
  renderThemeMenu();
  if (room) renderRoom();
  if (gameState && room?.status === "playing") renderGame();
}
document.querySelectorAll(".langs button").forEach((b) =>
  b.addEventListener("click", () => { lang = b.dataset.lang; store.set("lang", lang); applyLang(); })
);

// ── Teppich-Designs (wie esm-famil) ──
const THEMES = [
  { id:"tabriz",  name:{fa:"تبریز", de:"Täbris", en:"Tabriz"},    field:"#9a1b1f", dark:"#1f2a4d", cream:"#efe2c6", gold:"#d1b47c", accent:"#9a1b1f", accent2:"#6f9c86", paper:"#fbf4e6", sq:"#6f9c86" },
  { id:"mashhad", name:{fa:"مشهد", de:"Maschhad", en:"Mashhad"},  field:"#a01d20", dark:"#2c2f4a", cream:"#ecdcb8", gold:"#b9a06a", accent:"#a01d20", accent2:"#5f6e45", paper:"#fbf5e7", sq:"#8b9a6a" },
  { id:"shiraz",  name:{fa:"شیراز", de:"Schiras", en:"Shiraz"},   field:"#c22a1c", dark:"#1a1414", cream:"#efe6cf", gold:"#a8a76a", accent:"#c22a1c", accent2:"#5e6b3a", paper:"#fbf5e8", sq:"#949c63" },
  // Klassisch = erstes Design (Teppichfeld mit Rauten, Bordüre nur oben und unten)
  { id:"classic", classic:true, name:{fa:"کلاسیک قرمز", de:"Klassisch Rot", en:"Classic red"},
    field:"#8e1b22", fieldLight:"#a5262f", fieldDeep:"#5c0e15", dark:"#1c2645", cream:"#f1e4c6", gold:"#c9a24e", accent:"#1c2645", accent2:"#2f6b5f", paper:"#f6ecd4", sq:"#9b4a3c",
    stripeA:"#1c2645", stripeB:"#c9a24e", stripeC:"#f1e4c6" },
  { id:"classicPurple", classic:true, name:{fa:"کلاسیک بنفش", de:"Klassisch Lila", en:"Classic purple"},
    field:"#2a1c47", fieldLight:"#3b2a5e", fieldDeep:"#140c26", dark:"#1c2645", cream:"#fbe9c8", gold:"#f2c14e", accent:"#1c2645", accent2:"#b4532a", paper:"#f6ecd4", sq:"#b4532a",
    stripeA:"#c2410c", stripeB:"#f2c14e", stripeC:"#fbe9c8" },
];
const svgUrl = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
function rosette(cx, cy, r, n, fill, inner) {
  let p = "";
  for (let i = 0; i < n; i++) {
    const a = (360 / n) * i;
    p += `<ellipse cx="${cx}" cy="${cy - r * 0.55}" rx="${r * 0.22}" ry="${r * 0.5}" fill="${fill}" transform="rotate(${a} ${cx} ${cy})"/>`;
  }
  return p + `<circle cx="${cx}" cy="${cy}" r="${r * 0.22}" fill="${inner}"/>`;
}
function starPath(cx, cy, ro, ri, n) {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro, a = (Math.PI / n) * i - Math.PI / 2;
    d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(1) + " " + (cy + r * Math.sin(a)).toFixed(1);
  }
  return d + "Z";
}
function buildOrnaments(th) {
  const pattern = svg(90, 90,
    `<g opacity=".22">${rosette(45, 45, 13, 8, th.gold, th.cream)}</g>` +
    `<g opacity=".16"><path d="M0 -7 L7 0 L0 7 L-7 0Z" fill="${th.cream}"/><path d="M0 -7 L7 0 L0 7 L-7 0Z" fill="${th.cream}" transform="translate(90 0)"/>` +
    `<path d="M0 -7 L7 0 L0 7 L-7 0Z" fill="${th.cream}" transform="translate(0 90)"/><path d="M0 -7 L7 0 L0 7 L-7 0Z" fill="${th.cream}" transform="translate(90 90)"/></g>` +
    `<g opacity=".12" stroke="${th.gold}" stroke-width="1.5" fill="none"><path d="M45 18 C 30 10, 20 25, 8 18"/><path d="M45 72 C 60 80, 70 65, 82 72"/></g>`);
  const strip = svg(40, 16,
    `<rect width="40" height="16" fill="${th.dark}"/><rect y="0" width="40" height="2" fill="${th.gold}"/><rect y="14" width="40" height="2" fill="${th.gold}"/>` +
    `<path d="M20 3 L27 8 L20 13 L13 8Z" fill="${th.cream}"/><circle cx="20" cy="8" r="2" fill="${th.accent}"/>` +
    `<circle cx="3" cy="8" r="2" fill="${th.gold}"/><circle cx="37" cy="8" r="2" fill="${th.gold}"/>`);
  const corner = (rot) => svgUrl(svg(56, 56,
    `<g transform="rotate(${rot} 28 28)"><path d="M0 0 H50 Q30 8 22 22 Q8 30 0 50Z" fill="${th.dark}" opacity=".9"/>` +
    `<path d="M0 0 H38 Q24 6 18 18 Q6 24 0 38Z" fill="${th.cream}"/>` + rosette(11, 11, 12, 6, th.accent, th.gold) + `</g>`));
  const medal = (bg) => svg(200, 200,
    `<path d="${starPath(100, 100, 98, 84, 16)}" fill="${th.dark}"/>` +
    `<circle cx="100" cy="100" r="80" fill="${th.gold}"/><circle cx="100" cy="100" r="76" fill="${th.cream}"/>` +
    `<g opacity=".35">${rosette(100, 100, 72, 12, th.gold, th.cream)}</g>` +
    `<circle cx="100" cy="100" r="54" fill="${bg}" stroke="${th.gold}" stroke-width="3"/>`);
  return {
    "--pattern": svgUrl(pattern),
    "--strip": svgUrl(strip),
    "--corners": [corner(0), corner(90), corner(-90), corner(180)].join(","),
    "--medal": svgUrl(medal(th.accent)),
    "--medal-big": svgUrl(medal(th.paper)),
  };
}
let themeId = store.get("theme");
if (!THEMES.some((x) => x.id === themeId)) themeId = "tabriz";
function applyTheme(id) {
  const th = THEMES.find((x) => x.id === id) || THEMES[1];
  themeId = th.id; store.set("theme", th.id);
  const r = document.documentElement.style;
  ["field", "dark", "cream", "gold", "accent", "accent2", "paper", "sq"].forEach((k) => r.setProperty("--" + k, th[k]));
  document.documentElement.classList.toggle("classic", !!th.classic);
  if (th.classic) {
    r.setProperty("--field-light", th.fieldLight); r.setProperty("--field-deep", th.fieldDeep);
    r.setProperty("--stripe-a", th.stripeA); r.setProperty("--stripe-b", th.stripeB); r.setProperty("--stripe-c", th.stripeC);
  }
  r.setProperty("--line", th.gold + "88");
  Object.entries(buildOrnaments(th)).forEach(([k, v]) => r.setProperty(k, v));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", th.dark);
  try { tg?.setHeaderColor?.(th.dark); tg?.setBackgroundColor?.(th.field); } catch {}
  renderThemeMenu();
}
function renderThemeMenu() {
  $("#themes").innerHTML = THEMES.map((th) =>
    `<button data-theme="${th.id}" class="${th.id === themeId ? "on" : ""}">
       <b style="background:linear-gradient(${th.dark},${th.dark}) 0 0/100% 5px no-repeat, linear-gradient(${th.dark},${th.dark}) 0 100%/100% 5px no-repeat,
                 radial-gradient(circle, ${th.cream} 0 5px, ${th.accent} 6px 8px, transparent 9px), ${th.field}; outline:3px solid ${th.cream}; outline-offset:-8px"></b>
       ${th.name[lang]}</button>`).join("");
  $("#themes").querySelectorAll("button").forEach((b) => (b.onclick = () => { applyTheme(b.dataset.theme); $("#themes").classList.add("hidden"); }));
}
$("#themeBtn").onclick = (e) => { e.stopPropagation(); $("#themes").classList.toggle("hidden"); };
document.addEventListener("click", (e) => { if (!$("#themes").contains(e.target)) $("#themes").classList.add("hidden"); });

// ── Hilfsfunktionen ──
let toastTimer;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
}
function show(view) {
  ["home", "room", "game"].forEach((v) => $("#view-" + v).classList.toggle("hidden", v !== view));
}
const haptic = (kind = "light") => { try { tg?.HapticFeedback?.impactOccurred(kind); } catch {} };
function confirmBox(text, cb) {
  if (tg?.showConfirm && tg.initData) tg.showConfirm(text, cb);
  else cb(confirm(text));
}

// ── Verbindung ──
let guestId = store.get("guestId");
if (!guestId) { guestId = Math.random().toString(36).slice(2, 12); store.set("guestId", guestId); }
const socket = io({ auth: { initData: tg?.initData || "", guestId, guestName: "Gast-" + guestId.slice(0, 3) } });

let me = null, room = null, gameState = null, clockOffset = 0;
let botUsername = "Opwl_bot";
let gamesMeta = {}; // vom Server: { id: { min, max, bots, ready } }
fetch("/config").then((r) => r.json()).then((c) => {
  botUsername = c.botUsername;
  gamesMeta = c.games || {};
  if (room) renderRoom();
}).catch(() => {});

const pendingCode = tg?.initDataUnsafe?.start_param || new URLSearchParams(location.search).get("room");
let triedPending = false, lastError = "";

function setOffline(msg) {
  $("#offline").textContent = msg;
  $("#offline").classList.toggle("hidden", !msg);
}
socket.on("connect", () => setOffline(""));
socket.on("disconnect", () => setOffline(t("reconnecting")));
socket.on("connect_error", (err) => { lastError = err.message; setOffline("⚠️ " + t("noConnection") + " (" + err.message + ")"); });
socket.on("me", (user) => {
  me = user;
  if (pendingCode && !triedPending) { triedPending = true; socket.emit("room:join", { code: pendingCode }, handle); }
  else if (new URLSearchParams(location.search).has("practice") && !triedPending) { triedPending = true; socket.emit("room:create", {}, handle); }
});
socket.on("room", (r) => {
  room = r;
  if (r.status !== "playing") gameState = null;
  renderRoom();
  show(r.status === "playing" ? "game" : "room");
});
socket.on("game", ({ view, now }) => {
  clockOffset = now - Date.now();
  gameState = view;
  renderGame();
});
socket.on("game:event", (ev) => GAME_UI[room?.game]?.onEvent?.(ev, ctx()));
socket.on("notice", (key) => toast(t(key)));

function handle(res) {
  if (res?.error) toast(t(res.error));
  return res;
}

// ── Startseite ──
$("#btn-create").onclick = () => {
  haptic();
  if (!socket.connected) return toast(t("noConnection") + (lastError ? " (" + lastError + ")" : ""));
  socket.emit("room:create", {}, handle);
};
$("#btn-join").onclick = () => {
  const code = $("#input-code").value.trim();
  if (code) socket.emit("room:join", { code }, handle);
};

// ── Lobby ──
let opponent = "friends";
let level = store.get("level") || "medium";
const gameOptions = {}; // pro Spiel gespeicherte Optionen

function renderRoom(forceOptions = false) {
  if (!room) return;
  const amHost = me && room.hostId === me.id;
  $("#room-code").textContent = room.code;

  $("#player-list").innerHTML = room.players.map((p) => {
    const av = p.photo ? `style="background-image:url('${esc(p.photo)}')"` : "";
    return `<li class="${p.connected ? "" : "off"}">
      <span class="avatar" ${av}>${p.photo ? "" : esc((p.name || "?").charAt(0))}</span>
      <span class="pname">${esc(p.name)}${me && p.id === me.id ? ` (${t("you")})` : ""}</span>
      ${p.id === room.hostId ? `<span class="tag">👑 ${t("host")}</span>` : ""}
      ${p.connected ? "" : `<span class="tag">${t("offline")}</span>`}
    </li>`;
  }).join("");

  // Spiele-Kacheln
  $("#game-tiles").innerHTML = GAME_LIST.filter((g) => gamesMeta[g.id] || !Object.keys(gamesMeta).length).map((g) => {
    return `<button class="tile ${g.id === room.game ? "selected" : ""}" data-game="${g.id}" ${amHost ? "" : "disabled"}>
      <span class="glyph">${g.glyph}</span><b>${esc(g.name[lang])}</b></button>`;
  }).join("");
  $("#game-tiles").querySelectorAll(".tile").forEach((tile) => (tile.onclick = () => {
    haptic();
    socket.emit("room:selectGame", { game: tile.dataset.game }, handle);
  }));

  // Gegner-Auswahl (Spiele mit Computergegner)
  const meta = gamesMeta[room.game] || {};
  const humans = room.players.filter((p) => p.connected).length;
  const canBot = !!meta.bots;
  if (canBot && humans < 2) opponent = "bot";
  $("#opts-bot").classList.toggle("hidden", !canBot || !amHost);
  document.querySelectorAll("[data-opp]").forEach((b) => {
    b.classList.toggle("on", b.dataset.opp === opponent);
    b.disabled = b.dataset.opp === "friends" && humans < 2;
  });
  $("#seg-level").classList.toggle("hidden", opponent !== "bot" || room.game !== "chess");
  document.querySelectorAll("[data-level]").forEach((b) => b.classList.toggle("on", b.dataset.level === level));

  // Spiel-eigene Optionen (z. B. Sprache, Variante, Zeit)
  const ui = GAME_UI[room.game];
  const box = $("#game-options");
  const key = room.game + "|" + lang + "|" + amHost;
  if (box.dataset.key !== key || forceOptions) {
    box.dataset.key = key;
    box.innerHTML = "";
    if (ui?.lobbyOptions && amHost) {
      gameOptions[room.game] ??= ui.defaultOptions?.() || {};
      const share = () => socket.emit("room:settings", { game: room.game, data: gameOptions[room.game] });
      ui.lobbyOptions(box, gameOptions[room.game], ctx(), () => { share(); renderRoom(true); });
      if (JSON.stringify(room.settings?.[room.game] || {}) !== JSON.stringify(gameOptions[room.game])) share();
    }
  }

  // Spiel-Bereich, den alle Spieler sehen und bedienen (z. B. Team/Rolle wählen)
  const panel = $("#game-panel");
  if (ui?.lobbyPanel) ui.lobbyPanel(panel, room, ctx(), (data) => socket.emit("room:pref", { game: room.game, data }, handle));
  else panel.innerHTML = "";
  $("#game-hint").textContent = "";
  $("#btn-start").classList.toggle("hidden", !amHost);
  $("#wait-host").classList.toggle("hidden", amHost);
  $("#btn-lobby").classList.toggle("hidden", !amHost);
  $("#game-title").textContent = GAME_LIST.find((g) => g.id === room.game)?.glyph + " " + gameName(room.game);
}

document.querySelectorAll("[data-opp]").forEach((b) => (b.onclick = () => { opponent = b.dataset.opp; renderRoom(); }));
document.querySelectorAll("[data-level]").forEach((b) => (b.onclick = () => { level = b.dataset.level; store.set("level", level); renderRoom(); }));

function startGame() {
  const opts = { ...(gameOptions[room.game] || {}), vsBot: opponent === "bot", level, lang };
  socket.emit("room:start", opts, handle);
}
$("#btn-start").onclick = startGame;
$("#btn-leave").onclick = () => socket.emit("room:leave", {}, () => { room = null; gameState = null; show("home"); });
$("#btn-lobby").onclick = () => socket.emit("room:toLobby", {}, handle);
$("#btn-invite").onclick = async () => {
  const link = `https://t.me/${botUsername}?start=r_${room.code}`; // läuft über den Bot, braucht keine Main App
  const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(t("inviteText"))}`;
  if (tg?.openTelegramLink && tg.initData) return tg.openTelegramLink(share);
  try { await navigator.clipboard.writeText(link); toast(t("copied")); } catch { prompt("Link:", link); }
};

// ── Teamwahl für Gruppenspiele (Rot/Blau, optional Rolle) ──
window.teamPicker = (box, room, c, setPref, game, { roles = null, maxPerTeam = 0, note = "" } = {}) => {
  const { t, esc, me } = c;
  const COL = { red: "#c0392b", blue: "#2456c4" }, SYM = { red: "●", blue: "◆" };
  const pref = (id) => room.prefs?.[id]?.[game] || {};
  const mine = pref(me.id);
  const people = room.players.filter((p) => p.connected);
  const inTeam = (tm) => people.filter((p) => pref(p.id).team === tm);
  const open = people.filter((p) => !["red", "blue"].includes(pref(p.id).team));
  const full = (tm) => maxPerTeam && inTeam(tm).length >= maxPerTeam && mine.team !== tm;
  const teamBtn = (tm) => `<button data-k="team" data-v="${tm}" class="${mine.team === tm ? "on" : ""}" ${full(tm) ? "disabled" : ""}
      style="${mine.team === tm ? `background:${COL[tm]};border-color:${COL[tm]}` : `color:${COL[tm]}`}">${SYM[tm]} ${t("tp_team_" + tm)}${maxPerTeam ? ` (${inTeam(tm).length}/${maxPerTeam})` : ""}</button>`;
  const box2 = (tm) => `<div class="tp-box" style="--tc:${COL[tm]}"><b style="color:${COL[tm]}">${SYM[tm]} ${t("tp_team_" + tm)}</b>
      ${inTeam(tm).length ? inTeam(tm).map((p) => `${roles && pref(p.id).role === roles[0][0] ? roles[0][2] + " " : ""}${esc(p.name)}${p.id === me.id ? ` (${t("you")})` : ""}`).join("<br>") : `<span class="muted">${t("tp_free")}</span>`}</div>`;
  box.innerHTML = `<div class="tp">
    <h3>${t("tp_title")}<span><b style="color:${COL.red}">${SYM.red} ${inTeam("red").length}</b> – <b style="color:${COL.blue}">${SYM.blue} ${inTeam("blue").length}</b></span></h3>
    <label>${t("tp_yourTeam")}</label><div class="seg">${teamBtn("red")}${teamBtn("blue")}</div>
    ${roles ? `<label>${t("tp_yourRole")}</label><div class="seg">${roles.map(([v, label]) => `<button data-k="role" data-v="${v}" class="${mine.role === v ? "on" : ""}">${label}</button>`).join("")}</div>` : ""}
    <div class="tp-teams">${box2("red")}${box2("blue")}</div>
    ${open.length ? `<p style="margin:10px 0 0">${t("tp_open")} ${open.map((p) => `<span class="chip" style="cursor:default">${esc(p.name)}</span>`).join(" ")}</p>` : ""}
    ${note ? `<p class="muted">${note}</p>` : ""}</div>`;
  box.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { haptic(); setPref({ ...mine, [b.dataset.k]: b.dataset.v }); }));
};

// ── Spiele ──
const nameOf = (id) =>
  id === "bot" || String(id).startsWith("bot") ? t("computer") : room?.players.find((p) => p.id === id)?.name || "?";

function ctx() {
  return {
    t, esc, toast, haptic, confirmBox, me, room, nameOf, lang,
    isHost: !!(me && room && room.hostId === me.id),
    now: () => Date.now() + clockOffset,
    act: (data, cb) => socket.emit("game:action", data, (res) => { if (res?.error) toast(t(res.error)); cb?.(res); }),
    restart: startGame,
    rerender: () => renderGame(),
  };
}

let renderedGame = null;
function renderGame() {
  if (!gameState) return;
  const area = $("#game-area");
  const ui = GAME_UI[gameState.game];
  if (renderedGame !== gameState.game) { area.innerHTML = ""; renderedGame = gameState.game; }
  if (!ui) { area.innerHTML = `<p class="center">${t("notReady")}</p>`; return; }
  ui.render(area, gameState, ctx());
}

// Hilfen für Spiele: Countdown-Anzeige
window.countdown = (endsAt) => Math.max(0, Math.ceil((endsAt - (Date.now() + clockOffset)) / 1000));
setInterval(() => document.querySelectorAll("[data-ends]").forEach((el) => {
  const s = countdown(+el.dataset.ends);
  el.textContent = s;
  const total = +el.dataset.total;
  const bar = el.closest(".timer-wrap")?.querySelector(".bar div");
  if (bar && total) bar.style.width = Math.min(100, (s / total) * 100) + "%";
}), 250);

applyTheme(themeId);
applyLang();
show("home");
