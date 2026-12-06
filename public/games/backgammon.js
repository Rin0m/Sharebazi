// ───── Backgammon / تخته‌نرد ─────
Object.assign(I18N.fa, { bg_roll: "🎲 تاس بنداز", bg_noMove: "حرکتی ممکن نبود – نوبت رد شد", bg_off: "بیرون", bg_bar: "وسط", bg_pick: "یک مهره رو انتخاب کن", bg_pips: "فاصله تا خانه" });
Object.assign(I18N.de, { bg_roll: "🎲 Würfeln", bg_noMove: "Kein Zug möglich – Zug verfällt", bg_off: "Raus", bg_bar: "Bar", bg_pick: "Wähle einen Stein", bg_pips: "Augen bis zum Ziel" });
Object.assign(I18N.en, { bg_roll: "🎲 Roll", bg_noMove: "No move possible – turn passed", bg_off: "Off", bg_bar: "Bar", bg_pick: "Pick a checker", bg_pips: "Pip count" });

(() => {
  const DICE = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
  const css = `
    .bg-board { display:grid; grid-template-columns:repeat(6,1fr) 9% repeat(6,1fr) 9%; grid-template-rows:1fr 34px 1fr; width:100%; aspect-ratio:1.05;
                background:#7a4b2a; border:6px solid #4a2c17; border-radius:6px; direction:ltr; overflow:hidden; }
    .bg-pt { position:relative; display:flex; flex-direction:column; align-items:center; cursor:pointer; min-width:0; }
    .bg-pt.bottom { flex-direction:column-reverse; }
    .bg-pt::before { content:""; position:absolute; inset:0 4%; clip-path:polygon(0 0,100% 0,50% 92%); background:var(--tri); }
    .bg-pt.bottom::before { clip-path:polygon(50% 8%,100% 100%,0 100%); }
    .bg-pt.sel::before { filter:brightness(1.4); }
    .bg-pt.tgt::after { content:""; position:absolute; left:30%; right:30%; height:10%; border-radius:50%; background:#ffe36e; box-shadow:0 0 8px #ffe36e; }
    .bg-pt.top.tgt::after { bottom:4%; } .bg-pt.bottom.tgt::after { top:4%; }
    .bg-ck { position:relative; z-index:1; width:86%; aspect-ratio:1; border-radius:50%; margin:1px 0; box-shadow:inset 0 -3px 0 #0003, 0 1px 2px #0008;
             display:grid; place-items:center; font-size:11px; font-weight:bold; }
    .bg-ck.w { background:#f6ecd6; color:#5a3a1a; } .bg-ck.b { background:#2b1d14; color:#f6ecd6; border:1px solid #6b4a30; }
    .bg-bar { background:#4a2c17; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; cursor:pointer; }
    .bg-mid { grid-column:1 / -1; display:flex; align-items:center; justify-content:center; gap:12px; background:#5d3920; color:#f6ecd6; font-size:26px; }
    .bg-off { background:#3d2412; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#f6ecd6; font-size:12px; cursor:pointer; }
    .bg-off.tgt { box-shadow:inset 0 0 0 3px #ffe36e; }
    .bg-off b { font-size:16px; }`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

  let selected = null;

  GAME_UI.backgammon = {
    render(area, s, c) {
      const { t, esc, nameOf, me } = c;
      const flip = s.myColor === "b";
      // Reihen: oben 12..23, unten 11..0 (Sicht von Weiß); Schwarz sieht das Brett gedreht
      let top = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
      let bottom = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
      if (flip) { [top, bottom] = [[...bottom].reverse(), [...top].reverse()]; }

      const myTurn = s.myColor && s.turn === s.myColor && !s.winner;
      const fromSet = new Set(s.moves.map((m) => String(m.from)));
      if (selected !== null && !fromSet.has(String(selected))) selected = null;
      const targets = selected !== null ? s.moves.filter((m) => String(m.from) === String(selected)).map((m) => String(m.to)) : [];

      const point = (i, pos) => {
        const v = s.points[i];
        const n = Math.abs(v), col = v > 0 ? "w" : "b";
        const shown = Math.min(n, 5);
        let ck = "";
        for (let k = 0; k < shown; k++) ck += `<div class="bg-ck ${col}">${k === shown - 1 && n > 5 ? n : ""}</div>`;
        const tri = (i % 2 === 0) ? "#c9a46a" : "#9b1b1e";
        return `<div class="bg-pt ${pos} ${String(selected) === String(i) ? "sel" : ""} ${targets.includes(String(i)) ? "tgt" : ""}" data-p="${i}" style="--tri:${tri}">${ck}</div>`;
      };
      const bar = (col) => {
        let ck = "";
        for (let k = 0; k < Math.min(s.bar[col], 4); k++) ck += `<div class="bg-ck ${col}" style="width:70%">${k === 0 && s.bar[col] > 1 ? s.bar[col] : ""}</div>`;
        return ck;
      };
      const offCell = (col) => `<div class="bg-off ${targets.includes("off") && s.myColor === col ? "tgt" : ""}" data-off="${col}"><b>${s.off[col]}</b>${t("bg_off")}</div>`;
      const topCol = flip ? "w" : "b", botCol = flip ? "b" : "w";

      let h = `<div class="pbar ${s.turn === topCol && !s.winner ? "turn" : ""}"><span class="dot" style="background:${topCol === "w" ? "#f6ecd6" : "#2b1d14"}"></span>${esc(nameOf(topCol === "w" ? s.white : s.black))} · ${t("bg_pips")}: ${s.pips[topCol]}</div>`;
      h += `<div class="bg-board">`;
      top.forEach((i, k) => { if (k === 6) h += `<div class="bg-bar" data-bar="1">${bar(topCol)}</div>`; h += point(i, "top"); });
      h += offCell(topCol);
      h += `<div class="bg-mid">${(s.left?.length ? s.left : s.dice || []).map((d) => DICE[d]).join(" ")}</div>`;
      bottom.forEach((i, k) => { if (k === 6) h += `<div class="bg-bar" data-bar="1">${bar(botCol)}</div>`; h += point(i, "bottom"); });
      h += offCell(botCol);
      h += `</div>`;
      h += `<div class="pbar ${s.turn === botCol && !s.winner ? "turn" : ""}"><span class="dot" style="background:${botCol === "w" ? "#f6ecd6" : "#2b1d14"}"></span>${esc(nameOf(botCol === "w" ? s.white : s.black))}${s.myColor === botCol ? ` (${t("you")})` : ""} · ${t("bg_pips")}: ${s.pips[botCol]}</div>`;

      if (s.winner) {
        h += `<div class="result">${s.winner === me.id ? t("youWon") : s.myColor ? t("youLost") : esc(nameOf(s.winner) + " " + t("wins"))}</div>`;
        if (c.isHost) h += `<div class="row"><button class="btn" data-a="again">${t("rematch")}</button></div>`;
      } else if (myTurn) {
        if (s.phase === "roll") h += `<div class="row"><button class="btn" data-a="roll">${t("bg_roll")}</button></div>`;
        else h += `<p class="center"><b>${t("bg_pick")}</b></p>`;
      } else if (!s.myColor) h += `<p class="center muted">${t("spectating")}</p>`;
      else h += `<p class="center muted">${t("waitingFor")} ${esc(nameOf(s.turn === "w" ? s.white : s.black))}…</p>`;
      if (s.noMove && !s.winner) h += `<p class="center muted">${t("bg_noMove")}</p>`;
      if (s.myColor && !s.winner) h += `<div class="row" style="margin-top:8px"><button class="btn sec" data-a="resign">🏳 ${t("resign")}</button></div>`;
      area.innerHTML = h;

      const move = (to) => {
        const m = s.moves.find((x) => String(x.from) === String(selected) && String(x.to) === String(to));
        selected = null;
        if (m) c.act({ type: "move", from: m.from, to: m.to, d: m.d });
        else c.rerender();
      };
      area.querySelectorAll("[data-p]").forEach((el) => (el.onclick = () => {
        if (!myTurn || s.phase !== "move") return;
        const p = el.dataset.p;
        if (selected !== null && targets.includes(p)) return move(p);
        selected = fromSet.has(p) ? (String(selected) === p ? null : p) : null;
        c.haptic(); c.rerender();
      }));
      area.querySelectorAll("[data-bar]").forEach((el) => (el.onclick = () => {
        if (!myTurn || !fromSet.has("bar")) return;
        selected = selected === "bar" ? null : "bar"; c.rerender();
      }));
      area.querySelectorAll("[data-off]").forEach((el) => (el.onclick = () => { if (targets.includes("off")) move("off"); }));
      area.querySelector('[data-a="roll"]')?.addEventListener("click", () => { c.haptic("medium"); c.act({ type: "roll" }); });
      area.querySelector('[data-a="again"]')?.addEventListener("click", c.restart);
      area.querySelector('[data-a="resign"]')?.addEventListener("click", () => c.confirmBox(t("resignConfirm"), (ok) => ok && c.act({ type: "resign" })));
    },
  };
})();
