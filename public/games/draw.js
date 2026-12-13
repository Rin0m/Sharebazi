// ───── Montagsmaler / نقاشی ─────
Object.assign(I18N.fa, {
  dw_rounds: "تعداد دورها", dw_seconds: "زمان نقاشی", dw_choose: "یک کلمه انتخاب کن:", dw_chooses: "{a} داره کلمه انتخاب می‌کنه…",
  dw_draws: "{a} داره نقاشی می‌کشه", dw_youDraw: "بکش: {a}", dw_guess: "حدست رو بنویس…", dw_send: "ارسال", dw_correct: "✅ {a} درست حدس زد!",
  dw_wordWas: "کلمه: {a}", dw_turn: "نوبت {a} از {b}", dw_clear: "پاک", dw_undo: "↶", dw_skip: "رد کردن", dw_youGuessed: "آفرین! درست حدس زدی 🎉", dw_final: "🏁 نتیجهٔ نهایی",
});
Object.assign(I18N.de, {
  dw_rounds: "Anzahl Runden", dw_seconds: "Zeichenzeit", dw_choose: "Wähle ein Wort:", dw_chooses: "{a} wählt ein Wort…",
  dw_draws: "{a} zeichnet", dw_youDraw: "Zeichne: {a}", dw_guess: "Dein Tipp…", dw_send: "Senden", dw_correct: "✅ {a} hat es erraten!",
  dw_wordWas: "Das Wort war: {a}", dw_turn: "Zug {a} von {b}", dw_clear: "Löschen", dw_undo: "↶", dw_skip: "Überspringen", dw_youGuessed: "Richtig geraten! 🎉", dw_final: "🏁 Endstand",
});
Object.assign(I18N.en, {
  dw_rounds: "Rounds", dw_seconds: "Drawing time", dw_choose: "Pick a word:", dw_chooses: "{a} is picking a word…",
  dw_draws: "{a} is drawing", dw_youDraw: "Draw: {a}", dw_guess: "Your guess…", dw_send: "Send", dw_correct: "✅ {a} guessed it!",
  dw_wordWas: "The word was: {a}", dw_turn: "Turn {a} of {b}", dw_clear: "Clear", dw_undo: "↶", dw_skip: "Skip", dw_youGuessed: "You got it! 🎉", dw_final: "🏁 Final scores",
});

(() => {
  const COLORS = ["#1b1b1b", "#ffffff", "#c0392b", "#e67e22", "#f1c40f", "#27ae60", "#2980b9", "#8e44ad", "#8b5a2b", "#ff8fb1"];
  const SIZES = [3, 7, 14];
  const css = `
    .dw-canvas { width:100%; aspect-ratio:1; background:#fff; border:4px solid var(--dark); border-radius:4px; touch-action:none; display:block; }
    .dw-tools { display:flex; flex-wrap:wrap; gap:6px; align-items:center; justify-content:center; margin:8px 0; direction:ltr; }
    .dw-col { width:28px; height:28px; border-radius:50%; border:2px solid var(--line); cursor:pointer; }
    .dw-col.on { outline:3px solid var(--accent); outline-offset:1px; }
    .dw-size { width:34px; height:34px; border-radius:6px; border:2px solid var(--line); background:#fffdf7; cursor:pointer; display:grid; place-items:center; }
    .dw-size.on { border-color:var(--accent); }
    .dw-size i { display:block; background:#1b1b1b; border-radius:50%; }
    .dw-chat { max-height:150px; overflow-y:auto; font-size:14px; background:#fffdf7; border:1px solid var(--line); border-radius:6px; padding:6px 8px; margin-top:8px; }
    .dw-chat .ok { color:#1e7d32; font-weight:bold; }
    .dw-hint { text-align:center; font-size:24px; letter-spacing:6px; direction:ltr; font-weight:bold; }`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

  let key = null, drawn = 0, color = COLORS[0], size = SIZES[1];
  let canvas = null, g = null;

  function drawStroke(st) {
    if (!g || !st.pts || st.pts.length < 2) return;
    const k = canvas.width / 1000;
    g.strokeStyle = st.c; g.lineWidth = st.w * k * 1.5; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath();
    g.moveTo(st.pts[0] * k, st.pts[1] * k);
    for (let i = 2; i < st.pts.length; i += 2) g.lineTo(st.pts[i] * k, st.pts[i + 1] * k);
    if (st.pts.length === 2) g.lineTo(st.pts[0] * k + 0.1, st.pts[1] * k);
    g.stroke();
  }
  function redrawAll(strokes) {
    if (!g) return;
    g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height);
    strokes.forEach(drawStroke);
    drawn = strokes.length;
  }

  function setupCanvas(area, s, c) {
    canvas = area.querySelector("canvas");
    const px = Math.round(canvas.clientWidth * (window.devicePixelRatio || 1));
    canvas.width = canvas.height = px || 600;
    g = canvas.getContext("2d");
    redrawAll(s.strokes);
    if (!s.isDrawer) return;

    let pts = null, last = null, timer = null;
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return [Math.round(((e.clientX - r.left) / r.width) * 1000), Math.round(((e.clientY - r.top) / r.height) * 1000)];
    };
    const flush = () => {
      if (!pts || pts.length < 2) return;
      const st = { type: "stroke", c: color, w: size, pts };
      drawStroke(st); drawn++;
      socket.emit("game:event", st);
      pts = pts.slice(-2); // weiterzeichnen ab letztem Punkt
    };
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      pts = pos(e); last = pts;
      timer = setInterval(flush, 60);
    };
    canvas.onpointermove = (e) => {
      if (!pts) return;
      const p = pos(e);
      if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 4) return;
      pts.push(...p); last = p;
      if (pts.length > 300) flush();
    };
    canvas.onpointerup = canvas.onpointercancel = () => {
      if (!pts) return;
      if (pts.length === 2) pts.push(pts[0] + 1, pts[1]);
      flush(); clearInterval(timer); pts = null;
    };
  }

  GAME_UI.draw = {
    defaultOptions: () => ({ rounds: 1, seconds: 80, lang }),
    lobbyOptions(box, o, c, redraw) {
      box.innerHTML = `<label>${c.t("dw_rounds")}</label><div class="seg">${[1, 2, 3].map((n) => `<button data-r="${n}" class="${o.rounds === n ? "on" : ""}">${n}</button>`).join("")}</div>
        <label>${c.t("dw_seconds")}</label><div class="seg">${[60, 80, 100].map((n) => `<button data-s="${n}" class="${o.seconds === n ? "on" : ""}">${c.t("seconds", { a: n })}</button>`).join("")}</div>
        <label>${c.t("cn_lang") || "Language"}</label><div class="seg">${[["fa", "فارسی"], ["de", "Deutsch"], ["en", "English"]].map(([k, n]) => `<button data-l="${k}" class="${o.lang === k ? "on" : ""}">${n}</button>`).join("")}</div>`;
      box.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => { o.rounds = +b.dataset.r; redraw(); }));
      box.querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => { o.seconds = +b.dataset.s; redraw(); }));
      box.querySelectorAll("[data-l]").forEach((b) => (b.onclick = () => { o.lang = b.dataset.l; redraw(); }));
    },

    onEvent(ev) {
      if (ev.type === "stroke") { drawStroke(ev); drawn++; }
      else if (ev.type === "clear") redrawAll([]);
      else if (ev.type === "redraw") redrawAll(ev.strokes);
    },

    render(area, s, c) {
      const { t, esc, nameOf, me } = c;
      const scoreList = () => [...s.players].sort((a, b) => s.scores[b] - s.scores[a]).map((p, i) =>
        `<li><span class="pname">${s.phase === "end" && i === 0 ? "🏆 " : ""}${p === s.drawer && s.phase !== "end" ? "🖌️ " : ""}${s.guessed.includes(p) ? "✅ " : ""}${esc(nameOf(p))}</span><b>${s.scores[p]}</b></li>`).join("");

      if (s.phase === "end") {
        key = null;
        area.innerHTML = `<div class="result">${t("dw_final")}</div><ul class="players">${scoreList()}</ul>` +
          (c.isHost ? `<div class="row" style="margin-top:12px"><button class="btn" data-a="again">${t("rematch")}</button></div>` : "");
        area.querySelector('[data-a="again"]')?.addEventListener("click", c.restart);
        return;
      }

      const newKey = s.turn + "|" + s.phase;
      if (key !== newKey) {
        key = newKey;
        let h = `<p class="center muted" style="margin:0">${t("dw_turn", { a: s.turn, b: s.turns })}</p><div id="dw-top"></div>
          <div class="timer-wrap"><div class="timer">⏱ <span data-ends="${s.endsAt}" data-total="${s.total}">${countdown(s.endsAt)}</span></div><div class="bar"><div></div></div></div>`;
        if (s.phase === "choose" && s.isDrawer) {
          h += `<p class="center">${t("dw_choose")}</p><div class="chips">${s.options.map((w, i) => `<button class="chip" data-w="${i}" style="font-size:18px">${esc(w)}</button>`).join("")}</div>`;
        } else if (s.phase === "choose") {
          h += `<p class="center">${esc(t("dw_chooses", { a: nameOf(s.drawer) }))}</p>`;
        } else {
          h += `<canvas class="dw-canvas"></canvas>`;
          if (s.isDrawer && s.phase === "draw") {
            h += `<div class="dw-tools">${COLORS.map((col) => `<span class="dw-col ${col === color ? "on" : ""}" data-c="${col}" style="background:${col}"></span>`).join("")}</div>
              <div class="dw-tools">${SIZES.map((sz) => `<span class="dw-size ${sz === size ? "on" : ""}" data-s="${sz}"><i style="width:${sz + 2}px;height:${sz + 2}px"></i></span>`).join("")}
              <button class="btn sec" data-a="undo" style="padding:4px 12px">${t("dw_undo")}</button>
              <button class="btn sec" data-a="clear" style="padding:4px 12px">${t("dw_clear")}</button>
              <button class="btn sec" data-a="skip" style="padding:4px 12px">${t("dw_skip")}</button></div>`;
          } else if (s.phase === "draw" && s.inGame) {
            h += `<form class="row" id="dw-form" style="margin-top:8px"><input id="dw-input" placeholder="${t("dw_guess")}" maxlength="40" autocomplete="off"><button class="btn" style="flex:0 0 auto">${t("dw_send")}</button></form>`;
          }
        }
        h += `<div class="dw-chat" id="dw-chat"></div><ul class="players" id="dw-scores" style="margin-top:8px"></ul>`;
        area.innerHTML = h;

        if (area.querySelector("canvas")) setupCanvas(area, s, c);
        area.querySelectorAll("[data-w]").forEach((b) => (b.onclick = () => c.act({ type: "choose", index: +b.dataset.w })));
        area.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => { color = b.dataset.c; area.querySelectorAll("[data-c]").forEach((x) => x.classList.toggle("on", x === b)); }));
        area.querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => { size = +b.dataset.s; area.querySelectorAll("[data-s]").forEach((x) => x.classList.toggle("on", x === b)); }));
        area.querySelector('[data-a="clear"]')?.addEventListener("click", () => { socket.emit("game:event", { type: "clear" }); redrawAll([]); });
        area.querySelector('[data-a="undo"]')?.addEventListener("click", () => socket.emit("game:event", { type: "undo" }));
        area.querySelector('[data-a="skip"]')?.addEventListener("click", () => c.act({ type: "skip" }));
        area.querySelector("#dw-form")?.addEventListener("submit", (e) => {
          e.preventDefault();
          const inp = area.querySelector("#dw-input");
          if (inp.value.trim()) c.act({ type: "guess", text: inp.value });
          inp.value = "";
        });
      } else if (canvas && s.strokes.length !== drawn && !s.isDrawer) {
        redrawAll(s.strokes);
      }

      // Teile, die sich oft ändern
      const top = area.querySelector("#dw-top");
      if (s.phase === "reveal") top.innerHTML = `<div class="big-role">${esc(t("dw_wordWas", { a: s.word }))}</div>`;
      else if (s.phase === "draw") {
        if (s.isDrawer) top.innerHTML = `<div class="big-role">${esc(t("dw_youDraw", { a: s.word }))}</div>`;
        else if (s.word) top.innerHTML = `<div class="big-role">${t("dw_youGuessed")}</div><p class="center">${esc(s.word)}</p>`;
        else top.innerHTML = `<p class="center" style="margin:0">${esc(t("dw_draws", { a: nameOf(s.drawer) }))}</p><div class="dw-hint">${esc(s.hint || "")}</div>`;
        if (s.word && !s.isDrawer) area.querySelector("#dw-form")?.remove();
      } else top.innerHTML = "";
      const chat = area.querySelector("#dw-chat");
      chat.innerHTML = s.chat.map((m) =>
        m.sys === "correct" ? `<div class="ok">${esc(t("dw_correct", { a: nameOf(m.pid) }))}</div>`
        : m.sys === "word" ? `<div class="ok">${esc(t("dw_wordWas", { a: m.word }))}</div>`
        : `<div><b>${esc(nameOf(m.pid))}:</b> ${esc(m.text)}</div>`).join("");
      chat.scrollTop = chat.scrollHeight;
      chat.classList.toggle("hidden", !s.chat.length);
      area.querySelector("#dw-scores").innerHTML = scoreList();
    },
  };
})();
