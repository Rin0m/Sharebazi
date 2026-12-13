// ───── Schach (Anzeige im Browser) ─────
Object.assign(I18N.fa, { check: "کیش!", stalemate: "پات – مساوی", byResign: "(تسلیم)" });
Object.assign(I18N.de, { check: "Schach!", stalemate: "Patt – Unentschieden", byResign: "(Aufgabe)" });
Object.assign(I18N.en, { check: "Check!", stalemate: "Stalemate – draw", byResign: "(resigned)" });

(() => {
  const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
  const VS = "︎"; // Text statt Emoji (iOS)
  let selected = null, promoPending = null, last = null, lastCtx = null;

  function parseFen(fen) {
    const board = {};
    fen.split(" ")[0].split("/").forEach((row, r) => {
      let f = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) { f += +ch; continue; }
        board["abcdefgh"[f] + (8 - r)] = { type: ch.toLowerCase(), color: ch === ch.toUpperCase() ? "w" : "b" };
        f++;
      }
    });
    return board;
  }

  function render(area, st, c) {
    last = st; lastCtx = c;
    const { t, esc, nameOf, me } = c;
    const board = parseFen(st.fen);
    const flip = st.myColor === "b";
    const files = flip ? "hgfedcba" : "abcdefgh";
    const ranks = flip ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
    const idOf = (col) => (col === "w" ? st.white : st.black);
    if (selected && !st.moves.some((m) => m.from === selected)) selected = null;
    const targets = selected ? st.moves.filter((m) => m.from === selected).map((m) => m.to) : [];
    const kingSq = st.inCheck ? Object.keys(board).find((k) => board[k].type === "k" && board[k].color === st.turn) : null;
    const bar = (col) =>
      `<div class="pbar ${!st.result && st.turn === col ? "turn" : ""}"><span class="dot" style="background:${col === "w" ? "#fffaf0" : "#151a2e"}"></span>${esc(nameOf(idOf(col)))}${st.myColor === col ? ` (${t("you")})` : ""}</div>`;

    let html = bar(flip ? "w" : "b") + `<div class="board">`;
    ranks.forEach((rank, ri) => {
      [...files].forEach((file, fi) => {
        const sq = file + rank;
        const pc = board[sq];
        const cls = ["sq", ("abcdefgh".indexOf(file) + rank) % 2 === 1 ? "l" : "d"];
        if (st.lastMove && (st.lastMove.from === sq || st.lastMove.to === sq)) cls.push("last");
        if (sq === selected) cls.push("sel");
        if (sq === kingSq) cls.push("check");
        if (targets.includes(sq)) cls.push("target", pc ? "cap" : "");
        html += `<div class="${cls.join(" ")}" data-sq="${sq}">`;
        if (fi === 0) html += `<span class="coord r">${rank}</span>`;
        if (ri === 7) html += `<span class="coord f">${file}</span>`;
        if (pc) html += `<span class="pc ${pc.color}">${GLYPH[pc.type]}${VS}</span>`;
        html += `</div>`;
      });
    });
    html += `</div>` + bar(flip ? "b" : "w");

    if (st.result) {
      let msg;
      if (!st.result.winner) msg = t(st.result.type === "stalemate" ? "stalemate" : "draw");
      else if (st.myColor) msg = st.result.winner === me.id ? t("youWon") : t("youLost");
      else msg = `${nameOf(st.result.winner)} ${t("wins")}`;
      if (st.result.type === "resign") msg += " " + t("byResign");
      html += `<div class="result">${esc(msg)}</div>`;
      if (c.isHost) html += `<div class="row"><button class="btn" data-a="rematch">${t("rematch")}</button></div>`;
    } else {
      let line;
      if (!st.myColor) line = t("spectating");
      else if (st.turn === st.myColor) line = (st.inCheck ? t("check") + " " : "") + t("yourTurn");
      else line = `${t("waitingFor")} ${nameOf(idOf(st.turn))}…`;
      html += `<div class="status-line">${esc(line)}</div>`;
    }
    if (promoPending) {
      html += `<div class="promo">${["q", "r", "b", "n"].map((p) => `<button data-promo="${p}"><span class="pc ${st.myColor}">${GLYPH[p]}${VS}</span></button>`).join("")}</div>`;
    }
    html += `<div class="history">${st.history.slice(-12).join(" · ")}</div>`;
    if (st.myColor && !st.result) html += `<div class="row" style="margin-top:10px"><button class="btn sec" data-a="resign">🏳 ${t("resign")}</button></div>`;
    area.innerHTML = html;

    area.querySelectorAll(".sq").forEach((el) => (el.onclick = () => onSquare(el.dataset.sq)));
    area.querySelectorAll("[data-promo]").forEach((b) => (b.onclick = () => {
      const mv = { ...promoPending, promotion: b.dataset.promo };
      promoPending = null;
      c.act({ type: "move", ...mv }, () => render(area, last, lastCtx));
    }));
    area.querySelector('[data-a="rematch"]')?.addEventListener("click", c.restart);
    area.querySelector('[data-a="resign"]')?.addEventListener("click", () =>
      c.confirmBox(t("resignConfirm"), (ok) => ok && c.act({ type: "resign" })));

    function onSquare(sq) {
      if (st.result || !st.moves.length) return;
      promoPending = null;
      if (selected) {
        const options = st.moves.filter((m) => m.from === selected && m.to === sq);
        if (options.length) {
          const mv = { from: selected, to: sq };
          selected = null;
          if (options.some((m) => m.promotion)) { promoPending = mv; return render(area, st, c); }
          return c.act({ type: "move", ...mv }, () => render(area, last, lastCtx));
        }
      }
      selected = st.moves.some((m) => m.from === sq) ? (selected === sq ? null : sq) : null;
      c.haptic();
      render(area, st, c);
    }
  }

  GAME_UI.chess = { render };
})();
