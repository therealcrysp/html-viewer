"use strict";
/* ---------- Das Rennen zusammen ----------
   Alle spielen dieselbe Serie, jeder für sich. Hier steht, was lobby.js und verbindung.js dafür vom Spiel brauchen. */
const OPTIONS = {
  goal: {label: T.lengthLabel, start: 7, values: [5, 7, 10, 15].map(n => [n, String(n)])}, pranks: {label: T.pranksLabel, start: true, values: [[true, T.on], [false, T.off]]},
  minutes: {start: 15, values: [[15]]} // Spätestens dann ist Schluss
};
let settings = null, solo = false; // solo: allein unterwegs, mit Uhr oder beim Üben
const report = () => { if (race && net) net.report(progressNow()); }, progressNow = () => race?.id && run?.id === race.id ? {game: race.id, score: run.score, count: run.count, time: run.time, throws: run.throws, aim: run.aim, prank: run.prank} : {};
Object.assign(GAME, {
  face: (id, kind) => racer(id, kind), showing() { $("wait").replaceChildren(runner(0)); $("solo-go").firstElementChild.replaceChildren(racer(1)); $("be-guest").firstElementChild.replaceChildren(racer(3, "karotte")); $("be-host").firstElementChild.replaceChildren(racer(0, "ananas")); $("multi-go").firstElementChild.replaceChildren(racer(5, "tomate"), racer(4, "avocado"), racer(0, "banane")); },
  home: () => noteSolo(), forget() { try { localStorage.removeItem(KEPT); } catch (e) {} },
  /* Das Rennen öffnet sich. Wer die Seite neu geladen hat, macht dort weiter, wo er war. */
  enter() {
    for (const d of document.querySelectorAll("dialog[open]:not(#result)")) d.close(); stopRun(); solo = false; const {id, seed} = room.game, {goal} = room.options; race = {id, seen: Object.fromEntries(room.players.map(p => [p.id, p.throws]))}; let kept = {}; try { kept = parse(localStorage.getItem(KEPT)); } catch (e) {}
    const old = kept.id === id ? kept : {}, mine = room.players.find(p => p.id === me); run = newRun({id, seed, goal, list: seriesOf(seed, goal), began: room.startsAt}); for (const k of ["score", "count", "tries", "streak", "time", "throws", "aim", "prank"]) run[k] = whole(old[k]);
    if (mine && mine.score > run.score) { run.score = mine.score; run.count = mine.count; run.tries = 0; } view("game"); $("say").textContent = T.firstOf(goal); drawRun(); awake(); scrollTo(0, 0); saveRun();
  },
  leave: stopRun,
  render() { if (!run || !room.options) return; drawTrack(); drawUnder(); checkPranks(); $("net").hidden = !net?.lost; if (run.on && run.score >= run.goal && room.phase === "race") atHome(); },
  result() { if (run?.on) { nextStep(); clearMess(); } showResult({why: room.why === "goal" ? T.whyGoal(room.options.goal) : room.why === "alone" ? T.whyAlone : T.whyTime, detail: p => T.resultLine({...p, goal: room.options.goal}), value: p => p.score}); },
  applause(mine) { sound.home(); if (mine) sound.applause(); }
});
function runner(id, kind) { const e = racer(id, kind); e.classList.add("run"); return e; }
/* Fertig, aber andere sind noch unterwegs: zuschauen und Streiche spielen */
function atHome() { const place = room?.players.find(p => p.id === me)?.finish; if (!race.home) { race.home = true; sound.home(); $("say").textContent = ""; } showOver(T.home(place), {note: room.phase === "race" ? T.othersRun : "", art: racer(me, pet, "wow").innerHTML}); $("over").classList.add("home", `p${me}`); drawUnder(); }
