// ───── Mafia / مافیا ─────
Object.assign(I18N.fa, {
  mf_minutes: "زمان بحث روز", mf_min: "{a} دقیقه", mf_role_mafia: "مافیا 🔪", mf_role_doctor: "دکتر 💉", mf_role_detective: "کارآگاه 🔎", mf_role_citizen: "شهروند 🙂",
  mf_yourRole: "نقش تو:", mf_night: "🌙 شب {a}", mf_day: "☀️ روز {a}", mf_vote: "🗳 رأی‌گیری", mf_sleep: "چشم‌هات رو ببند… منتظر بقیه باش.",
  mf_kill: "کی رو می‌کشید؟", mf_save: "کی رو نجات می‌دی؟", mf_check: "کی رو بررسی می‌کنی؟", mf_isMafia: "{a} مافیاست! 🔪", mf_notMafia: "{a} مافیا نیست ✅",
  mf_killed: "دیشب {a} کشته شد. 💀", mf_nobody: "دیشب کسی کشته نشد. 🙏", mf_voteOut: "{a} با رأی بیرون رفت ({b}).", mf_noOut: "کسی بیرون نرفت.",
  mf_talk: "با هم صحبت کنید و مافیا رو پیدا کنید.", mf_startVote: "شروع رأی‌گیری", mf_whoOut: "کی بره بیرون؟", mf_skip: "رأی نمی‌دم",
  mf_dead: "تو مُردی 💀 – فقط تماشا کن، چیزی لو نده!", mf_win_town: "🎉 شهروندها بردن!", mf_win_mafia: "🔪 مافیا برد!", mf_teammates: "هم‌تیمی‌ها: {a}",
  mf_picked: "انتخاب شد ✓", mf_voted: "{a} رأی",
});
Object.assign(I18N.de, {
  mf_minutes: "Diskussionszeit am Tag", mf_min: "{a} Min.", mf_role_mafia: "Mafia 🔪", mf_role_doctor: "Arzt 💉", mf_role_detective: "Detektiv 🔎", mf_role_citizen: "Bürger 🙂",
  mf_yourRole: "Deine Rolle:", mf_night: "🌙 Nacht {a}", mf_day: "☀️ Tag {a}", mf_vote: "🗳 Abstimmung", mf_sleep: "Augen zu… warte auf die anderen.",
  mf_kill: "Wen tötet ihr?", mf_save: "Wen rettest du?", mf_check: "Wen überprüfst du?", mf_isMafia: "{a} ist Mafia! 🔪", mf_notMafia: "{a} ist keine Mafia ✅",
  mf_killed: "Heute Nacht wurde {a} getötet. 💀", mf_nobody: "Heute Nacht ist niemand gestorben. 🙏", mf_voteOut: "{a} wurde rausgewählt ({b}).", mf_noOut: "Niemand wurde rausgewählt.",
  mf_talk: "Diskutiert und findet die Mafia.", mf_startVote: "Abstimmung starten", mf_whoOut: "Wer soll raus?", mf_skip: "Enthaltung",
  mf_dead: "Du bist tot 💀 – nur zuschauen, nichts verraten!", mf_win_town: "🎉 Die Bürger gewinnen!", mf_win_mafia: "🔪 Die Mafia gewinnt!", mf_teammates: "Mitspieler: {a}",
  mf_picked: "gewählt ✓", mf_voted: "{a} Stimmen",
});
Object.assign(I18N.en, {
  mf_minutes: "Day discussion time", mf_min: "{a} min", mf_role_mafia: "Mafia 🔪", mf_role_doctor: "Doctor 💉", mf_role_detective: "Detective 🔎", mf_role_citizen: "Citizen 🙂",
  mf_yourRole: "Your role:", mf_night: "🌙 Night {a}", mf_day: "☀️ Day {a}", mf_vote: "🗳 Vote", mf_sleep: "Close your eyes… wait for the others.",
  mf_kill: "Who do you kill?", mf_save: "Who do you save?", mf_check: "Who do you investigate?", mf_isMafia: "{a} is Mafia! 🔪", mf_notMafia: "{a} is not Mafia ✅",
  mf_killed: "{a} was killed last night. 💀", mf_nobody: "Nobody died last night. 🙏", mf_voteOut: "{a} was voted out ({b}).", mf_noOut: "Nobody was voted out.",
  mf_talk: "Discuss and find the Mafia.", mf_startVote: "Start vote", mf_whoOut: "Who should leave?", mf_skip: "Abstain",
  mf_dead: "You're dead 💀 – just watch, don't reveal anything!", mf_win_town: "🎉 The citizens win!", mf_win_mafia: "🔪 The Mafia wins!", mf_teammates: "Teammates: {a}",
  mf_picked: "picked ✓", mf_voted: "{a} votes",
});

GAME_UI.mafia = {
  defaultOptions: () => ({ minutes: 3 }),
  lobbyOptions(box, o, c, redraw) {
    box.innerHTML = `<label>${c.t("mf_minutes")}</label><div class="seg">${[2, 3, 5].map((m) =>
      `<button data-m="${m}" class="${o.minutes === m ? "on" : ""}">${c.t("mf_min", { a: m })}</button>`).join("")}</div>`;
    box.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { o.minutes = +b.dataset.m; redraw(); }));
  },

  render(area, s, c) {
    const { t, esc, nameOf, me } = c;
    const roleName = (r) => t("mf_role_" + r);
    const alive = s.players.filter((p) => s.alive[p]);
    let h = "";

    if (s.phase === "end") {
      h += `<div class="result">${t(s.result.winner === "town" ? "mf_win_town" : "mf_win_mafia")}</div>`;
    } else {
      const title = s.phase === "night" ? t("mf_night", { a: s.day }) : s.phase === "day" ? t("mf_day", { a: s.day }) : t("mf_vote");
      h += `<div class="status-line" style="font-size:20px">${title}</div>`;
      h += `<div class="timer-wrap"><div class="timer">⏱ <span data-ends="${s.endsAt}" data-total="${s.total}">${countdown(s.endsAt)}</span></div><div class="bar"><div></div></div></div>`;
    }

    // Rolle
    if (s.myRole) {
      h += `<p class="center muted" style="margin:0">${t("mf_yourRole")}</p><div class="big-role">${roleName(s.myRole)}</div>`;
      if (s.myRole === "mafia") {
        const mates = s.players.filter((p) => p !== me.id && s.roles[p] === "mafia").map(nameOf);
        if (mates.length) h += `<p class="center muted">${esc(t("mf_teammates", { a: mates.join("، ") }))}</p>`;
      }
    } else h += `<p class="center">${t("spectating")}</p>`;
    if (s.myRole && !s.amAlive && s.phase !== "end") h += `<p class="center"><b>${t("mf_dead")}</b></p>`;

    // Nachrichten
    if (s.lastNight && s.phase === "day") h += `<p class="center"><b>${esc(s.lastNight.killed ? t("mf_killed", { a: nameOf(s.lastNight.killed) }) : t("mf_nobody"))}</b></p>`;
    if (s.lastVote && s.phase === "night" && s.day > 1)
      h += `<p class="center">${esc(s.lastVote.out ? t("mf_voteOut", { a: nameOf(s.lastVote.out), b: t("mf_role_" + s.lastVote.role) }) : t("mf_noOut"))}</p>`;
    s.checks.forEach((ch) => (h += `<p class="center muted">${esc(t(ch.mafia ? "mf_isMafia" : "mf_notMafia", { a: nameOf(ch.target) }))}</p>`));

    // Aktionen
    const pickList = (type, list, chosen, extra = "") =>
      `<div class="chips">${list.map((p) => {
        const n = extra === "votes" ? Object.values(s.votes).filter((v) => v === p).length : 0;
        return `<button class="chip ${chosen === p ? "on" : ""}" data-act="${type}" data-t="${esc(p)}">${esc(nameOf(p))}${n ? ` (${n})` : ""}</button>`;
      }).join("")}</div>`;

    if (s.phase === "night" && s.amAlive) {
      if (s.myRole === "mafia") {
        h += `<h2 class="center">${t("mf_kill")}</h2>` + pickList("kill", alive.filter((p) => s.roles[p] !== "mafia"), s.myNight);
        const picks = Object.entries(s.mafiaPicks || {}).filter(([k]) => k !== me.id);
        if (picks.length) h += `<p class="center muted">${picks.map(([k, v]) => esc(nameOf(k) + " → " + nameOf(v))).join(" · ")}</p>`;
      } else if (s.myRole === "doctor") h += `<h2 class="center">${t("mf_save")}</h2>` + pickList("save", alive, s.myNight);
      else if (s.myRole === "detective") {
        if (s.myNight) h += `<p class="center muted">${t("mf_picked")}</p>`;
        else h += `<h2 class="center">${t("mf_check")}</h2>` + pickList("check", alive.filter((p) => p !== me.id), null);
      } else h += `<p class="center">${t("mf_sleep")}</p>`;
    }
    if (s.phase === "day") {
      h += `<p class="center">${t("mf_talk")}</p>`;
      if (s.amAlive) h += `<div class="row"><button class="btn danger" data-a="startVote">${t("mf_startVote")}</button></div>`;
    }
    if (s.phase === "vote") {
      h += `<h2 class="center">${t("mf_whoOut")}</h2>`;
      if (s.amAlive) h += pickList("vote", alive.filter((p) => p !== me.id), s.votes[me.id], "votes") +
        `<div class="chips" style="margin-top:6px"><button class="chip ${s.votes[me.id] === "skip" ? "on" : ""}" data-act="vote" data-t="skip">${t("mf_skip")}</button></div>`;
      h += `<p class="center muted">${Object.keys(s.votes).length} / ${alive.length}</p>`;
    }

    // Spielerliste
    h += `<ul class="players" style="margin-top:12px">${s.players.map((p) =>
      `<li class="${s.alive[p] ? "" : "off"}"><span class="pname">${s.alive[p] ? "🙂" : "💀"} ${esc(nameOf(p))}</span>${s.roles[p] && (s.phase === "end" || p !== me.id) ? `<span class="tag">${roleName(s.roles[p])}</span>` : ""}</li>`).join("")}</ul>`;
    if (s.phase === "end" && c.isHost) h += `<div class="row" style="margin-top:10px"><button class="btn" data-a="again">${t("rematch")}</button></div>`;
    area.innerHTML = h;

    area.querySelectorAll("[data-act]").forEach((b) => (b.onclick = () => { c.haptic(); c.act({ type: b.dataset.act, target: b.dataset.t }); }));
    area.querySelector('[data-a="startVote"]')?.addEventListener("click", () => c.act({ type: "startVote" }));
    area.querySelector('[data-a="again"]')?.addEventListener("click", c.restart);
  },
};
