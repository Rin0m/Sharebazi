// ───── Spion / جاسوس ─────
Object.assign(I18N.fa, {
  spy_minutes: "زمان گفتگو", spy_min: "{a} دقیقه", spy_youAre: "تو جاسوسی! 🕵️", spy_location: "مکان:", spy_find: "مکان رو حدس بزن، ولی لو نرو!",
  spy_ask: "از هم سؤال بپرسید و جاسوس رو پیدا کنید.", spy_first: "اولین سؤال: {a}", spy_voteNow: "رأی‌گیری الان",
  spy_voteTitle: "به کی شک داری؟", spy_voted: "{a} از {b} رأی داده‌اند", spy_guessTitle: "حدس جاسوس: مکان کجاست؟",
  spy_caught: "جاسوس لو رفت! هنوز می‌تونه مکان رو حدس بزنه…", spy_was: "جاسوس: {a}", spy_place: "مکان: {a}",
  spy_win_spy: "🕵️ جاسوس برد!", spy_win_town: "🎉 بقیه بردن!", spy_guessed: "جاسوس گفت: {a}", spy_guessBtn: "حدس مکان",
});
Object.assign(I18N.de, {
  spy_minutes: "Gesprächszeit", spy_min: "{a} Min.", spy_youAre: "Du bist der Spion! 🕵️", spy_location: "Ort:", spy_find: "Errate den Ort, ohne aufzufliegen!",
  spy_ask: "Stellt euch Fragen und findet den Spion.", spy_first: "Erste Frage: {a}", spy_voteNow: "Jetzt abstimmen",
  spy_voteTitle: "Wen verdächtigst du?", spy_voted: "{a} von {b} haben abgestimmt", spy_guessTitle: "Spion rät: Wo sind wir?",
  spy_caught: "Spion erwischt! Er darf noch den Ort raten…", spy_was: "Spion war: {a}", spy_place: "Ort: {a}",
  spy_win_spy: "🕵️ Der Spion gewinnt!", spy_win_town: "🎉 Die anderen gewinnen!", spy_guessed: "Spion riet: {a}", spy_guessBtn: "Ort raten",
});
Object.assign(I18N.en, {
  spy_minutes: "Talk time", spy_min: "{a} min", spy_youAre: "You are the spy! 🕵️", spy_location: "Location:", spy_find: "Guess the location without getting caught!",
  spy_ask: "Ask each other questions and find the spy.", spy_first: "First question: {a}", spy_voteNow: "Vote now",
  spy_voteTitle: "Who do you suspect?", spy_voted: "{a} of {b} have voted", spy_guessTitle: "Spy's guess: where are we?",
  spy_caught: "Spy caught! They may still guess the location…", spy_was: "The spy was: {a}", spy_place: "Location: {a}",
  spy_win_spy: "🕵️ The spy wins!", spy_win_town: "🎉 The others win!", spy_guessed: "Spy guessed: {a}", spy_guessBtn: "Guess location",
});

GAME_UI.spy = {
  defaultOptions: () => ({ minutes: 5 }),
  lobbyOptions(box, o, c, redraw) {
    box.innerHTML = `<label>${c.t("spy_minutes")}</label><div class="seg">${[3, 5, 8].map((m) =>
      `<button data-m="${m}" class="${o.minutes === m ? "on" : ""}">${c.t("spy_min", { a: m })}</button>`).join("")}</div>`;
    box.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { o.minutes = +b.dataset.m; redraw(); }));
  },

  render(area, s, c) {
    const { t, esc, nameOf, me } = c;
    let h = "";
    if (s.phase === "end") {
      h += `<div class="result">${t(s.result.winner === "spy" ? "spy_win_spy" : "spy_win_town")}</div>`;
      h += `<p class="center">${esc(t("spy_was", { a: nameOf(s.spy) }))}<br>${esc(t("spy_place", { a: s.location }))}</p>`;
      if (s.guess) h += `<p class="center muted">${esc(t("spy_guessed", { a: s.guess }))}</p>`;
      if (c.isHost) h += `<div class="row"><button class="btn" data-a="again">${t("rematch")}</button></div>`;
    } else {
      // Rollenkarte
      h += `<div class="medal-big" style="font-size:44px">${s.isSpy ? "🕵️" : "📍"}</div>`;
      if (!s.inGame) h += `<p class="center">${t("spectating")}</p>`;
      else if (s.isSpy) h += `<div class="big-role">${t("spy_youAre")}</div><p class="center muted">${t("spy_find")}</p>`;
      else h += `<p class="center muted">${t("spy_location")}</p><div class="big-role">${esc(s.location)}</div>`;

      if (s.phase === "talk") {
        h += `<div class="timer-wrap"><div class="timer">⏱ <span data-ends="${s.endsAt}" data-total="${s.total}">${countdown(s.endsAt)}</span></div><div class="bar"><div></div></div></div>`;
        h += `<p class="center">${t("spy_ask")}<br><b>${esc(t("spy_first", { a: nameOf(s.first) }))}</b></p>`;
        if (s.inGame) h += `<div class="row"><button class="btn danger" data-a="vote">${t("spy_voteNow")}</button></div>`;
      }
      if (s.phase === "vote") {
        h += `<h2 class="center" style="margin-top:12px">${t("spy_voteTitle")}</h2><div class="chips">` +
          s.players.filter((p) => p !== me.id).map((p) =>
            `<button class="chip ${s.myVote === p ? "on" : ""}" data-v="${esc(p)}" ${s.inGame ? "" : "disabled"}>${esc(nameOf(p))}</button>`).join("") +
          `</div><p class="center muted">${t("spy_voted", { a: s.voted.length, b: s.players.length })}</p>`;
      }
      if (s.phase === "spyGuess") h += `<p class="center"><b>${t("spy_caught")}</b></p>`;
      // Spion darf raten
      if (s.isSpy) {
        h += `<details ${s.phase === "spyGuess" ? "open" : ""} style="margin-top:12px"><summary class="btn sec" style="display:block;text-align:center;list-style:none">${t("spy_guessBtn")}</summary>
          <div class="chips" style="margin-top:10px">${s.locations.map((l, i) => `<button class="chip" data-g="${i}">${esc(l)}</button>`).join("")}</div></details>`;
      } else if (s.inGame) {
        h += `<details style="margin-top:12px"><summary class="muted center" style="cursor:pointer">📋 ${t("spy_location")} …</summary>
          <div class="chips" style="margin-top:8px">${s.locations.map((l) => `<span class="chip">${esc(l)}</span>`).join("")}</div></details>`;
      }
    }
    area.innerHTML = h;
    area.querySelector('[data-a="vote"]')?.addEventListener("click", () => c.act({ type: "startVote" }));
    area.querySelector('[data-a="again"]')?.addEventListener("click", c.restart);
    area.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => { c.haptic(); c.act({ type: "vote", target: b.dataset.v }); }));
    area.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () =>
      c.confirmBox(b.textContent + " ?", (ok) => ok && c.act({ type: "guess", location: +b.dataset.g }))));
  },
};
