"use strict";
/* ---------- Allein ----------
   Eine Runde gegen die Uhr mit Bestzeit je Länge, Ausdauer mit drei Leben oder ein einzelnes Minispiel zum Üben. */
const TIMES = `${GAME.id}-bestzeiten`, LENGTHS = OPTIONS.goal.values.map(([n]) => n); let bests = {}, chosen = OPTIONS.goal.start;
try { const kept = parse(localStorage.getItem(TIMES)); for (const n of LENGTHS) if (whole(kept[n])) bests[n] = kept[n]; bests.far = whole(kept.far); if (LENGTHS.includes(kept.chosen)) chosen = kept.chosen; } catch (e) {}
const keepTimes = () => { try { localStorage.setItem(TIMES, JSON.stringify({...bests, chosen})); } catch (e) {} };
function keepFar(n) { if (n > (bests.far || 0)) { bests.far = n; keepTimes(); } } // Ausdauer: so viele Minispiele
function noteSolo() { $("solo-note").textContent = bests[chosen] ? T.soloBest(T.clockTime(bests[chosen]), chosen) : T.soloNote; }

function showSolo() {
  stopRun(); solo = true; noteTimes(); view("path"); solo = false; scrollTo(0, 0);
}
function noteTimes() { for (const e of document.querySelectorAll("#lengths input")) e.checked = +e.value === chosen; $("best-note").textContent = T.bestFor(chosen, bests[chosen] && T.clockTime(bests[chosen])); $("far-note").textContent = bests.far ? T.bestFar(bests.far) : T.noFar; }
for (const n of LENGTHS) {
  const label = make("label"), input = make("input"); input.type = "radio"; input.name = "length"; input.value = n; input.onchange = () => { chosen = n; keepTimes(); noteTimes(); }; label.append(input, make("span", "", n)); $("lengths").append(label);
}
/* Alle Minispiele zum Üben */
$("gallery").append(...Object.entries(GAMES).map(([key, g]) => { const b = button("", "", () => startSolo({only: key})), art = make("span", "pic"); art.innerHTML = g.icon(); b.dataset.key = key; b.append(art, make("b", "", T.games[key][0].replace("|", "\u00ad"))); return b; }));

function startSolo(more = {}) {
  awake(); stopRun(); solo = true; const seed = crypto.getRandomValues(new Int32Array(1))[0], goal = more.goal || (more.only || more.endless ? Infinity : chosen); $("say").textContent = more.only ? "" : more.endless ? T.endlessSay : T.againstClock(goal);
  run = newRun({seed, goal, list: more.only ? [] : seriesOf(seed, goal), began: Date.now() + (more.only ? 0 : 1800), record: bests.far || 0, ...more}); view("game"); document.body.classList.toggle("practice", goal === Infinity); drawRun(); scrollTo(0, 0);
}
/* Dasselbe noch einmal */
const startAgain = () => startSolo(run?.only ? {only: run.only} : {endless: run?.endless});
/* Die Runde ist geschafft: Zeit, Fehler und vielleicht eine neue Bestzeit. Bei der Ausdauer sind die Leben weg, es zählt, wie weit man kam. */
function soloDone() {
  const {goal, time, count, endless, score} = run; if (endless) return finish(score > run.record, score > run.record ? T.newFar : T.livesGone, T.gamesN(score), [score <= run.record && run.record && T.bestFar(run.record)]);
  const old = bests[goal], record = !old || time < old; if (record) { bests[goal] = time; keepTimes(); }
  finish(record, record && old ? T.newBest : T.roundDone, T.clockTime(time), [T.slips(count), record ? "" : T.bestWas(T.clockTime(old))]);
}
function finish(record, title, result, notes) {
  nextStep(); sound.home(); if (record) sound.applause(); $("say").textContent = "";
  $("finish-art").innerHTML = bulbArt(record ? "wow" : "wink"); $("finish-title").textContent = title; $("finish-time").textContent = result; $("finish-note").textContent = notes.filter(Boolean).join(" · ");
  $("finish").hidden = false; if (!calm.matches) $("finish").animate([{transform: "scale(.6) rotate(-4deg)", opacity: 0}, {transform: "none", opacity: 1}], {duration: 320, easing: "cubic-bezier(.2,1.4,.4,1)"}); $("solo-again").focus({preventScroll: true});
}
$("solo-go").onclick = showSolo; $("path-back").onclick = () => { solo = false; showHome(); }; $("solo-start").onclick = () => startSolo(); $("endless-start").onclick = () => startSolo({endless: true}); $("solo-again").onclick = startAgain; $("finish-back").onclick = showSolo;
/* Zurück aus dem Spiel. Nachgefragt wird nur, wenn dabei etwas verloren geht. */
const sureToEnd = async yes => !run || run.only || !run.score || !$("finish").hidden || await confirmed(run.endless ? T.giveUpFar : T.giveUp, yes);
$("menu").onclick = async () => { if (!await sureToEnd(T.stop)) return; if (solo) showSolo(); };
