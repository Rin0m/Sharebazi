// ───── Codebreaker / رمزشکن ─────
Object.assign(I18N.fa, {
  cb_len: "طول رمز", cb_attempts: "تعداد تلاش", cb_digits: "{a} رقم", cb_tries: "{a} تلاش",
  cb_hint: "● جای درست · ◐ رقم درست در جای غلط", cb_submit: "بررسی رمز", cb_clear: "پاک",
  cb_cracked: "🔓 رمز شکسته شد!", cb_failed: "🔒 تلاش‌ها تموم شد", cb_secretWas: "رمز درست: {a}",
  cb_attemptCount: "{a}/{b}", cb_giveup: "انصراف",
});
Object.assign(I18N.de, {
  cb_len: "Codelänge", cb_attempts: "Versuche", cb_digits: "{a} Ziffern", cb_tries: "{a} Versuche",
  cb_hint: "● Richtige Stelle · ◐ Richtige Ziffer, falsche Stelle", cb_submit: "Code prüfen", cb_clear: "Löschen",
  cb_cracked: "🔓 Code geknackt!", cb_failed: "🔒 Keine Versuche mehr", cb_secretWas: "Geheimer Code: {a}",
  cb_attemptCount: "{a}/{b}", cb_giveup: "Aufgeben",
});
Object.assign(I18N.en, {
  cb_len: "Code length", cb_attempts: "Max attempts", cb_digits: "{a} digits", cb_tries: "{a} tries",
  cb_hint: "● Exact match · ◐ Right digit, wrong spot", cb_submit: "Check code", cb_clear: "Clear",
  cb_cracked: "🔓 Code cracked!", cb_failed: "🔒 Out of attempts", cb_secretWas: "Secret code: {a}",
  cb_attemptCount: "{a}/{b}", cb_giveup: "Give up",
});

(() => {
  const DIG_COL = { 1: "#e74c3c", 2: "#f39c12", 3: "#2ecc71", 4: "#3498db", 5: "#9b59b6", 6: "#1abc9c" };
  const css = `
    .cb-slots { display:flex; gap:8px; justify-content:center; margin:10px 0; direction:ltr; }
    .cb-slot { width:46px; height:52px; border-radius:10px; border:2px solid var(--border, #334); background:var(--surface-2, #1b2832);
               display:grid; place-items:center; font-size:22px; font-weight:bold; color:#fff; cursor:pointer; }
    .cb-slot.empty { color:var(--muted); border-style:dashed; }
    .cb-pad { display:grid; grid-template-columns:repeat(6, 1fr); gap:6px; max-width:360px; margin:8px auto; direction:ltr; }
    .cb-pad button { height:44px; border-radius:10px; border:none; color:#fff; font-size:18px; font-weight:bold; cursor:pointer; box-shadow:0 2px 0 #0004; }
    .cb-rows { display:flex; flex-direction:column; gap:6px; margin-top:12px; }
    .cb-row { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 10px; border-radius:10px;
              background:var(--surface-2, #1b2832); border:1px solid var(--border, #334); direction:ltr; }
    .cb-pegs { display:flex; gap:5px; }
    .cb-peg { width:30px; height:30px; border-radius:8px; display:grid; place-items:center; color:#fff; font-weight:bold; font-size:14px; }
    .cb-fb { display:flex; gap:4px; align-items:center; font-size:14px; }
    .cb-dot { width:12px; height:12px; border-radius:50%; display:inline-block; }
    .cb-dot.exact { background:#2ecc71; }
    .cb-dot.partial { background:#f1c40f; }
    .cb-dot.miss { background:rgba(255,255,255,.15); }
  `;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

  let draft = [];

  GAME_UI.codebreaker = {
    defaultOptions: () => ({ length: 4, maxAttempts: 10 }),
    lobbyOptions(box, o, c, redraw) {
      box.innerHTML = `<label>${c.t("cb_len")}</label><div class="seg">${[4, 5].map((n) =>
        `<button data-l="${n}" class="${o.length === n ? "on" : ""}">${c.t("cb_digits", { a: n })}</button>`).join("")}</div>
        <label>${c.t("cb_attempts")}</label><div class="seg">${[8, 10, 12].map((n) =>
        `<button data-m="${n}" class="${o.maxAttempts === n ? "on" : ""}">${c.t("cb_tries", { a: n })}</button>`).join("")}</div>`;
      box.querySelectorAll("[data-l]").forEach((b) => (b.onclick = () => { o.length = +b.dataset.l; redraw(); }));
      box.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { o.maxAttempts = +b.dataset.m; redraw(); }));
    },

    render(area, s, c) {
      const { t, esc, nameOf, me } = c;
      if (draft.length > s.length || s.result) draft = [];
      let h = `<p class="center muted" style="margin:0 0 6px">${t("cb_hint")} · ${t("cb_attemptCount", { a: s.myAttempts.length, b: s.maxAttempts })}</p>`;

      if (s.result) {
        const msg = s.result.winner
          ? (s.result.winner === me.id ? t("cb_cracked") : esc(nameOf(s.result.winner)) + " " + t("wins"))
          : t("cb_failed");
        h += `<div class="result">${msg}</div>`;
        if (s.secret) {
          h += `<div class="cb-slots">${s.secret.map((d) => `<div class="cb-slot" style="background:${DIG_COL[d]}">${d}</div>`).join("")}</div>`;
        }
      } else if (s.inGame && s.myStatus === "playing") {
        h += `<div class="cb-slots">${Array.from({ length: s.length }, (_, i) => {
          const d = draft[i];
          return `<div class="cb-slot ${d ? "" : "empty"}" data-rm="${i}" style="${d ? `background:${DIG_COL[d]}` : ""}">${d || "?"}</div>`;
        }).join("")}</div>`;
        h += `<div class="cb-pad">${[1, 2, 3, 4, 5, 6].map((d) => `<button data-d="${d}" style="background:${DIG_COL[d]}">${d}</button>`).join("")}</div>`;
        h += `<div class="row" style="max-width:360px;margin:8px auto">
          <button class="btn sec" data-a="clear">${t("cb_clear")}</button>
          <button class="btn" data-a="submit" ${draft.length === s.length ? "" : "disabled"}>${t("cb_submit")}</button>
        </div>`;
      } else if (!s.inGame) {
        h += `<p class="center muted">${t("spectating")}</p>`;
      }

      if (s.myAttempts.length) {
        h += `<div class="cb-rows">${[...s.myAttempts].reverse().map((row, idx) => {
          const num = s.myAttempts.length - idx;
          const dots = [
            ...Array(row.exact).fill("exact"),
            ...Array(row.partial).fill("partial"),
            ...Array(Math.max(0, s.length - row.exact - row.partial)).fill("miss"),
          ];
          return `<div class="cb-row"><span class="muted">#${num}</span>
            <div class="cb-pegs">${row.code.map((d) => `<span class="cb-peg" style="background:${DIG_COL[d]}">${d}</span>`).join("")}</div>
            <div class="cb-fb">${dots.map((k) => `<i class="cb-dot ${k}"></i>`).join("")}</div></div>`;
        }).join("")}</div>`;
      }

      if (s.players.length > 1) {
        h += `<ul class="players" style="margin-top:12px">${s.players.map((p) => {
          const pr = s.progress[p];
          return `<li><span class="pname">${esc(nameOf(p))}</span><span class="muted">${pr.count}/${s.maxAttempts} · ${pr.bestExact}/${s.length} ●</span></li>`;
        }).join("")}</ul>`;
      }

      if (!s.result && s.inGame && s.myStatus === "playing") {
        h += `<div class="row" style="margin-top:10px"><button class="btn sec" data-a="giveup">🏳 ${t("cb_giveup")}</button></div>`;
      }
      if (s.result && c.isHost) {
        h += `<div class="row" style="margin-top:12px"><button class="btn" data-a="again">${t("rematch")}</button></div>`;
      }

      area.innerHTML = h;

      area.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => {
        if (draft.length >= s.length) return;
        draft.push(+b.dataset.d);
        c.haptic();
        c.rerender();
      }));
      area.querySelectorAll("[data-rm]").forEach((el) => (el.onclick = () => {
        const i = +el.dataset.rm;
        if (i < draft.length) { draft.splice(i, 1); c.rerender(); }
      }));
      area.querySelector('[data-a="clear"]')?.addEventListener("click", () => { draft = []; c.rerender(); });
      area.querySelector('[data-a="submit"]')?.addEventListener("click", () => {
        if (draft.length !== s.length) return;
        const code = [...draft];
        draft = [];
        c.act({ type: "guess", code });
      });
      area.querySelector('[data-a="giveup"]')?.addEventListener("click", () => c.confirmBox(t("resignConfirm"), (ok) => ok && c.act({ type: "giveup" })));
      area.querySelector('[data-a="again"]')?.addEventListener("click", c.restart);
    },
  };
})();
