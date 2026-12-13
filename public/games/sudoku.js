// ───── Sudoku / سودوکو ─────
Object.assign(I18N.fa, {
  sd_diff: "سطح سختی", sd_easy: "آسان", sd_medium: "متوسط", sd_hard: "سخت",
  sd_time: "زمان حل", sd_noTime: "بدون زمان", sd_min: "{a} دقیقه",
  sd_mistakes: "خطا: {a}", sd_progress: "{a}/81 خانه", sd_hint: "راهنما", sd_erase: "پاک", sd_notes: "یادداشت",
  sd_solved: "🎉 سودوکو حل شد!", sd_giveup: "انصراف", sd_lost: "بازی تمام شد",
});
Object.assign(I18N.de, {
  sd_diff: "Schwierigkeit", sd_easy: "Leicht", sd_medium: "Mittel", sd_hard: "Schwer",
  sd_time: "Zeitlimit", sd_noTime: "Ohne Limit", sd_min: "{a} Min.",
  sd_mistakes: "Fehler: {a}", sd_progress: "{a}/81 Felder", sd_hint: "Tipp", sd_erase: "Löschen", sd_notes: "Notizen",
  sd_solved: "🎉 Sudoku gelöst!", sd_giveup: "Aufgeben", sd_lost: "Spiel beendet",
});
Object.assign(I18N.en, {
  sd_diff: "Difficulty", sd_easy: "Easy", sd_medium: "Medium", sd_hard: "Hard",
  sd_time: "Time limit", sd_noTime: "No limit", sd_min: "{a} min",
  sd_mistakes: "Mistakes: {a}", sd_progress: "{a}/81 cells", sd_hint: "Hint", sd_erase: "Erase", sd_notes: "Notes",
  sd_solved: "🎉 Sudoku solved!", sd_giveup: "Give up", sd_lost: "Game ended",
});

(() => {
  const css = `
    .sd-top { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px; font-size:13px; }
    .sd-board { display:grid; grid-template-columns:repeat(9, 1fr); width:100%; max-width:420px; margin:0 auto; aspect-ratio:1; direction:ltr;
                border:3px solid var(--accent); border-radius:8px; overflow:hidden; background:var(--surface-2, #1b2832); }
    .sd-cell { position:relative; display:grid; place-items:center; border:1px solid var(--border, #334); font-size:min(5.2vw, 22px); font-weight:bold;
               cursor:pointer; user-select:none; color:var(--ink); background:var(--surface, #132028); padding:0; }
    .sd-cell.r3 { border-inline-end:2.5px solid var(--accent); }
    .sd-cell.b3 { border-bottom:2.5px solid var(--accent); }
    .sd-cell.given { color:var(--muted); background:color-mix(in srgb, var(--ink) 6%, var(--surface, #132028)); cursor:default; }
    .sd-cell.hl { background:color-mix(in srgb, var(--accent) 12%, var(--surface, #132028)); }
    .sd-cell.same { background:color-mix(in srgb, var(--accent) 22%, var(--surface, #132028)); }
    .sd-cell.sel { outline:2.5px solid var(--accent); outline-offset:-2.5px; background:color-mix(in srgb, var(--accent) 28%, var(--surface, #132028)); z-index:2; }
    .sd-cell.bad { color:#ef5350; background:rgba(239,83,80,.15); }
    .sd-notes { display:grid; grid-template-columns:repeat(3,1fr); width:100%; height:100%; font-size:8px; line-height:1; color:var(--muted); padding:2px; place-items:center; }
    .sd-pad { display:grid; grid-template-columns:repeat(5, 1fr); gap:6px; max-width:420px; margin:12px auto 0; direction:ltr; }
    .sd-pad button { font:inherit; font-size:18px; font-weight:bold; padding:10px 4px; border-radius:10px; border:1.5px solid var(--border, #334);
                     background:var(--surface-2, #1b2832); color:var(--ink); cursor:pointer; }
    .sd-pad button.on { background:var(--accent); color:var(--on-accent, #0a1b18); border-color:var(--accent); }
    .sd-pad button.act { font-size:13px; }
  `;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

  let selected = null;
  let noteMode = false;
  let notes = {}; // index -> Set(1..9)

  GAME_UI.sudoku = {
    defaultOptions: () => ({ difficulty: "medium", timeLimit: 600 }),
    lobbyOptions(box, o, c, redraw) {
      box.innerHTML = `<label>${c.t("sd_diff")}</label><div class="seg">${["easy", "medium", "hard"].map((d) =>
        `<button data-d="${d}" class="${o.difficulty === d ? "on" : ""}">${c.t("sd_" + d)}</button>`).join("")}</div>
        <label>${c.t("sd_time")}</label><div class="seg">${[[0, c.t("sd_noTime")], [300, c.t("sd_min", { a: 5 })], [600, c.t("sd_min", { a: 10 })], [900, c.t("sd_min", { a: 15 })]].map(([k, n]) =>
        `<button data-ts="${k}" class="${o.timeLimit === k ? "on" : ""}">${n}</button>`).join("")}</div>`;
      box.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => { o.difficulty = b.dataset.d; redraw(); }));
      box.querySelectorAll("[data-ts]").forEach((b) => (b.onclick = () => { o.timeLimit = +b.dataset.ts; redraw(); }));
    },

    render(area, s, c) {
      const { t, esc, nameOf, me } = c;
      if (s.result) notes = {};
      const selVal = selected != null ? s.board[selected] : 0;
      const selR = selected != null ? Math.floor(selected / 9) : -1;
      const selC = selected != null ? selected % 9 : -1;

      let h = `<div class="sd-top">
        <span class="tag">${t("sd_" + s.difficulty)}</span>
        <span>${t("sd_mistakes", { a: s.mistakes[me.id] ?? s.mistakes[s.players[0]] ?? 0 })}</span>
        ${s.endsAt && !s.result ? `<span class="timer" style="font-size:16px;margin:0">⏱ <span data-ends="${s.endsAt}">${countdown(s.endsAt)}</span></span>` : ""}
      </div>`;

      if (s.result) {
        const msg = s.result.winner
          ? (s.result.winner === me.id ? t("youWon") : esc(nameOf(s.result.winner)) + " " + t("wins"))
          : t("sd_lost");
        h += `<div class="result">${msg}</div>`;
      }

      h += `<div class="sd-board">` + s.board.map((v, i) => {
        const r = Math.floor(i / 9), col = i % 9;
        const given = s.puzzle[i] !== 0;
        const bad = s.conflicts[i];
        const isSel = i === selected;
        const isHl = selected != null && !isSel && (r === selR || col === selC || (Math.floor(r / 3) === Math.floor(selR / 3) && Math.floor(col / 3) === Math.floor(selC / 3)));
        const isSame = selVal > 0 && v === selVal && !isSel;
        const cls = ["sd-cell", given ? "given" : "", bad ? "bad" : "", isSel ? "sel" : "", isHl ? "hl" : "", isSame ? "same" : "", col % 3 === 2 && col < 8 ? "r3" : "", r % 3 === 2 && r < 8 ? "b3" : ""].filter(Boolean).join(" ");
        let inner = v ? v : "";
        if (!v && notes[i]?.size) {
          inner = `<div class="sd-notes">${[1,2,3,4,5,6,7,8,9].map((n) => `<span>${notes[i].has(n) ? n : ""}</span>`).join("")}</div>`;
        }
        return `<button class="${cls}" data-i="${i}">${inner}</button>`;
      }).join("") + `</div>`;

      if (!s.result && s.inGame) {
        h += `<div class="sd-pad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-num="${n}">${n}</button>`).join("")}
          <button class="act" data-num="0">⌫ ${t("sd_erase")}</button>
          <button class="act ${noteMode ? "on" : ""}" data-act="notes">✎ ${t("sd_notes")}</button>
          <button class="act" data-act="hint">💡 ${t("sd_hint")}</button>
          <button class="act" data-act="giveup">🏳 ${t("sd_giveup")}</button>
        </div>`;
      } else if (!s.inGame && !s.result) {
        h += `<p class="center muted" style="margin-top:8px">${t("spectating")}</p>`;
      }

      if (s.players.length > 1) {
        h += `<ul class="players" style="margin-top:12px">` + [...s.players]
          .sort((a, b) => (s.doneCount[b] || 0) - (s.doneCount[a] || 0))
          .map((p) => `<li><span class="pname">${esc(nameOf(p))}</span><span class="muted">${t("sd_progress", { a: s.doneCount[p] })} · ${t("sd_mistakes", { a: s.mistakes[p] })}</span></li>`)
          .join("") + `</ul>`;
      }

      if (s.result && c.isHost) {
        h += `<div class="row" style="margin-top:12px"><button class="btn" data-a="again">${t("rematch")}</button></div>`;
      }

      area.innerHTML = h;

      area.querySelectorAll(".sd-cell").forEach((el) => (el.onclick = () => {
        selected = +el.dataset.i;
        c.haptic();
        c.rerender();
      }));

      area.querySelectorAll("[data-num]").forEach((b) => (b.onclick = () => {
        if (selected == null || s.puzzle[selected] !== 0) return;
        const n = +b.dataset.num;
        c.haptic();
        if (noteMode && n > 0) {
          notes[selected] ??= new Set();
          if (notes[selected].has(n)) notes[selected].delete(n);
          else notes[selected].add(n);
          return c.rerender();
        }
        delete notes[selected];
        c.act({ type: "set", index: selected, value: n });
      }));

      area.querySelector('[data-act="notes"]')?.addEventListener("click", () => { noteMode = !noteMode; c.rerender(); });
      area.querySelector('[data-act="hint"]')?.addEventListener("click", () => c.act({ type: "hint" }));
      area.querySelector('[data-act="giveup"]')?.addEventListener("click", () => c.confirmBox(t("resignConfirm"), (ok) => ok && c.act({ type: "giveup" })));
      area.querySelector('[data-a="again"]')?.addEventListener("click", c.restart);
    },
  };
})();
