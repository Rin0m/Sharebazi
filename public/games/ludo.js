// ───── Mensch ärgere dich nicht / منچ ─────
Object.assign(I18N.fa, { ld_seats: "تعداد بازیکن‌ها (با کامپیوتر)", ld_roll: "🎲 تاس بنداز", ld_pick: "یک مهره رو انتخاب کن", ld_noMove: "حرکتی نداری", ld_captured: "زد! 💥", ld_color_red: "قرمز", ld_color_green: "سبز", ld_color_yellow: "زرد", ld_color_blue: "آبی" });
Object.assign(I18N.de, { ld_seats: "Spieler (mit Computer)", ld_roll: "🎲 Würfeln", ld_pick: "Wähle eine Figur", ld_noMove: "Kein Zug möglich", ld_captured: "Geschlagen! 💥", ld_color_red: "Rot", ld_color_green: "Grün", ld_color_yellow: "Gelb", ld_color_blue: "Blau" });
Object.assign(I18N.en, { ld_seats: "Players (with computer)", ld_roll: "🎲 Roll", ld_pick: "Pick a token", ld_noMove: "No move possible", ld_captured: "Captured! 💥", ld_color_red: "Red", ld_color_green: "Green", ld_color_yellow: "Yellow", ld_color_blue: "Blue" });

(() => {
  const COL = ["red", "green", "yellow", "blue"];
  const HEX = { red: "#d63a2f", green: "#2e9b4f", yellow: "#e8b51e", blue: "#2f6fd1" };
  const PATH = [[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
  const HOME = [
    [[7,1],[7,2],[7,3],[7,4],[7,5]], [[1,7],[2,7],[3,7],[4,7],[5,7]],
    [[7,13],[7,12],[7,11],[7,10],[7,9]], [[13,7],[12,7],[11,7],[10,7],[9,7]],
  ];
  const YARD = [[[1.5,1.5],[1.5,3.5],[3.5,1.5],[3.5,3.5]], [[1.5,10.5],[1.5,12.5],[3.5,10.5],[3.5,12.5]],
                [[10.5,10.5],[10.5,12.5],[12.5,10.5],[12.5,12.5]], [[10.5,1.5],[10.5,3.5],[12.5,1.5],[12.5,3.5]]];
  const FIN = [[6.6,6.2],[6.2,7.4],[7.4,7.8],[7.8,6.6]];
  const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
  const DICE = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

  const css = `
    .ld-board { position:relative; width:100%; aspect-ratio:1; background:#fffdf7; border:4px solid var(--dark); border-radius:4px; direction:ltr; }
    .ld-cell { position:absolute; width:calc(100%/15); height:calc(100%/15); border:1px solid #d8c9a6; box-sizing:border-box; }
    .ld-yard { position:absolute; width:calc(100%*6/15); height:calc(100%*6/15); box-sizing:border-box; border:3px solid var(--dark); }
    .ld-yard::after { content:""; position:absolute; inset:16%; background:#fffdf7; border-radius:12px; }
    .ld-center { position:absolute; left:40%; top:40%; width:20%; height:20%;
      background:conic-gradient(from -45deg, ${HEX.green} 0 25%, ${HEX.yellow} 0 50%, ${HEX.blue} 0 75%, ${HEX.red} 0 100%); }
    .ld-tok { position:absolute; width:calc(100%/15*0.8); height:calc(100%/15*0.8); margin:calc(100%/15*0.1); border-radius:50%;
      border:2px solid #fff; box-shadow:0 1px 3px #0008; z-index:2; transition:left .25s, top .25s; display:grid; place-items:center; color:#fff; font-size:10px; font-weight:bold; }
    .ld-tok.can { cursor:pointer; outline:3px solid var(--dark); animation:ldpulse 1s infinite; z-index:3; }
    @keyframes ldpulse { 50% { transform:scale(1.15); } }
    .ld-star::after { content:"★"; position:absolute; inset:0; display:grid; place-items:center; color:#b9a06a; font-size:12px; }
    .ld-die { font-size:64px; line-height:1; text-align:center; }`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

  const pct = (v) => (v * 100) / 15 + "%";

  GAME_UI.ludo = {
    defaultOptions: () => ({ seats: 4 }),
    lobbyOptions(box, o, c, redraw) {
      box.innerHTML = `<label>${c.t("ld_seats")}</label><div class="seg">${[2, 3, 4].map((n) => `<button data-n="${n}" class="${o.seats === n ? "on" : ""}">${n}</button>`).join("")}</div>`;
      box.querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => { o.seats = +b.dataset.n; redraw(); }));
    },

    render(area, s, c) {
      const { t, esc, nameOf } = c;
      let h = `<div class="ld-board">`;
      // Höfe
      [[0, 0], [0, 9], [9, 9], [9, 0]].forEach(([r, col], i) =>
        (h += `<div class="ld-yard" style="top:${pct(r)};left:${pct(col)};background:${HEX[COL[i]]}"></div>`));
      // Laufbahn
      PATH.forEach(([r, col], i) => {
        const startOf = [0, 13, 26, 39].indexOf(i);
        const bg = startOf >= 0 ? HEX[COL[startOf]] : "";
        h += `<div class="ld-cell ${SAFE.includes(i) && startOf < 0 ? "ld-star" : ""}" style="top:${pct(r)};left:${pct(col)};${bg ? "background:" + bg : ""}"></div>`;
      });
      HOME.forEach((cells, ci) => cells.forEach(([r, col]) => (h += `<div class="ld-cell" style="top:${pct(r)};left:${pct(col)};background:${HEX[COL[ci]]}88"></div>`)));
      h += `<div class="ld-center"></div>`;

      // Figuren
      s.seats.forEach((seat, si) => {
        const ci = seat.color;
        s.tokens[si].forEach((p, ti) => {
          let pos;
          if (p === -1) pos = YARD[ci][ti];
          else if (p <= 50) pos = PATH[(p + ci * 13) % 52];
          else if (p <= 55) pos = HOME[ci][p - 51];
          else pos = FIN[ci];
          const can = si === s.mySeat && s.movable.includes(ti);
          // leichte Versetzung, wenn mehrere auf einem Feld
          const same = s.tokens[si].slice(0, ti).filter((q) => q === p && p !== -1).length;
          h += `<div class="ld-tok ${can ? "can" : ""}" data-t="${ti}" style="top:calc(${pct(pos[0])} - ${same * 3}px);left:calc(${pct(pos[1])} + ${same * 3}px);background:${HEX[COL[ci]]}"></div>`;
        });
      });
      h += `</div>`;

      // Status
      const cur = s.seats[s.turn];
      if (s.winner != null) {
        const w = s.seats[s.winner];
        h += `<div class="result">${s.winner === s.mySeat ? t("youWon") : esc(nameOf(w.id) + " " + t("wins"))}</div>`;
        if (c.isHost) h += `<div class="row"><button class="btn" data-a="again">${t("rematch")}</button></div>`;
      } else {
        h += `<div class="row" style="margin-top:10px;align-items:center">
          <div class="ld-die" style="color:${HEX[COL[cur.color]]}">${s.die ? DICE[s.die] : "🎲"}</div>
          <div style="flex:2"><div class="pbar turn" style="color:${HEX[COL[cur.color]]}">${esc(nameOf(cur.id))}</div>
          <div class="muted">${s.lastMove?.captured ? t("ld_captured") : ""}</div></div></div>`;
        if (s.turn === s.mySeat) {
          if (s.phase === "roll") h += `<div class="row"><button class="btn" data-a="roll">${t("ld_roll")}</button></div>`;
          else h += `<p class="center"><b>${t("ld_pick")}</b></p>`;
        } else if (s.mySeat < 0) h += `<p class="center muted">${t("spectating")}</p>`;
      }
      h += `<div class="chips" style="margin-top:10px">${s.seats.map((x) => `<span class="chip" style="border-color:${HEX[COL[x.color]]}">${esc(nameOf(x.id))} · ${s.tokens[s.seats.indexOf(x)].filter((p) => p === 56).length}/4</span>`).join("")}</div>`;
      area.innerHTML = h;

      area.querySelector('[data-a="roll"]')?.addEventListener("click", () => { c.haptic("medium"); c.act({ type: "roll" }); });
      area.querySelector('[data-a="again"]')?.addEventListener("click", c.restart);
      area.querySelectorAll(".ld-tok.can").forEach((el) => (el.onclick = () => { c.haptic(); c.act({ type: "move", token: +el.dataset.t }); }));
    },
  };
})();
