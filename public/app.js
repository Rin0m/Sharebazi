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
window.GAME_UI = {};

// ── Sprache & Zahlenformat ──
const tgLang = tg?.initDataUnsafe?.user?.language_code || navigator.language || "fa";
let lang = store.get("lang") || (tgLang.startsWith("de") ? "de" : tgLang.startsWith("en") ? "en" : "fa");
const t = (key, vars = {}) => String(I18N[lang]?.[key] ?? I18N.en[key] ?? key).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? "");
const gameInfo = (id) => GAME_LIST.find((g) => g.id === id) || GAME_LIST[0];
const gameName = (id) => gameInfo(id)?.name[lang] || id;
const nf = (n) => (lang === "fa" ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]) : String(n));

// ── Designs: Altes Teppich-Design (Standard) + Neues Modernes Design ──
const THEMES = [
  { id: "tabriz", name: { fa: "تبریز", de: "Täbris", en: "Tabriz" }, field: "#9a1b1f", dark: "#1f2a4d", cream: "#efe2c6", gold: "#d1b47c", accent: "#9a1b1f", accent2: "#6f9c86", paper: "#fbf4e6", sq: "#6f9c86" },
  { id: "mashhad", name: { fa: "مشهد", de: "Maschhad", en: "Mashhad" }, field: "#a01d20", dark: "#2c2f4a", cream: "#ecdcb8", gold: "#b9a06a", accent: "#a01d20", accent2: "#5f6e45", paper: "#fbf5e7", sq: "#8b9a6a" },
  { id: "shiraz", name: { fa: "شیراز", de: "Schiras", en: "Shiraz" }, field: "#c22a1c", dark: "#1a1414", cream: "#efe6cf", gold: "#a8a76a", accent: "#c22a1c", accent2: "#5e6b3a", paper: "#fbf5e8", sq: "#949c63" },
  {
    id: "classic", classic: true, name: { fa: "کلاسیک قرمز", de: "Klassisch Rot", en: "Classic red" },
    field: "#8e1b22", fieldLight: "#a5262f", fieldDeep: "#5c0e15", dark: "#1c2645", cream: "#f1e4c6", gold: "#c9a24e", accent: "#1c2645", accent2: "#2f6b5f", paper: "#f6ecd4", sq: "#9b4a3c",
    stripeA: "#1c2645", stripeB: "#c9a24e", stripeC: "#f1e4c6",
  },
  {
    id: "classicPurple", classic: true, name: { fa: "کلاسیک بنفش", de: "Klassisch Lila", en: "Classic purple" },
    field: "#2a1c47", fieldLight: "#3b2a5e", fieldDeep: "#140c26", dark: "#1c2645", cream: "#fbe9c8", gold: "#f2c14e", accent: "#1c2645", accent2: "#b4532a", paper: "#f6ecd4", sq: "#b4532a",
    stripeA: "#c2410c", stripeB: "#f2c14e", stripeC: "#fbe9c8",
  },
  { id: "modernDark", modern: "dark", name: { fa: "مدرن تیره", de: "Modern Dunkel", en: "Modern Dark" }, field: "#0e171d", dark: "#14222b", cream: "#edf4f7", gold: "#2bb899", accent: "#1d7a67" },
  { id: "modernLight", modern: "light", name: { fa: "مدرن روشن", de: "Modern Hell", en: "Modern Light" }, field: "#f1f5f7", dark: "#162b36", cream: "#ffffff", gold: "#167b65", accent: "#167b65" },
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
let lastLightTheme = store.get("lastLightTheme");
if (!THEMES.some((x) => x.id === lastLightTheme && x.modern !== "dark")) lastLightTheme = "tabriz";

function applyTheme(id) {
  const th = THEMES.find((x) => x.id === id) || THEMES[0];
  themeId = th.id;
  store.set("theme", th.id);
  if (th.modern !== "dark") {
    lastLightTheme = th.id;
    store.set("lastLightTheme", th.id);
  }
  const root = document.documentElement;
  const r = root.style;

  if (th.modern) {
    root.dataset.style = "modern";
    root.dataset.mode = th.modern;
    root.classList.remove("classic");
    ["field", "dark", "cream", "gold", "accent", "accent2", "paper", "sq", "field-light", "field-deep", "stripe-a", "stripe-b", "stripe-c", "line", "pattern", "strip", "corners", "medal", "medal-big"]
      .forEach((k) => r.removeProperty("--" + k));
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", th.field);
    try { tg?.setHeaderColor?.(th.dark); tg?.setBackgroundColor?.(th.field); } catch {}
  } else {
    root.dataset.style = "carpet";
    delete root.dataset.mode;
    ["field", "dark", "cream", "gold", "accent", "accent2", "paper", "sq"].forEach((k) => r.setProperty("--" + k, th[k]));
    root.classList.toggle("classic", !!th.classic);
    if (th.classic) {
      r.setProperty("--field-light", th.fieldLight); r.setProperty("--field-deep", th.fieldDeep);
      r.setProperty("--stripe-a", th.stripeA); r.setProperty("--stripe-b", th.stripeB); r.setProperty("--stripe-c", th.stripeC);
    }
    r.setProperty("--line", th.gold + "88");
    Object.entries(buildOrnaments(th)).forEach(([k, v]) => r.setProperty(k, v));
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", th.dark);
    try { tg?.setHeaderColor?.(th.dark); tg?.setBackgroundColor?.(th.field); } catch {}
  }
  const modeBtn = $("#modeBtn");
  if (modeBtn) modeBtn.textContent = th.modern === "dark" ? "☀️" : "🌙";
  renderThemeMenu();
}

function renderThemeMenu() {
  const el = $("#themes");
  if (!el) return;
  el.innerHTML = THEMES.map((th) => {
    const sw = th.modern
      ? `background:${th.field};border:2px solid ${th.gold};box-shadow:inset 0 12px 0 ${th.dark}`
      : `background:linear-gradient(${th.dark},${th.dark}) 0 0/100% 5px no-repeat, linear-gradient(${th.dark},${th.dark}) 0 100%/100% 5px no-repeat, radial-gradient(circle, ${th.cream} 0 5px, ${th.accent} 6px 8px, transparent 9px), ${th.field}; outline:2px solid ${th.cream}; outline-offset:-6px`;
    return `<button data-theme="${th.id}" class="${th.id === themeId ? "on" : ""}"><b style="${sw}"></b>${th.name[lang]}</button>`;
  }).join("");
  el.querySelectorAll("button").forEach((b) => (b.onclick = () => { applyTheme(b.dataset.theme); el.classList.add("hidden"); }));
}

let langFlashTimer = null;
const closePopovers = () => {
  $("#themes")?.classList.add("hidden");
  $("#room-drawer")?.classList.add("hidden");
  $("#brandBtn")?.setAttribute("aria-expanded", "false");
  $("#brandBtn")?.classList.remove("is-open");
  $("#themeBtn")?.classList.remove("is-open");
};

$("#themeBtn").onclick = (e) => {
  e.stopPropagation();
  const wasHidden = $("#themes").classList.contains("hidden");
  closePopovers();
  if (wasHidden) {
    $("#themes").classList.remove("hidden");
    $("#themeBtn")?.classList.add("is-open");
  }
};
$("#brandBtn").onclick = (e) => {
  e.stopPropagation();
  const drawer = $("#room-drawer");
  const wasHidden = drawer.classList.contains("hidden");
  closePopovers();
  if (wasHidden) {
    drawer.classList.remove("hidden");
    $("#brandBtn").setAttribute("aria-expanded", "true");
    $("#brandBtn").classList.add("is-open");
  }
};
$("#modeBtn")?.addEventListener("click", () => {
  haptic();
  applyTheme(themeId === "modernDark" ? lastLightTheme : "modernDark");
});
document.addEventListener("click", (e) => {
  if (!$("#themes").contains(e.target) && !$("#room-drawer").contains(e.target)) closePopovers();
});

// Sanftes, spürbares Touch-Feedback auf allen Buttons
document.addEventListener("pointerdown", (e) => {
  const btn = e.target.closest("button, .gcard, summary");
  if (!btn || btn.disabled) return;
  btn.classList.remove("soft-tap");
  void btn.offsetWidth;
  btn.classList.add("soft-tap");
  clearTimeout(btn._tapTimer);
  btn._tapTimer = setTimeout(() => btn.classList.remove("soft-tap"), 280);
}, { passive: true });

const LANG_ORDER = ["fa", "de", "en"];
const LANG_SHORT = { fa: "فا", de: "DE", en: "EN" };
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  const ll = $("#lang-label");
  if (ll) ll.textContent = LANG_SHORT[lang] || lang.toUpperCase();
  renderThemeMenu();
  if (room) renderRoom();
  renderStats();
  if (gameState && room?.status === "playing") renderGame();
}
$("#langBtn")?.addEventListener("click", () => {
  haptic();
  lang = LANG_ORDER[(LANG_ORDER.indexOf(lang) + 1) % LANG_ORDER.length];
  store.set("lang", lang);
  applyLang();
  const lb = $("#langBtn");
  if (lb) {
    lb.classList.add("is-open");
    clearTimeout(langFlashTimer);
    langFlashTimer = setTimeout(() => lb.classList.remove("is-open"), 2000);
  }
});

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
  const inRoom = view !== "home" && !!room;
  $("#drawer-room-info")?.classList.toggle("hidden", !inRoom);
  $("#drawer-empty")?.classList.toggle("hidden", inRoom);
  $("#brand-count")?.classList.toggle("hidden", !inRoom);
  const inGame = view === "game";
  document.documentElement.classList.toggle("in-game", inGame);
  if (inGame) startStarfield();
  else stopStarfield();
}

// ── Kontinuierlicher, leuchtender 5-zackiger Sternenhimmel (nur im Spielraum) ──
let starRaf = null;
let stars = [];
let starMotes = [];

function drawGlowingStar5(g, cx, cy, outerR, rot, alpha, gold = false) {
  if (alpha <= 0.01) return;
  const innerR = outerR * 0.4;
  // Sanftes inneres Strahlen / Halo
  const haloR = outerR * (gold ? 3.8 : 3.4);
  const grad = g.createRadialGradient(cx, cy, 0, cx, cy, haloR);
  const coreCol = gold ? "255, 224, 38" : "255, 255, 255";
  const midCol = gold ? "255, 190, 12" : "245, 250, 255";
  grad.addColorStop(0, `rgba(${coreCol}, ${(alpha * 0.96).toFixed(3)})`);
  grad.addColorStop(0.3, `rgba(${midCol}, ${(alpha * 0.45).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${midCol}, 0)`);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(cx, cy, haloR, 0, Math.PI * 2);
  g.fill();

  // Fünfeckiger (5-zackiger) Stern
  g.save();
  g.translate(cx, cy);
  g.rotate(rot);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fillStyle = `rgba(${gold ? "255, 234, 68" : "255, 255, 255"}, ${Math.min(1, alpha).toFixed(3)})`;
  g.fill();
  g.restore();
}

function makeStar(w, h, stagger = false) {
  const depth = 0.55 + Math.random() * 0.75; // Tiefenstaffelung (klein & dezent)
  const r = 1.9 * depth + Math.random() * 1.4;
  return {
    x: Math.random() * w,
    y: stagger ? Math.random() * h : -12 - Math.random() * 40,
    r,
    vy: (26 + Math.random() * 28) * depth,
    vx: (Math.random() - 0.5) * 10,
    swayPhase: Math.random() * Math.PI * 2,
    swayAmp: 6 + Math.random() * 10,
    rot: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 1.1,
    twinklePhase: Math.random() * Math.PI * 2,
    twinkleFreq: 1.4 + Math.random() * 2.2, // natürliches Auf- & Ausleuchten
    baseAlpha: 0.65 + Math.random() * 0.35,
  };
}

function spawnMagicDissolve(x, y, r) {
  const count = 4 + Math.floor(Math.random() * 3);
  for (let k = 0; k < count; k++) {
    const ang = -Math.PI * (0.15 + Math.random() * 0.7); // sanft nach oben/seitlich
    const spd = 12 + Math.random() * 22;
    starMotes.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      r: Math.max(0.8, r * (0.32 + Math.random() * 0.28)),
      born: performance.now(),
      life: 900 + Math.random() * 600,
    });
  }
}

function startStarfield() {
  const canvas = $("#starfield-canvas");
  try { tg?.setBackgroundColor?.("#000000"); tg?.setHeaderColor?.("#000000"); } catch {}
  if (!canvas || starRaf) return;
  canvas.classList.remove("hidden");
  const g = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const resize = () => {
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  };
  resize();
  window.addEventListener("resize", resize);
  canvas._onResize = resize;

  const w = window.innerWidth, h = window.innerHeight;
  stars = Array.from({ length: 46 }, () => makeStar(w, h, true));
  starMotes = [];
  let last = performance.now();

  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const vw = window.innerWidth, vh = window.innerHeight;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#000000";
    g.fillRect(0, 0, vw, vh);

    // Sterne kontinuierlich fallen & natürlich aufleuchten lassen
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(now * 0.0011 + s.swayPhase) * s.swayAmp) * dt;
      s.rot += s.spin * dt;
      if (s.x < -12) s.x = vw + 12;
      if (s.x > vw + 12) s.x = -12;

      // Natürliches Aufleuchten & sanftes Abdimmen beim Fallen
      const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(now * 0.001 * s.twinkleFreq + s.twinklePhase));
      // Kurz vor dem Boden sanft ausblenden & beim Aufprall magisch in Lichtstaub auflösen
      const distBottom = vh - s.y;
      if (distBottom <= 6) {
        spawnMagicDissolve(s.x, vh - 5, s.r);
        stars[i] = makeStar(vw, vh, false);
        continue;
      }
      const edgeFade = distBottom < 45 ? distBottom / 45 : 1;
      drawGlowingStar5(g, s.x, s.y, s.r, s.rot, s.baseAlpha * twinkle * edgeFade);
    }

    // Magische Auflösungspartikel am Boden (schweben kurz auf & verschwinden)
    for (let i = starMotes.length - 1; i >= 0; i--) {
      const m = starMotes[i];
      const age = now - m.born;
      if (age >= m.life) { starMotes.splice(i, 1); continue; }
      const p = age / m.life;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vy += 12 * dt;
      const a = (1 - p) * (1 - p);
      drawGlowingStar5(g, m.x, m.y, m.r * (1 - p * 0.5), p * 2.5, a);
    }

    starRaf = requestAnimationFrame(tick);
  };
  starRaf = requestAnimationFrame(tick);
}

function stopStarfield() {
  if (starRaf) { cancelAnimationFrame(starRaf); starRaf = null; }
  stars = [];
  starMotes = [];
  const canvas = $("#starfield-canvas");
  if (canvas) {
    canvas.classList.add("hidden");
    if (canvas._onResize) { window.removeEventListener("resize", canvas._onResize); delete canvas._onResize; }
  }
  const th = THEMES.find((x) => x.id === themeId) || THEMES[0];
  try { tg?.setHeaderColor?.(th.dark); tg?.setBackgroundColor?.(th.field); } catch {}
}

// ── Aladdin auf fliegendem Teppich (Sieges-Animation für alle Spiele) ──
const aladdinImg = new Image();
aladdinImg.src = "art/aladdin-carpet.png";
let winCelRaf = null;

function playAladdinCelebration(points = 0) {
  const wrap = $("#win-celebration");
  const canvas = $("#win-carpet-canvas");
  const banner = $("#win-banner");
  if (!wrap || !canvas || !banner) return;
  if (winCelRaf) { cancelAnimationFrame(winCelRaf); winCelRaf = null; }

  $("#win-hero-title").textContent = t("winHeroTitle");
  $("#win-hero-sub").textContent = points > 0 ? t("winHeroSub", { pts: nf(points) }) : t("winHeroSubNoPts");
  banner.classList.remove("show");
  wrap.classList.remove("hidden");
  try { tg?.HapticFeedback?.notificationOccurred?.("success"); } catch { haptic("medium"); }

  const g = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  };
  resize();
  window.addEventListener("resize", resize);

  const TOTAL_MS = 10000;
  const FLY_IN_MS = 1800;
  const HOVER_END_MS = 8200;
  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
  const easeInQuad = (x) => x * x;

  const trailStars = [];
  let spawnAcc = 0;
  const t0 = performance.now();
  let last = t0;
  let bannerShown = false;

  const spawnBehindStar = (cx, cy, cw, ch, vxBase) => {
    // Alle Sterne hinter & unter dem Teppich sind leuchtend gelb und fallen sanft nach unten
    const backX = cx - cw * (0.12 + Math.random() * 0.36);
    const backY = cy + ch * (0.14 + Math.random() * 0.28);
    trailStars.push({
      x: backX,
      y: backY,
      vx: vxBase - 16 - Math.random() * 40,
      vy: 36 + Math.random() * 58,
      r: 3.0 + Math.random() * 4.0,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 3.0,
      twinkle: Math.random() * Math.PI * 2,
      born: performance.now(),
      life: 1400 + Math.random() * 1000,
      gold: true,
    });
  };

  const cleanup = () => {
    if (winCelRaf) { cancelAnimationFrame(winCelRaf); winCelRaf = null; }
    window.removeEventListener("resize", resize);
    banner.classList.remove("show");
    wrap.classList.add("hidden");
  };

  const tick = (now) => {
    const elapsed = now - t0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (elapsed >= TOTAL_MS && trailStars.length === 0) return cleanup();

    const vw = window.innerWidth, vh = window.innerHeight;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, vw, vh);

    const aspect = aladdinImg.naturalWidth && aladdinImg.naturalHeight ? aladdinImg.naturalHeight / aladdinImg.naturalWidth : 0.62;
    const drawW = Math.min(205, Math.max(150, vw * 0.50));
    const drawH = drawW * aspect;
    const hoverX = vw * 0.5;
    const hoverY = Math.max(105, Math.min(vh * 0.25, vh - drawH - 130));

    let cx = hoverX, cy = hoverY, tilt = 0, scale = 1, activeFlight = true, vxTrail = -10;
    if (elapsed < FLY_IN_MS) {
      const p = easeOutCubic(elapsed / FLY_IN_MS);
      const sx = -drawW * 0.55, sy = vh * 0.74;
      cx = sx + (hoverX - sx) * p;
      cy = sy + (hoverY - sy) * p - Math.sin(p * Math.PI) * 55;
      tilt = -0.14 * (1 - p) + 0.02 * p;
      scale = 0.78 + 0.22 * p;
      vxTrail = -55;
    } else if (elapsed < HOVER_END_MS) {
      const ht = (elapsed - FLY_IN_MS) / 1000;
      cx = hoverX + Math.sin(ht * 1.3) * 10;
      cy = hoverY + Math.sin(ht * 2.6) * 8;
      tilt = Math.cos(ht * 1.9) * 0.032;
      if (elapsed > 1400 && !bannerShown) {
        bannerShown = true;
        banner.style.top = Math.round(Math.min(vh * 0.50, hoverY + drawH * 0.52)) + "px";
        banner.classList.add("show");
      }
      if (elapsed > HOVER_END_MS - 450) banner.classList.remove("show");
    } else if (elapsed < TOTAL_MS) {
      const p = easeInQuad((elapsed - HOVER_END_MS) / (TOTAL_MS - HOVER_END_MS));
      const ex = vw + drawW * 0.65, ey = Math.max(30, hoverY - vh * 0.22);
      cx = hoverX + (ex - hoverX) * p;
      cy = hoverY + (ey - hoverY) * p;
      tilt = -0.18 * p;
      scale = 1 - 0.14 * p;
      vxTrail = -75;
    } else {
      activeFlight = false;
    }

    // Sterne hinter dem Teppich erzeugen & zuerst zeichnen (liegen hinter Aladdin/Teppich)
    if (activeFlight && elapsed < TOTAL_MS - 350) {
      spawnAcc += dt * (elapsed < FLY_IN_MS || elapsed > HOVER_END_MS ? 38 : 22);
      while (spawnAcc >= 1) {
        spawnBehindStar(cx, cy, drawW * scale, drawH * scale, vxTrail);
        spawnAcc -= 1;
      }
    }

    for (let i = trailStars.length - 1; i >= 0; i--) {
      const s = trailStars[i];
      const age = now - s.born;
      if (age >= s.life || s.y > vh + 20) { trailStars.splice(i, 1); continue; }
      const lp = age / s.life;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 42 * dt; // fallen nach unten ab
      s.vx *= (1 - 0.45 * dt);
      s.rot += s.spin * dt;
      const tw = 0.6 + 0.4 * Math.sin(now * 0.008 + s.twinkle);
      const fade = lp < 0.12 ? lp / 0.12 : lp > 0.65 ? (1 - lp) / 0.35 : 1;
      drawGlowingStar5(g, s.x, s.y, s.r * (1 - lp * 0.25), s.rot, Math.max(0, fade * tw), s.gold);
    }

    // Goldener Schimmer direkt hinter dem Teppich + Aladdin-Teppich zeichnen
    if (activeFlight && aladdinImg.complete && aladdinImg.naturalWidth > 0) {
      const auraR = drawW * 0.56 * scale;
      const aura = g.createRadialGradient(cx, cy + drawH * 0.08, 0, cx, cy + drawH * 0.08, auraR);
      aura.addColorStop(0, "rgba(255, 212, 102, 0.32)");
      aura.addColorStop(0.55, "rgba(130, 72, 200, 0.12)");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      g.fillStyle = aura;
      g.beginPath();
      g.arc(cx, cy + drawH * 0.08, auraR, 0, Math.PI * 2);
      g.fill();

      g.save();
      g.translate(cx, cy);
      g.rotate(tilt);
      g.scale(scale, scale);
      g.drawImage(aladdinImg, -drawW / 2, -drawH / 2, drawW, drawH);
      g.restore();
    }

    winCelRaf = requestAnimationFrame(tick);
  };
  winCelRaf = requestAnimationFrame(tick);
}

// ── Jedes Öffnen: Zufälliges Spiel-Motiv mit echt lebendiger Szene ──
const BANNER_GAMES = ["chess", "codebreaker", "sudoku", "backgammon", "ludo", "codenames", "cards", "draw", "spy", "mafia", "esmfamil"];
const prevBannerGame = store.get("lastBannerGame");
const bannerPool = BANNER_GAMES.filter((g) => g !== prevBannerGame);
const bannerGame = bannerPool[Math.floor(Math.random() * bannerPool.length)];
store.set("lastBannerGame", bannerGame);

function initBanner(el) {
  if (!el) return;
  el.innerHTML = `<video class="banner-bg" src="banners/${bannerGame}.mp4" poster="art/${bannerGame}.jpg" autoplay loop muted playsinline preload="auto"></video>
    <div class="banner-vignette"></div>`;
  const vid = el.querySelector("video");
  if (vid) {
    vid.muted = true;
    vid.onerror = () => {
      el.innerHTML = `<img class="banner-bg" src="art/${bannerGame}.jpg" onerror="this.onerror=null;this.src='table-banner.jpg'" alt="">
        <div class="banner-vignette"></div>`;
    };
    vid.play().catch(() => {});
  }
}
initBanner($("#banner-home"));
initBanner($("#banner-room"));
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
let currentMonth = new Date().toISOString().slice(0, 7);
let gamesMeta = {};
let statsData = { profile: { points: 0, wins: 0, played: 0, byGame: {} }, leaderboard: [], monthly: { month: currentMonth, game: "codenames", entries: [] } };
let activeCat = "party";

fetch("/config").then((r) => r.json()).then((c) => {
  botUsername = c.botUsername;
  currentMonth = c.month || currentMonth;
  gamesMeta = c.games || {};
  if (room) renderRoom();
  renderStats();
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
  renderStats();
});
socket.on("room", (r) => {
  const prevGame = room?.game;
  room = r;
  if (r.status !== "playing") gameState = null;
  const gInfo = gameInfo(r.game);
  if (gInfo) activeCat = gInfo.cat;
  if (prevGame !== r.game) socket.emit("stats:get", { game: r.game });
  renderRoom();
  renderStats();
  show(r.status === "playing" ? "game" : "room");
});
socket.on("game", ({ view, now }) => {
  clockOffset = now - Date.now();
  gameState = view;
  renderGame();
});
socket.on("stats", (data) => {
  statsData = data;
  renderStats();
});
socket.on("game:event", (ev) => GAME_UI[room?.game]?.onEvent?.(ev, ctx()));
socket.on("win:celebrate", ({ points } = {}) => playAladdinCelebration(points));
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
const gameOptions = {};

function formatRange(g) {
  if (g.range[0] === g.range[1]) return t("nPlayers", { a: nf(g.range[0]) });
  return t("nToM", { a: nf(g.range[0]), b: nf(g.range[1]) });
}

function renderRoom(forceOptions = false) {
  if (!room) return;
  const amHost = me && room.hostId === me.id;
  $("#room-code").textContent = room.code;
  const onlineCount = room.players.filter((p) => p.connected).length;
  const bc = $("#brand-count");
  if (bc) { bc.textContent = nf(onlineCount); bc.classList.remove("hidden"); }
  $("#drawer-room-info")?.classList.remove("hidden");
  $("#drawer-empty")?.classList.add("hidden");

  // Spieler am Tisch
  $("#player-list").innerHTML = room.players.map((p) => {
    const av = p.photo ? `style="background-image:url('${esc(p.photo)}')"` : "";
    const parts = [];
    if (me && p.id === me.id) parts.push(t("you"));
    if (p.username) parts.push("@" + esc(p.username));
    parts.push(p.connected ? t("present") : t("offline"));
    parts.push(t("totalPointsShort", { a: nf(p.points || 0) }));
    return `<li class="${p.connected ? "" : "off"}">
      <span class="avatar" ${av}>${p.photo ? "" : esc((p.name || "?").charAt(0))}</span>
      <span class="pinfo">
        <span class="pname">${esc(p.name)}${p.id === room.hostId ? ` <span class="tag">👑 ${t("host")}</span>` : ""}</span>
        <span class="pmeta">${parts.join(" | ")}</span>
      </span>
    </li>`;
  }).join("");

  // Kategorie-Tabs
  $("#cat-tabs").querySelectorAll("[data-cat]").forEach((b) => {
    b.classList.toggle("on", b.dataset.cat === activeCat);
  });

  // Natürliche Spiele-Karten im Karussell
  const list = GAME_LIST.filter((g) => g.cat === activeCat && (gamesMeta[g.id] || !Object.keys(gamesMeta).length));
  $("#game-tiles").innerHTML = list.map((g) => `
    <button class="gcard ${g.id === room.game ? "selected" : ""}" data-game="${g.id}" ${amHost ? "" : "disabled"}>
      <div class="gcard-art"><img src="art/${g.id}.jpg" alt="${esc(g.name[lang])}"></div>
      <b>${esc(g.name[lang])}</b>
    </button>
  `).join("");
  $("#game-tiles").querySelectorAll(".gcard").forEach((tile) => (tile.onclick = () => {
    haptic();
    socket.emit("room:selectGame", { game: tile.dataset.game }, handle);
  }));

  // Aktuelles Spiel
  const gInfo = gameInfo(room.game);
  const meta = gamesMeta[room.game] || {};
  const humans = room.players.filter((p) => p.connected).length;
  const canBot = !!meta.bots;
  const minRequired = meta.min || gInfo.range[0];
  if (canBot && (room.game === "chess" || room.game === "backgammon") && humans < 2) {
    opponent = "bot";
  }

  const needHumans = opponent !== "bot" && humans < minRequired;
  const startBtn = $("#btn-start");
  startBtn.textContent = t("startNamed", { a: gInfo.name[lang] });
  startBtn.classList.toggle("hidden", !amHost);
  startBtn.disabled = needHumans;
  $("#wait-host").classList.toggle("hidden", amHost);

  const needEl = $("#gd-need");
  if (needHumans) {
    needEl.textContent = t("needInviteMsg", { a: nf(humans), b: nf(minRequired) });
    needEl.classList.remove("hidden");
  } else {
    needEl.classList.add("hidden");
  }

  $("#btn-watch").classList.toggle("hidden", !(room.status === "playing" || canBot));

  $("#opts-bot").classList.toggle("hidden", !canBot || !amHost);
  document.querySelectorAll("[data-opp]").forEach((b) => {
    b.classList.toggle("on", b.dataset.opp === opponent);
    b.disabled = b.dataset.opp === "friends" && humans < 2 && (room.game === "chess" || room.game === "backgammon");
  });
  $("#seg-level").classList.toggle("hidden", opponent !== "bot" || room.game !== "chess");
  document.querySelectorAll("[data-level]").forEach((b) => b.classList.toggle("on", b.dataset.level === level));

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
  const ro = $("#settings-readonly");
  if (!amHost) {
    const sObj = room.settings?.[room.game];
    ro.textContent = sObj && Object.keys(sObj).length
      ? Object.entries(sObj).map(([k, v]) => `${k}: ${v}`).join(" · ")
      : t("noExtraSettings");
    ro.classList.remove("hidden");
  } else if (!canBot && !ui?.lobbyOptions) {
    ro.textContent = t("noExtraSettings");
    ro.classList.remove("hidden");
  } else {
    ro.classList.add("hidden");
  }

  $("#rules-title").textContent = t("rulesOf", { a: gInfo.name[lang] });
  $("#game-rules").textContent = gInfo.rules[lang];

  const panel = $("#game-panel");
  if (ui?.lobbyPanel) ui.lobbyPanel(panel, room, ctx(), (data) => socket.emit("room:pref", { game: room.game, data }, handle));
  else panel.innerHTML = "";

  $("#btn-lobby").classList.toggle("hidden", !(amHost || room.isDemo));
  $("#demo-badge").classList.toggle("hidden", !isSpectatingGame());
  $("#game-title").textContent = gInfo.glyph + " " + gInfo.name[lang];
}

$("#cat-tabs").querySelectorAll("[data-cat]").forEach((b) => (b.onclick = () => {
  activeCat = b.dataset.cat;
  haptic();
  const first = GAME_LIST.find((g) => g.cat === activeCat && (gamesMeta[g.id] || !Object.keys(gamesMeta).length));
  if (me && room && room.hostId === me.id && first && first.id !== room.game) {
    socket.emit("room:selectGame", { game: first.id }, handle);
  } else {
    renderRoom();
  }
}));

document.querySelectorAll("[data-opp]").forEach((b) => (b.onclick = () => { opponent = b.dataset.opp; renderRoom(); }));
document.querySelectorAll("[data-level]").forEach((b) => (b.onclick = () => { level = b.dataset.level; store.set("level", level); renderRoom(); }));

function startGame() {
  const opts = { ...(gameOptions[room.game] || {}), vsBot: opponent === "bot", level, lang };
  socket.emit("room:start", opts, handle);
}
$("#btn-start").onclick = startGame;
$("#btn-watch").onclick = () => {
  haptic();
  socket.emit("room:watch", { ...(gameOptions[room?.game] || {}), lang }, handle);
};
$("#btn-leave").onclick = () => socket.emit("room:leave", {}, () => { room = null; gameState = null; closePopovers(); show("home"); });
$("#btn-lobby").onclick = () => socket.emit("room:toLobby", {}, handle);
$("#btn-invite").onclick = async () => {
  const link = `https://t.me/${botUsername}?start=r_${room.code}`;
  const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(t("inviteText"))}`;
  if (tg?.openTelegramLink && tg.initData) return tg.openTelegramLink(share);
  try { await navigator.clipboard.writeText(link); toast(t("copied")); } catch { prompt("Link:", link); }
};

// ── Stats, Scoreboard & Leaderboards ──
function renderRankRows(entries) {
  if (!entries?.length) return `<p class="muted" style="margin:0">${t("noRankingsYet")}</p>`;
  return `<ul class="rank-list">${entries.map((e, idx) => {
    const isMe = me && e.id === me.id;
    return `<li class="rank-row ${isMe ? "me" : ""}">
      <span class="rank-num">${idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : nf(idx + 1)}</span>
      <span class="rank-name">${esc(e.name || "?")}${e.username ? ` <small class="muted">@${esc(e.username)}</small>` : ""}</span>
      <span><b>${nf(e.points)}</b> <small class="muted">${t("pointsLabel")} · ${nf(e.wins)}/${nf(e.played)}</small></span>
    </li>`;
  }).join("")}</ul>`;
}

function renderStats() {
  const sb = $("#scoreboard-body");
  if (sb) {
    const list = Object.values(room?.scores || {}).sort((a, b) => b.points - a.points || b.wins - a.wins);
    sb.innerHTML = list.length ? renderRankRows(list) : `<p class="muted" style="margin:0">${t("noTableScores")}</p>`;
  }

  const p = statsData.profile || { points: 0, wins: 0, played: 0, byGame: {} };
  const handleTxt = me?.username ? ` (@${esc(me.username)})` : "";
  if ($("#profile-title")) $("#profile-title").innerHTML = `${t("yourProfile")}${handleTxt}`;
  if ($("#profile-sub")) $("#profile-sub").textContent = t("profileSummary", { pts: nf(p.points || 0), wins: nf(p.wins || 0), played: nf(p.played || 0) });
  const pb = $("#profile-body");
  if (pb) {
    const rate = p.played ? Math.round((p.wins / p.played) * 100) : 0;
    const gameRows = Object.entries(p.byGame || {});
    pb.innerHTML = `<div class="stat-grid">
      <div class="stat-box"><b>${nf(p.points || 0)}</b><small>${t("pointsLabel")}</small></div>
      <div class="stat-box"><b>${nf(p.wins || 0)}</b><small>${t("winsLabel")}</small></div>
      <div class="stat-box"><b>${nf(p.played || 0)}</b><small>${t("playedLabel")}</small></div>
      <div class="stat-box"><b>${nf(rate)}%</b><small>${t("winRateLabel")}</small></div>
    </div>` + (gameRows.length ? `<ul class="rank-list">${gameRows.map(([gid, g]) =>
      `<li class="rank-row"><span class="rank-name">${esc(gameName(gid))}</span><span><b>${nf(g.points)}</b> <small class="muted">${t("pointsLabel")} · ${nf(g.wins)}/${nf(g.played)}</small></span></li>`
    ).join("")}</ul>` : "");
  }

  const activeGame = room?.game || statsData.monthly?.game || "codenames";
  const monthStr = statsData.monthly?.month || currentMonth;
  if ($("#monthly-title")) $("#monthly-title").textContent = t("monthlyTitle", { game: gameName(activeGame), month: monthStr });
  if ($("#monthly-body")) $("#monthly-body").innerHTML = renderRankRows(statsData.monthly?.entries || []);

  if ($("#leaderboard-body")) $("#leaderboard-body").innerHTML = renderRankRows(statsData.leaderboard || []);
}

// ── Teamwahl für Gruppenspiele (Rot/Blau, Auto, optional Rolle) ──
window.teamPicker = (box, room, c, setPref, game, { roles = null, maxPerTeam = 0, note = "" } = {}) => {
  const { t, esc, me } = c;
  const COL = { red: "#c0392b", blue: "#2456c4" }, SYM = { red: "●", blue: "◆" };
  const pref = (id) => ({ team: "auto", role: "auto", ...(room.prefs?.[id]?.[game] || {}) });
  const mine = pref(me.id);
  const people = room.players.filter((p) => p.connected);
  const inTeam = (tm) => people.filter((p) => pref(p.id).team === tm);
  const open = people.filter((p) => !["red", "blue"].includes(pref(p.id).team));
  const cap = maxPerTeam || Math.max(2, Math.ceil(people.length / 2));
  const full = (tm) => maxPerTeam && inTeam(tm).length >= maxPerTeam && mine.team !== tm;
  const teamBtn = (tm) => `<button data-k="team" data-v="${tm}" class="${mine.team === tm ? "on" : ""}" ${full(tm) ? "disabled" : ""}
      style="${mine.team === tm ? `background:${COL[tm]};border-color:${COL[tm]};color:#fff` : `color:${COL[tm]}`}">${SYM[tm]} ${t("tp_team_" + tm)}<br><small style="opacity:.8">${nf(inTeam(tm).length)}/${nf(cap)}</small></button>`;
  const autoBtn = (key) => `<button data-k="${key}" data-v="auto" class="${mine[key] === "auto" ? "on" : ""}">${t("cn_auto") || "Auto"}</button>`;
  const box2 = (tm) => `<div class="tp-box" style="--tc:${COL[tm]}"><div class="tp-box-hd"><b style="color:${COL[tm]}">${SYM[tm]} ${t("tp_team_" + tm)}</b><small>${nf(inTeam(tm).length)}/${nf(cap)}</small></div>
      ${inTeam(tm).length ? inTeam(tm).map((p) => `${roles && pref(p.id).role === roles[0][0] ? roles[0][2] + " " : ""}${esc(p.name)}${p.id === me.id ? ` (${t("you")})` : ""}`).join("<br>") : `<span class="muted">${t("tp_free")}</span>`}</div>`;
  box.innerHTML = `<div class="tp">
    <h3>${t("tp_title")}<span class="tp-badge">${nf(cap)} × ${nf(cap)}</span></h3>
    <label>${t("tp_yourTeam")}</label><div class="seg">${teamBtn("red")}${autoBtn("team")}${teamBtn("blue")}</div>
    ${roles ? `<label>${t("tp_yourRole")}</label><div class="seg">${roles.slice(0, 1).map(([v, label]) => `<button data-k="role" data-v="${v}" class="${mine.role === v ? "on" : ""}">${label}</button>`).join("")}${autoBtn("role")}${roles.slice(1).map(([v, label]) => `<button data-k="role" data-v="${v}" class="${mine.role === v ? "on" : ""}">${label}</button>`).join("")}</div>` : ""}
    <div class="tp-teams">${box2("red")}${box2("blue")}</div></div>`;
  box.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { haptic(); setPref({ ...mine, [b.dataset.k]: b.dataset.v }); }));
};

// ── Spiele ──
const nameOf = (id) =>
  id === "bot" || String(id).startsWith("bot") ? t("computer") : room?.players.find((p) => p.id === id)?.name || "?";

function ctx() {
  return {
    t, esc, toast, haptic, confirmBox, me, room, nameOf, lang, nf,
    isHost: !!(me && room && room.hostId === me.id),
    now: () => Date.now() + clockOffset,
    act: (data, cb) => socket.emit("game:action", data, (res) => { if (res?.error) toast(t(res.error)); cb?.(res); }),
    restart: startGame,
    rerender: () => renderGame(),
  };
}

function isSpectatingGame() {
  if (!room || !gameState) return false;
  if (room.isDemo) return true;
  if ("inGame" in gameState) return !gameState.inGame;
  if ("myTeam" in gameState) return !gameState.myTeam;
  if ("myColor" in gameState) return !gameState.myColor;
  if ("mySeat" in gameState) return gameState.mySeat < 0;
  if ("myRole" in gameState) return !gameState.myRole;
  return false;
}

let renderedGame = null;
function renderGame() {
  if (!gameState) return;
  $("#demo-badge")?.classList.toggle("hidden", !isSpectatingGame());
  const area = $("#game-area");
  const ui = GAME_UI[gameState.game];
  if (renderedGame !== gameState.game) { area.innerHTML = ""; renderedGame = gameState.game; }
  if (!ui) { area.innerHTML = `<p class="center">${t("notReady")}</p>`; return; }
  ui.render(area, gameState, ctx());
}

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
