// ───── Stadt-Land-Fluss / اسم فامیل ─────
Object.assign(I18N.fa, {
  ef_time: "زمان هر دور (ثانیه)", ef_cats: "دسته‌ها (هر خط یا با ویرگول)", ef_letters: "حروف (با فاصله)", ef_stop: "تموم! ✋",
  ef_stopHint: "وقتی همه خونه‌ها رو پر کنی، می‌تونی «تموم» رو بزنی.", ef_fillAll: "اول همه خونه‌ها رو پر کن.", ef_collecting: "در حال جمع‌کردن جواب‌ها…",
  ef_results: "نتایج", ef_lgUnique: "تکی: ۱۰", ef_lgShared: "تکراری: ۵", ef_lgBad: "غلط / خالی: ۰", ef_reviewHost: "روی هر جواب بزن تا درست/غلط بشه.",
  ef_reviewGuest: "میزبان جواب‌ها رو بررسی می‌کنه…", ef_confirm: "تأیید ✓", ef_stoppedBy: "{a} زد تموم!", ef_timeUp: "وقت تموم شد!", ef_total: "مجموع", ef_thisRound: "این دور",
});
Object.assign(I18N.de, {
  ef_time: "Zeit pro Runde (Sekunden)", ef_cats: "Kategorien (je Zeile oder mit Komma)", ef_letters: "Buchstaben (mit Leerzeichen)", ef_stop: "Stopp! ✋",
  ef_stopHint: "Wenn alle Felder ausgefüllt sind, kannst du „Stopp“ drücken.", ef_fillAll: "Fülle zuerst alle Felder aus.", ef_collecting: "Antworten werden eingesammelt…",
  ef_results: "Ergebnis", ef_lgUnique: "Einzeln: 10", ef_lgShared: "Doppelt: 5", ef_lgBad: "Falsch / leer: 0", ef_reviewHost: "Tippe auf eine Antwort, um sie gültig/ungültig zu machen.",
  ef_reviewGuest: "Der Gastgeber prüft die Antworten…", ef_confirm: "Bestätigen ✓", ef_stoppedBy: "{a} hat Stopp gerufen!", ef_timeUp: "Zeit ist um!", ef_total: "Gesamt", ef_thisRound: "Diese Runde",
});
Object.assign(I18N.en, {
  ef_time: "Time per round (seconds)", ef_cats: "Categories (one per line or comma-separated)", ef_letters: "Letters (space-separated)", ef_stop: "Stop! ✋",
  ef_stopHint: "Once every field is filled, you can press Stop.", ef_fillAll: "Fill in every field first.", ef_collecting: "Collecting answers…",
  ef_results: "Results", ef_lgUnique: "Unique: 10", ef_lgShared: "Shared: 5", ef_lgBad: "Wrong / empty: 0", ef_reviewHost: "Tap an answer to mark it valid/invalid.",
  ef_reviewGuest: "The host is reviewing the answers…", ef_confirm: "Confirm ✓", ef_stoppedBy: "{a} called stop!", ef_timeUp: "Time's up!", ef_total: "Total", ef_thisRound: "This round",
});

(() => {
  const DEFAULTS = {
    fa: { categories: "اسم\nفامیل\nشهر\nکشور\nغذا\nحیوان\nرنگ\nاشیا", letters: "ا ب پ ت ج چ ح خ د ر ز س ش ص ع ف ق ک گ ل م ن و ه ی" },
    de: { categories: "Name\nStadt\nLand\nFluss\nTier\nEssen\nBeruf", letters: "A B C D E F G H I K L M N O P R S T U V W Z" },
    en: { categories: "Name\nCity\nCountry\nAnimal\nFood\nJob\nThing", letters: "A B C D E F G H I J K L M N O P R S T U V W" },
  };
  const css = `
    .ef-letter { width:170px; height:170px; margin:0 auto; display:flex; align-items:center; justify-content:center; font-size:70px; font-weight:bold;
                 color:var(--accent); background:var(--medal-big) center/contain no-repeat; line-height:1; padding-bottom:6px; }
    .ef-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:10px; }
    .ef-table { width:100%; border-collapse:collapse; font-size:14px; }
    .ef-table th, .ef-table td { border:1px solid var(--line); padding:6px; text-align:center; }
    .ef-table th { background:var(--dark); color:var(--cream); }
    .ef-table td.ok { background:var(--ok); } .ef-table td.shared { background:var(--shared); }
    .ef-table td.empty, .ef-table td.wrongLetter, .ef-table td.rejected { background:var(--bad); color:#7a1f16; }
    .ef-table td.rejected .w, .ef-table td.wrongLetter .w { text-decoration:line-through; }
    .ef-table td.click { cursor:pointer; }
    .ef-table td .p { display:block; font-size:12px; color:var(--muted); }
    .ef-scroll { overflow-x:auto; }
    .legend span { display:inline-block; padding:2px 8px; border-radius:4px; margin:2px; font-size:13px; border:1px solid var(--line); }`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

  let sendTimer = null, lastSent = "", myAnswers = {}, curRound = -1;

  function collect(area) {
    area.querySelectorAll("[data-ci]").forEach((inp) => (myAnswers[inp.dataset.ci] = inp.value));
    return myAnswers;
  }
  function send(c, area, force) {
    const a = collect(area);
    const json = JSON.stringify(a);
    if (!force && json === lastSent) return;
    lastSent = json;
    c.act({ type: "answers", answers: a });
  }

  GAME_UI.esmfamil = {
    defaultOptions: () => ({ time: 60, categories: DEFAULTS[lang].categories, letters: DEFAULTS[lang].letters }),
    lobbyOptions(box, o, c) {
      box.innerHTML = `<label>${c.t("ef_time")}</label><input type="number" min="10" max="600" step="5" data-k="time" value="${o.time}">
        <label>${c.t("ef_cats")}</label><textarea data-k="categories" style="min-height:90px">${c.esc(o.categories)}</textarea>
        <label>${c.t("ef_letters")}</label><input data-k="letters" value="${c.esc(o.letters)}">`;
      box.querySelectorAll("[data-k]").forEach((el) => (el.oninput = () => (o[el.dataset.k] = el.value)));
    },

    render(area, s, c) {
      const { t, esc, nameOf, me } = c;
      const isHost = me.id === s.host;

      if (s.phase === "playing" && s.inGame) {
        // Eingabefelder nicht neu zeichnen, sonst geht Getipptes verloren
        if (curRound !== s.round || !area.querySelector(".ef-grid")) {
          curRound = s.round; myAnswers = {}; lastSent = "";
          area.innerHTML = `<div class="ef-letter">${esc(s.letter)}</div>
            <div class="timer-wrap"><div class="timer">⏱ <span data-ends="${s.endsAt}" data-total="${s.total}">${countdown(s.endsAt)}</span></div><div class="bar"><div></div></div></div>
            <div class="ef-grid">${s.categories.map((cat, i) => `<div><label>${esc(cat)}</label><input data-ci="${i}" maxlength="40" autocomplete="off"></div>`).join("")}</div>
            <div class="row" style="margin-top:16px"><button class="btn danger" data-a="stop">${t("ef_stop")}</button></div>
            <p class="muted" data-progress></p>`;
          area.querySelectorAll("[data-ci]").forEach((inp) => (inp.oninput = () => {
            clearTimeout(sendTimer);
            sendTimer = setTimeout(() => send(c, area), 500);
          }));
          area.querySelector('[data-a="stop"]').onclick = () => c.act({ type: "stop", answers: collect(area) }, (r) => !r?.error && c.haptic("heavy"));
        }
        area.querySelector("[data-progress]").textContent =
          t("ef_stopHint") + " · " + s.players.map((p) => `${nameOf(p)}: ${s.filled[p]}/${s.categories.length}`).join(" · ");
        return;
      }

      if (s.phase === "collecting") {
        if (area.querySelector("[data-ci]")) send(c, area, true); // letzte Version schicken
        area.innerHTML = `<div class="ef-letter">${esc(s.letter)}</div><p class="center">${t("ef_collecting")}</p>
          <p class="center"><b>${s.stoppedBy ? esc(t("ef_stoppedBy", { a: nameOf(s.stoppedBy) })) : t("ef_timeUp")}</b></p>`;
        return;
      }

      if (s.phase === "playing") { // Zuschauer
        area.innerHTML = `<div class="ef-letter">${esc(s.letter)}</div><p class="center">${t("spectating")}</p>
          <div class="timer"><span data-ends="${s.endsAt}">${countdown(s.endsAt)}</span></div>`;
        return;
      }

      curRound = -1;
      const r = s.review;
      let h = `<h2>${t("ef_results")} – ${esc(s.letter)} <span class="muted">(${t("round")} ${s.round})</span></h2>`;
      if (s.phase === "review") {
        h += `<p class="muted">${s.stoppedBy ? esc(t("ef_stoppedBy", { a: nameOf(s.stoppedBy) })) : t("ef_timeUp")}</p>
          <div class="legend"><span style="background:var(--ok)">${t("ef_lgUnique")}</span><span style="background:var(--shared)">${t("ef_lgShared")}</span><span style="background:var(--bad)">${t("ef_lgBad")}</span></div>
          <p class="muted">${isHost ? t("ef_reviewHost") : t("ef_reviewGuest")}</p>`;
        h += `<div class="ef-scroll"><table class="ef-table"><tr><th></th>${s.categories.map((x) => `<th>${esc(x)}</th>`).join("")}<th>${t("ef_thisRound")}</th></tr>` +
          s.players.map((p) => `<tr><th>${esc(nameOf(p))}</th>${s.categories.map((_, ci) => {
            const cell = r.cells[p][ci];
            return `<td class="${cell.status} ${isHost ? "click" : ""}" data-p="${esc(p)}" data-ci="${ci}"><span class="w">${esc(cell.word || "–")}</span><span class="p">${cell.points}</span></td>`;
          }).join("")}<td><b>${r.roundPoints[p]}</b></td></tr>`).join("") + `</table></div>`;
        if (isHost) h += `<div class="row" style="margin-top:14px"><button class="btn" data-a="confirm">${t("ef_confirm")}</button></div>`;
      } else {
        const order = [...s.players].sort((a, b) => s.scores[b] - s.scores[a]);
        h += `<table class="ef-table"><tr><th></th><th>${t("ef_thisRound")}</th><th>${t("ef_total")}</th></tr>` +
          order.map((p, i) => `<tr><th>${i === 0 ? "🏆 " : ""}${esc(nameOf(p))}</th><td>+${r.roundPoints[p]}</td><td><b>${s.scores[p]}</b></td></tr>`).join("") + `</table>`;
        if (isHost) h += `<div class="row" style="margin-top:14px"><button class="btn" data-a="next">${t("nextRound")}</button></div>`;
        else h += `<p class="center muted">${t("waitHost")}</p>`;
      }
      area.innerHTML = h;
      if (isHost) area.querySelectorAll("td.click").forEach((td) => (td.onclick = () => c.act({ type: "toggle", pid: td.dataset.p, ci: +td.dataset.ci })));
      area.querySelector('[data-a="confirm"]')?.addEventListener("click", () => c.act({ type: "confirm" }));
      area.querySelector('[data-a="next"]')?.addEventListener("click", () => c.act({ type: "next" }));
    },
  };
})();
