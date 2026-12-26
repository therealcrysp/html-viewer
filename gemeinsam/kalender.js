"use strict";
/* ---------- Rätsel des Tages ----------
   Ein Knopf wie ein Kalenderblatt auf der Startseite und ein Fenster mit dem heutigen Rätsel, der Serie und dem Monat. Alle bekommen am selben Datum dasselbe Feld.
   Ein Spiel ruft createCalendar({store, play}) auf und meldet ein gelöstes Rätsel mit solve(day). play(day, wanted) baut es mit dayPlan und öffnet es, wanted() ist false, sobald das Fenster wieder zu ist.
   note(day) darf ergeben, was nach dem Lösen unter dem Datum steht.
   Ein Tag heißt überall "JJJJ-MM-TT", nach der Uhr des Geräts. Die Texte stehen in gemeinsam/sprache. */
const DAY_STAGES = [60, 12, 20, 20, 30, 30, 60], DAY_COINS = 5; // Schwierigkeit von Sonntag bis Samstag
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayDate = day => { const [y, m, d] = day.split("-").map(Number); return new Date(y, m - 1, d, 12); }; // Mittags, damit die Zeitumstellung keinen Tag verschiebt
const daySeed = day => +day.replaceAll("-", ""), dayStage = day => DAY_STAGES[dayDate(day).getDay()];
const dayBefore = day => { const d = dayDate(day); d.setDate(d.getDate() - 1); return dayKey(d); };
/* Gelöste Tage in Folge. Ist heute noch offen, zählt die Serie bis gestern weiter. */
function daysInRow(done, today) { let day = done.has(today) ? today : dayBefore(today), n = 0; for (; done.has(day); day = dayBefore(day)) n++; return n; }
/* Baut das Rätsel eines Tages in kleinen Stücken, damit die Seite dazwischen reagiert. stepsOf(base, stage) ist der Generator des Spiels. Ergibt null, wenn es nicht mehr gebraucht wird. */
async function dayPlan(day, wanted, stepsOf) {
  let plan = null, since = performance.now();
  for (let k = 0; !plan && wanted(); k++) { // Lässt sich aus einem Datum kein Rätsel bauen, kommt für alle dieselbe nächste Zahl dran
    const steps = stepsOf(daySeed(day) + k * 1e8, dayStage(day)); let r = steps.next();
    for (; !r.done && wanted(); r = steps.next()) if (performance.now() - since > 30) { await new Promise(done => setTimeout(done)); since = performance.now(); }
    plan = r.done ? r.value : null;
  }
  return plan;
}

function createCalendar({store, play, note}) {
  const solved = () => { try { return new Set(JSON.parse(localStorage.getItem(store)).done); } catch (e) { return new Set(); } };
  const dated = (day, how) => dayDate(day).toLocaleDateString(LOCALE, how);
  const leaf = make("button", "day-leaf"), dialog = make("dialog"), top = make("div", "top"), close = make("button", "", T.done), body = make("div", "day-body");
  leaf.type = close.type = "button"; leaf.id = "daily-go"; dialog.id = "daily"; close.dataset.close = ""; dialog.setAttribute("aria-labelledby", "daily-title");
  const title = make("h2", "", T.dailyTitle); title.id = "daily-title"; top.append(title, close); dialog.append(top, body); $("home").append(leaf); document.body.append(dialog); sheet(dialog);
  const tear = () => { leaf.replaceChildren(make("small", "", dated(dayKey(), {day: "numeric", month: "short"})), make("span", "", T.dailyShort)); };
  function draw() {
    const today = dayKey(), done = solved(), won = done.has(today), streak = daysInRow(done, today), go = make("button", `wide${won ? " second" : ""}`, won ? T.onceMore : T.dailyStart);
    go.type = "button"; go.onclick = async () => { go.disabled = true; go.textContent = T.building; await play(today, () => dialog.open); if (go.isConnected) draw(); };
    const first = dayDate(`${today.slice(0, 8)}01`), month = make("h3", "", dated(today, {month: "long", year: "numeric"})), grid = make("ol", "day-grid");
    for (let i = 0; i < 7; i++) { const e = make("li", "weekday", new Date(2024, 0, 1 + i).toLocaleDateString(LOCALE, {weekday: "short"})); e.setAttribute("aria-hidden", "true"); grid.append(e); } // Der 1.1.2024 war ein Montag
    for (let i = (first.getDay() + 6) % 7; i > 0; i--) grid.append(make("li"));
    for (let d = 1, n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(); d <= n; d++) {
      const day = today.slice(0, 8) + String(d).padStart(2, "0"), e = make("li", `${done.has(day) ? "stamp" : ""}${day === today ? " today" : ""}${day > today ? " later" : ""}`, d);
      if (done.has(day)) e.setAttribute("aria-label", T.dailyStamp(d)); if (day === today) e.setAttribute("aria-current", "date"); grid.append(e);
    }
    body.replaceChildren(make("p", "day-date", dated(today, {weekday: "long", day: "numeric", month: "long"})), make("p", "day-note", won ? note?.(today) || T.dailySolved : T.dailyReward(DAY_COINS)), go, make("p", "day-streak", streak ? T.dailyStreak(streak) : T.dailyNoStreak), month, grid);
  }
  const open = () => { tear(); draw(); dialog.showModal(); dialog.scrollTop = 0; };
  leaf.onclick = open; tear(); document.addEventListener("visibilitychange", tear);
  /* true: Dieser Tag ist zum ersten Mal gelöst */
  const solve = day => { const done = solved(); if (done.has(day)) return false; try { localStorage.setItem(store, JSON.stringify({done: [...done, day]})); } catch (e) { return false; } return true; };
  return {open, solve, dialog, button: leaf, streak: () => daysInRow(solved(), dayKey())};
}
