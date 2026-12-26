"use strict";
/* ---------- Allein ----------
   Eine Runde gegen die Uhr mit Bestzeit je Länge oder ein einzelnes Minispiel zum Üben. */
const TIMES = `${GAME.id}-bestzeiten`, LENGTHS = OPTIONS.goal.values.map(([n]) => n); let bests = {}, length = OPTIONS.goal.start;
try { const kept = parse(localStorage.getItem(TIMES)); for (const n of LENGTHS) if (whole(kept[n])) bests[n] = kept[n]; if (LENGTHS.includes(kept.length)) length = kept.length; } catch (e) {}
const keepTimes = () => { try { localStorage.setItem(TIMES, JSON.stringify({...bests, length})); } catch (e) {} };
function noteSolo() { $("solo-note").textContent = bests[length] ? T.soloBest(T.clockTime(bests[length]), length) : T.soloNote; }

function showSolo() {
  stopRun(); solo = true; noteTimes(); view("path"); solo = false; scrollTo(0, 0);
}
function noteTimes() { for (const e of document.querySelectorAll("#lengths label")) { const n = +e.dataset.n; e.querySelector("input").checked = n === length; e.querySelector("small").textContent = bests[n] ? T.clockTime(bests[n]) : T.noTime; } }
for (const n of LENGTHS) {
  const label = make("label"), input = make("input"), box = make("span"); label.dataset.n = n; input.type = "radio"; input.name = "length"; input.value = n; input.onchange = () => { length = n; keepTimes(); }; box.append(make("b", "", n), make("small")); label.append(input, box); $("lengths").append(label);
}
/* Alle Minispiele zum Üben */
$("gallery").append(...Object.entries(GAMES).map(([key, g]) => { const b = button("", "", () => startSolo({only: key, goal: Infinity})), art = make("span", "pic"); art.innerHTML = g.icon(); b.dataset.key = key; b.append(art, make("b", "", T.games[key][0].replace("|", "\u00ad"))); return b; }));

function startSolo(more = {}) {
  awake(); stopRun(); solo = true; const seed = crypto.getRandomValues(new Int32Array(1))[0], goal = more.goal || length; $("finish").hidden = true; $("say").textContent = "";
  run = newRun({seed, goal, list: more.only ? [] : seriesOf(seed, goal), began: Date.now() + (more.only ? 0 : 1800), ...more}); view("game"); document.body.classList.toggle("practice", !!run.only); drawRun(); scrollTo(0, 0);
}
/* Die Runde ist geschafft: Zeit, Fehler und vielleicht eine neue Bestzeit */
function soloDone() {
  const {goal, time, count} = run, old = bests[goal], record = !old || time < old; nextStep(); if (record) { bests[goal] = time; keepTimes(); } sound.home(); if (record) sound.applause(); $("say").textContent = "";
  $("finish-art").innerHTML = bulbArt(record ? "wow" : "wink"); $("finish-title").textContent = record && old ? T.newBest : T.roundDone; $("finish-time").textContent = T.clockTime(time); $("finish-note").textContent = [T.slips(count), record ? "" : T.bestWas(T.clockTime(old))].filter(Boolean).join(" · ");
  $("finish").hidden = false; if (!calm.matches) $("finish").animate([{transform: "scale(.6) rotate(-4deg)", opacity: 0}, {transform: "none", opacity: 1}], {duration: 320, easing: "cubic-bezier(.2,1.4,.4,1)"}); $("solo-again").focus({preventScroll: true});
}
$("solo-go").onclick = showSolo; $("path-back").onclick = () => { solo = false; showHome(); }; $("solo-start").onclick = () => startSolo(); $("solo-again").onclick = () => startSolo(); $("finish-back").onclick = showSolo;
/* Zurück aus dem Spiel. Nachgefragt wird nur, wenn dabei etwas verloren geht. */
$("menu").onclick = async () => { if (run && !run.only && run.score && $("finish").hidden && !await confirmed(T.giveUp, T.stop)) return; if (solo) showSolo(); };
