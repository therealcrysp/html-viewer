"use strict";
/* ---------- Der Durchgang ----------
   Eine Serie von Minispielen hintereinander. Geschafft geht es zum nächsten. Nach einem Fehler heißt es kurz warten, dann kommt dasselbe Minispiel mit neuen Werten. Bei der Karte vor jedem Minispiel darf man vortippen.
   run: der eigene Stand. score zählt die geschafften Minispiele, count die Fehler, tries die Fehler beim laufenden Minispiel, streak die Minispiele in Folge ohne Fehler. list sind die Minispiele, only ist beim Üben das eine, daily der Tag der Tagesrunde. endless heißt Ausdauer: Jeder Fehler kostet eins von LIVES Leben, record ist der Bestwert davor.
   Alles, was wartet, prüft danach mit still(), ob es noch gebraucht wird. */
const READING = 1900, AGAIN = 900, PENALTY = 1500, WORSE = 500, STREAK = 3, LIVES = 3, KEPT = `${GAME.id}-runde`;
let run = null, stage = null; const rest = ms => new Promise(done => setTimeout(done, ms));
const newRun = more => ({id: "", seed: 0, goal: 7, score: 0, count: 0, tries: 0, streak: 0, time: 0, throws: 0, aim: 0, prank: 0, step: 0, began: Date.now(), ...more});
const gameNow = () => run.only || run.list[run.score % run.list.length], saveRun = () => { if (run.endless) keepFar(run.score); if (race) try { localStorage.setItem(KEPT, JSON.stringify(run)); } catch (e) {} report(); };
const sinceStart = () => Math.max(0, Math.round((Date.now() - run.began) / 1000));

/* Beendet, was gerade läuft, und ergibt eine Funktion, die sagt, ob der neue Schritt noch gilt */
function nextStep() { const mine = run, step = ++run.step; stage?.close(); stage = null; hideCard(); $("shout").replaceChildren(); $("fine").hidden = true; return () => run === mine && run.step === step; }
function stopRun() { if (run) { nextStep(); run = null; } clearMess(); $("over").hidden = $("finish").hidden = true; }

async function nextGame(again) {
  const still = nextStep(); if (run.score >= run.goal) return arrive(); const mine = run, key = gameNow(), game = GAMES[key], plan = planOf(key, run.seed, run.score, run.tries), [name, plain] = T.games[key], task = game.task?.(plan) || plain;
  $("say").textContent = ""; drawRun(); await showCard(key, name, task, again ? AGAIN : READING); if (!still()) return; hideCard(true); $("say").textContent = task;
  stage = openStage($("scene"), {
    async won() { mine.score++; if (!mine.tries && mine.streak < STREAK && ++mine.streak === STREAK && prankOn()) sound.ready(); mine.tries = 0; if (mine.score >= mine.goal) mine.time = sinceStart(); sound.win(mine.score); shout(pick(T.cheers)); saveRun(); drawRun(); await rest(780); if (still()) nextGame(); },
    async lost() { mine.count++; mine.tries++; if (mine.streak < STREAK) mine.streak = 0; sound.lose(); const ms = PENALTY + WORSE * Math.min(3, mine.tries); saveRun(); drawRun(); shout(pick(T.oops), true); await rest(650); if (!still()) return; if (mine.endless && mine.count >= LIVES) return soloDone(); showFine(ms - 650); await rest(ms - 650); if (still()) nextGame(true); }
  });
  game.play(stage, plan);
}
const pick = list => list[Math.floor(Math.random() * list.length)];

/* Die Karte vor dem Minispiel: worum es geht. Ein Tipp überspringt sie, aber nicht aus Versehen mit dem letzten Tipp des vorigen Spiels. */
let cardTimer = 0;
function showCard(key, name, task, ms) {
  const card = $("card"), quick = ms < READING; clearTimeout(cardTimer); card.className = quick ? "quick" : ""; card.hidden = false; card.dataset.key = key; $("card-art").innerHTML = GAMES[key].icon(); $("card-name").textContent = name.replace("|", ""); $("card-task").textContent = task; $("card-tap").textContent = quick ? T.goAgain : T.tapToGo;
  sound.card(); if (!calm.matches) { card.animate([{transform: "translateY(12%) rotate(3deg) scale(.86)", opacity: 0}, {transform: "none", opacity: 1}], {duration: 240, easing: "cubic-bezier(.2,1.3,.4,1)"}); $("card-art").animate([{transform: "scale(.2) rotate(-25deg)"}, {transform: "scale(1.12) rotate(5deg)", offset: .7}, {transform: "none"}], {duration: 420, delay: 60, easing: "ease-out", fill: "backwards"}); }
  return new Promise(done => { const at = Date.now(); card.onpointerdown = card.onclick = e => { if (Date.now() - at > 280) { e.preventDefault(); done(); } }; cardTimer = setTimeout(done, ms); });
}
function hideCard(smooth) {
  const card = $("card"); clearTimeout(cardTimer); card.onpointerdown = card.onclick = null; if (card.hidden) return; if (!smooth || calm.matches) return void (card.hidden = true);
  card.classList.add("gone"); card.animate([{transform: "none", opacity: 1}, {transform: "scale(1.25)", opacity: 0}], {duration: 170, easing: "ease-in", fill: "forwards"}).onfinish = function () { if (card.classList.contains("gone")) card.hidden = true; this.cancel(); };
}
/* Ein Comicwort in einer Zackenblase */
function shout(text, bad) {
  const e = make("div", bad ? "bad" : ""), turn = Math.random() * 14 - 7; e.innerHTML = `<svg viewBox="0 0 200 130" aria-hidden="true">${blob(turnsOf(15, (_, i) => { const a = i * Math.PI / 15 * 2, b = a + Math.PI / 15, p = (r, w) => `${(100 + Math.sin(w) * r * 1.5).toFixed(1)} ${(65 - Math.cos(w) * r).toFixed(1)}`; return `${i ? "L" : "M"}${p(62 - i % 3 * 5, a)}L${p(46, b)}`; }) + "z", bad ? "#8f7bff" : "#ffd21f")}</svg>`; const b = make("b", "", text); b.style.fontSize = `${Math.min(13, 78 / text.length)}cqw`; e.append(b); $("shout").replaceChildren(e);
  e.animate([{transform: `scale(0) rotate(${turn - 30}deg)`}, {transform: `scale(1.16) rotate(${turn + 4}deg)`, offset: .55}, {transform: `scale(1) rotate(${turn}deg)`}], {duration: calm.matches ? 1 : 260, easing: "ease-out", fill: "both"});
}
/* Kleine Zwangspause nach einem Fehler: Der Blitzbirne ist schwindelig */
function showFine(ms) { $("shout").replaceChildren(); $("fine").hidden = false; $("fine-art").innerHTML = bulbArt("dizzy"); $("fine-bar").animate([{transform: "none"}, {transform: "scaleX(0)"}], {duration: ms, easing: "linear", fill: "both"}); }

/* Kopfzeile, Rennbahn und Streich-Knopf */
const HEART = blob("M50 88C10 60 4 38 12 24 22 8 42 12 50 30 58 12 78 8 88 24 96 38 90 60 50 88z", "var(--heart)"), livesLeft = () => Math.max(0, LIVES - run.count);
function drawRun() {
  const open = run.goal === Infinity; $("place").textContent = open ? run.score : T.placeOf(Math.min(run.goal, run.score + 1), run.goal); $("place-note").textContent = open ? T.solved : T.gameLabel;
  if (run.endless) $("slips").innerHTML = range(LIVES).map(i => `<span class="heart${i < livesLeft() ? "" : " gone"}">${sym(HEART, 100)}</span>`).join(""); else $("slips").textContent = run.count; $("slips-note").textContent = run.endless ? T.livesN(livesLeft()) : T.slipsLabel; drawTrack(); drawUnder();
}
/* Eine Bahn je Mitspieler mit einer Station für jedes Minispiel. Allein gibt es nur eine. */
function drawTrack() {
  const list = race && room ? room.players : run && run.goal < Infinity ? [{id: 0, name: "", pet, score: run.score, online: true}] : [], goal = run?.goal || room?.options.goal || 1; $("course").hidden = !list.length; if (!list.length) return; document.querySelector("main").style.setProperty("--lanes", list.length);
  redraw("track", [goal, !!race, list.map(p => [p.id, p.name, p.id === me, petOf(p)])], () => list.map(p => {
    const lane = make("div", `lane p${p.id}${!race || p.id === me ? " me" : ""}`), path = make("div", "path"); lane.dataset.id = p.id; path.append(...range(goal + 1).map(i => make("i", i === goal ? "flag" : ""))); path.append(racer(p.id, petOf(p))); if (race) lane.append(make("span", "name", p.name)); lane.append(path); return lane;
  }));
  for (const p of list) {
    const lane = document.querySelector(`.lane[data-id="${p.id}"]`), h = lane.querySelector(".racer"), score = Math.min(goal, run && (!race || p.id === me) ? run.score : p.score), at = String(score / goal); lane.classList.toggle("off", !p.online && p.id !== me);
    lane.querySelectorAll(".path > i").forEach((e, i) => e.classList.toggle("done", i <= score));
    if (lane.style.getPropertyValue("--at") !== at) { lane.style.setProperty("--at", at); h.classList.add("run"); clearTimeout(h.rest); h.rest = setTimeout(() => h.classList.remove("run"), 900); }
  }
}

/* Alle Minispiele geschafft */
function arrive() { if (race) return atHome(); if (run.only) return nextGame(); soloDone(); }
/* Große Anzeige auf der Bühne: Startzählung und Ziel. art: eine Zeichnung darüber */
function showOver(text, {note = "", art = "", count} = {}) {
  const box = $("over"), fresh = box.hidden || $("over-text").textContent !== String(text); box.hidden = false; box.className = count ? "count" : ""; $("over-art").innerHTML = art; $("over-text").textContent = text; $("over-note").textContent = note;
  if (fresh && !calm.matches) $("over-text").animate([{transform: "scale(2.2)", opacity: 0}, {transform: "scale(.9)", opacity: 1, offset: .6}, {transform: "none"}], {duration: 320, easing: "ease-out"});
}
/* Uhr und Startzählung */
setInterval(() => {
  if (!run) return; const now = Date.now(), wait = run.began - now;
  if (!run.on && wait > 0) { const n = Math.ceil(wait / 1000 / (race ? 1 : .6)); if (String(n) !== $("over-text").textContent) { showOver(n, {count: true, art: bulbArt(n > 1 ? "" : "wow")}); if (n < 4) sound.count(); } }
  else if (!run.on) { run.on = true; sound.count(true); $("over").hidden = true; nextGame(); }
  else if (race && room?.phase === "race" && now >= room.endsAt && !race.over) { race.over = true; nextStep(); clearMess(); showOver(T.timeUp); }
  const s = run.time || (run.on ? sinceStart() : 0); $("time").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; if (race) drawUnder();
}, 100);
