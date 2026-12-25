"use strict";
/* ---------- Lobby, Rennbahn und Ergebnis ---------- */
/* Figuren: nur das Aussehen, die Regeln sind für alle gleich. */
const FLAME = '<g class="flame" style="transform-origin:14px 28px"><path d="M15 21C8 21 3 25-3 28c6 3 11 7 18 7z" fill="#ff7a1f"/><path d="M15 24c-5 0-8 2-11 4 3 2 6 4 11 4z" fill="#ffe45c"/></g>';
const PETS = {
  ufo: {body: `<g class="body"><path d="M22 34l-7 11h32l-7-11z" fill="#ffe45c" opacity=".55"/><path class="glass" d="M17 23a14 14 0 0 1 28 0z"/><path d="M24 23c0-8 3-11 7-11s7 3 7 11z" fill="#5fe36b"/><circle class="ink" cx="29.500" cy="17.500" r="2"/><circle class="ink" cx="35.500" cy="17.500" r="2"/><path class="coat" d="M3 28c0-5 12-8 28-8s28 3 28 8-12 9-28 9S3 33 3 28z"/><path class="shade" d="M4 30c4 5 14 7 27 7s23-2 27-7c-6 3-16 4-27 4S10 33 4 30z"/><g fill="#ffe45c"><circle cx="13" cy="28" r="2.500"/><circle cx="25" cy="30" r="2.500"/><circle cx="37" cy="30" r="2.500"/><circle cx="49" cy="28" r="2.500"/></g></g>`},
  krake: {body: `<path class="arm" style="transform-origin:26px 27px" d="M26 27q-8-3-13 1t-11 1"/><path class="arm b" style="transform-origin:27px 31px" d="M27 31q-7 1-11 5t-11 3"/><path class="arm" style="transform-origin:31px 34px" d="M31 34q-3 5-8 6t-8 5"/><path class="arm b" style="transform-origin:38px 34px" d="M38 34q0 6-4 8t-6 4"/><g class="body"><path class="coat" d="M22 27C20 12 28 2 41 3c12 1 19 10 18 20-1 9-6 13-16 13-12 0-20-2-21-9z"/><path d="M28 14q3-6 9-7" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".7"/><circle class="white" cx="42" cy="19" r="5.500"/><circle class="white" cx="53" cy="19" r="4.800"/><circle class="ink" cx="44" cy="19.500" r="2.700"/><circle class="ink" cx="54.500" cy="19.500" r="2.500"/><path d="M45 28q3.500 3 7 0" fill="none" stroke="#1a0a45" stroke-width="2" stroke-linecap="round"/></g>`},
  robo: {body: `${FLAME}<g class="body"><path d="M37 8V3" stroke="#fff" stroke-width="2.500"/><circle cx="37" cy="2.500" r="3" fill="#ff5fa8"/><path class="coat" d="M22 8h28a7 7 0 0 1 7 7v17a7 7 0 0 1-7 7H22a7 7 0 0 1-7-7V15a7 7 0 0 1 7-7z"/><rect class="ink" x="28" y="13" width="25" height="15" rx="6"/><circle cx="36" cy="20" r="3" fill="#5ff5ff"/><circle cx="47" cy="20" r="3" fill="#5ff5ff"/><path d="M38 24.500q3.500 2 7 0" fill="none" stroke="#5ff5ff" stroke-width="1.600" stroke-linecap="round"/><path class="shade" d="M15 32a7 7 0 0 0 7 7h28a7 7 0 0 0 7-7z"/></g><path class="arm" style="transform-origin:25px 31px;stroke:#fff" d="M25 31l7 6"/>`},
  shuttle: {body: `${FLAME}<g class="body"><path class="coat" d="M14 20L9 6q9 1 17 10zM14 34l-5 9q10 0 18-6z"/><path class="coat" d="M12 28c0-9 12-14 26-13 12 1 20 7 23 13-3 6-11 11-23 12-14 0-26-4-26-12z"/><path class="shade" d="M12 28c0 8 12 12 26 12 12-1 20-6 23-12-8 5-40 7-49 0z"/><circle class="glass" cx="43" cy="24.500" r="5.500"/><circle class="glass" cx="28" cy="24.500" r="3.800"/><path d="M22 19q7-3 14-2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></g>`}
};
const PET = "steinrennen-figur", petOf = p => p?.id === me ? pet : cleanPet(p?.pet);
let pet = "ufo"; try { pet = cleanPet(localStorage.getItem(PET)); } catch (e) {}
function racer(id, kind = pet) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 62 46"); s.setAttribute("class", `racer p${id}`); s.setAttribute("aria-hidden", "true");
  s.innerHTML = PETS[kind].body; return s;
}
/* Klötze für Titel und Code */
const bricks = text => [...text].map(l => make("i", "", l));
/* Nur neu aufbauen, wenn sich etwas geändert hat, damit Knöpfe nicht unter dem Finger verschwinden. */
const drawn = {};
function redraw(id, key, build) { key = JSON.stringify(key); if (drawn[id] === key) return; drawn[id] = key; $(id).replaceChildren(...build()); }

function showHome() {
  view("home"); if ($("result").open) $("result").close();
  $("resume").hidden = !recall(); showStep($("error").hidden ? null : step);
}
/* Erst allein oder zusammen, dann die Rolle, dann nur zeigen, was sie braucht. step: null, "multi", "host" oder "guest" */
let step = null;
const panel = s => $(!s ? "mode" : s === "multi" ? "role" : "join"), depth = s => !s ? 0 : s === "multi" ? 1 : 2;
function showStep(next) {
  const old = step; if (gliding.includes($("home"))) return setStep(next);
  slide(panel(old), panel(next), depth(next) < depth(old), () => setStep(next));
}
function setStep(next) {
  step = next; $("mode").hidden = !!step; $("back").hidden = !step; $("role").hidden = step !== "multi"; $("join").hidden = step !== "host" && step !== "guest"; if (!step) noteSolo();
  $("home").className = step || ""; $("step-title").textContent = step === "host" ? T.youHost : T.youGuest;
  $("code-step").hidden = step !== "guest"; $("create").hidden = step !== "host"; drawCode();
}
function choose(next) { $("error").hidden = true; showStep(next); scrollTo(0, 0); if (!next || next === "multi") return; if (next === "guest" && $("name").value) $("code").focus(); else if ( !$("name").value) $("name").focus(); else if (next) $("step-title").focus(); }
function drawCode() {
  const code = $("code").value; document.querySelectorAll(".code i").forEach((e, i) => { e.textContent = code[i] || ""; e.className = code[i] ? "full" : i === code.length ? "next" : ""; });
}
function apply() {
  if (!net || !room) return;
  if (room.phase === "race" && race?.id !== room.game.id) enterRace();
  if (room.phase === "done" && race?.id !== room.game?.id) race = {id: room.game?.id};
  if (room.phase === "race" || room.phase === "done") { view("game"); renderRace(); }
  else { view("lobby"); leaveRace(); renderLobby(); }
  if (room.phase === "done") { if (!busy || !race?.dealt || Date.now() > (race.until ??= Date.now() + 5000)) showResult(); } else if ($("result").open) $("result").close();
}
function renderLobby() {
  const {phase} = room, inside = phase === "lobby", ready = !net.host || net.ready;
  $("lobby-title").textContent = net.lost ? T.lost : phase === "connect" ? T.searching : phase === "ask" ? T.asked : net.host ? ready ? T.yourRace : T.opening : T.youreIn;
  $("code-card").hidden = !ready; redraw("lobby-code", room.code, () => bricks(room.code)); $("lobby-code").setAttribute("aria-label", T.code([...room.code].join(" ")));
  $("wait").hidden = inside && ready && !net.lost;
  const mine = room.players.find(p => p.id === me); $("lobby-note").textContent = net.host ? T.codeNote : !inside ? "" : mine?.ready ? T.hostWillStart : T.readyNote;
  $("people-card").hidden = $("options-card").hidden = $("pet-card").hidden = !inside;
  const asking = net.host && inside ? net.asking() : [];
  redraw("requests", asking.map(a => a.token), () => asking.map(a => {
    const card = make("div", "card"), two = make("div", "two");
    card.append(make("h2", "", T.wantsIn(a.name))); two.append(button(T.refuse, "second", () => net.refuse(a)), button(T.admit, "", () => net.admit(a))); card.append(two); return card;
  }));
  redraw("people", [room.players.map(p => [p.id, p.name, p.online, p.ready, petOf(p)]), me, net.host], () => [...Array(SEATS).keys()].map(id => {
    const p = room.players.find(p => p.id === id), stall = make("div", `stall p${id}${p ? " full" : ""}${p && !p.online ? " off" : ""}`);
    if (!p) { stall.append(make("span", "free", T.free)); return stall; }
    stall.append(racer(id, petOf(p)), make("span", "name", p.name), make("small", "", !p.online ? T.offline : id === me ? T.you : id === 0 ? T.host : p.ready ? T.ready : T.notReady));
    if (id && p.ready) { const tick = make("span", "set"); tick.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19.500 7"/></svg>'; stall.append(tick); }
    if (net.host && id) { const b = button("", "out", () => net.remove(p)); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>'; b.setAttribute("aria-label", T.kick(p.name)); stall.append(b); }
    return stall;
  }));
  $("options").hidden = !net.host; $("summary").hidden = net.host;
  const o = room.options;
  $("summary").textContent = T.summary(o);
  if (net.host) for (const [k, v] of Object.entries(o)) for (const i of document.querySelectorAll(`#options [name="${k}"]`)) i.checked = i.value === String(v);
  document.querySelector('#options [data-option="wait"]').hidden = !o.tips;
  const enough = room.players.filter(p => p.online).length > 1, late = unready();
  $("start-race").hidden = !net.host; $("start-race").disabled = !enough || !ready || !!late.length; $("start-race").textContent = !enough ? T.waiting : late.length ? T.waitFor(late.map(p => p.name)) : T.startRace;
  $("ready").hidden = net.host || !inside; $("ready").disabled = !!net.lost; $("ready").setAttribute("aria-pressed", !!mine?.ready); $("ready").textContent = mine?.ready ? T.imReady : T.getReady;
}

/* Das eigene Feld. race.id gehört zum laufenden Rennen, der Stand wird gespeichert und übersteht ein Neuladen. */
let race = null; const FIELD = "steinrennen-feld";
const progressNow = () => race?.dealt || race?.kept ? {game: race.id, score: state.score, count: state.count, top: state.top} : {};
function save() { if (solo) return saveSolo(); try { localStorage.setItem(FIELD, JSON.stringify({id: race?.id, state})); } catch (e) {} if (race && net) net.report(progressNow()); }
function enterRace() {
  for (const id of ["rules", "looks"]) if ($(id).open) $(id).close(); // Das Rennen beginnt
  settings = room.options; useSize(settings.size, settings.level); race = {id: room.game.id}; view("game");
  let kept = {}; try { kept = parse(localStorage.getItem(FIELD)); } catch (e) {}
  race.kept = kept.id === race.id && Rules.valid(kept.state);
  state = race.kept ? kept.state : Rules.create(room.game.seed, {goal: settings.goal, extras: settings.extras});
  const mine = room.players.find(p => p.id === me); // Ging das Feld verloren, zählen wenigstens die Punkte weiter
  if (mine && mine.score > state.score) { state.score = mine.score; state.count = mine.count; }
  wake(); clearField(); shown = state.score;
  document.querySelector("main").style.setProperty("--lanes", room.players.length); $("over").hidden = false; $("earned").hidden = true;
  stats(); say("", T.firstTo(settings.goal)); awake(); scrollTo(0, 0);
}
function leaveRace() { if (race) { wake(); clearField(); } race = null; }
/* Viermal pro Sekunde: Startzählung, Restzeit und Schluss */
setInterval(() => {
  if (!race || !room || room.phase !== "race") return;
  const now = Date.now(), left = Math.max(0, Math.ceil((Math.min(room.endsAt - now, room.endsAt - room.startsAt)) / 1000));
  $("time").textContent = `${left / 60 | 0}:${String(left % 60).padStart(2, "0")}`; $("time").className = left <= 30 ? "soon" : "";
  if (!race.dealt && now < room.startsAt) { const n = Math.min(5, Math.ceil((room.startsAt - now) / 1000)); if (n < 4 && $("over-text").textContent !== String(n)) sound.count(); $("over-text").className = "count"; $("over-text").textContent = n; }
  else if (!race.dealt) { race.dealt = true; sound.count(true); $("over-text").className = ""; $("over").hidden = true; hint(); save(); deal(); }
  else if (now >= room.endsAt && !race.over) { race.over = true; drag = null; wake(); if (!busy) settle(); }
}, 250);

/* Wer schon im Ziel ist, schaut den anderen zu. */
const homeText = () => { const mine = room?.players.find(p => p.id === me); return T.home(mine?.finish) + (room?.phase === "race" ? T.othersRun : ""); };
function renderRace() {
  if (!room?.options) return;
  if (!busy && !solo && race?.dealt && Rules.won(state)) $("over-text").textContent = homeText();
  const {goal} = room.options, online = p => p.online || p.id === me;
  redraw("track", room.players.map(p => [p.id, p.name, p.id === me, petOf(p)]), () => room.players.map(p => {
    const lane = make("div", `lane p${p.id}${p.id === me ? " me" : ""}`); lane.dataset.id = p.id; lane.append(make("div", "trail"), racer(p.id, petOf(p)), make("span", "name", p.name), make("b", "", "0")); return lane;
  }));
  for (const p of room.players) {
    const lane = document.querySelector(`.lane[data-id="${p.id}"]`), h = lane.querySelector(".racer"), score = p.id === me && state && race?.id === room.game.id && room.phase === "race" ? shown : p.score;
    const at = String(Math.min(1, score / goal)); lane.classList.toggle("off", !online(p)); lane.lastChild.textContent = score;
    if (lane.style.getPropertyValue("--at") !== at) { lane.style.setProperty("--at", at); h.classList.add("run"); clearTimeout(h.rest); h.rest = setTimeout(() => h.classList.remove("run"), 1200); }
  }
  $("net").hidden = !net?.lost;
}
function showResult() {
  const {players, winners} = room, names = winners.map(id => players.find(p => p.id === id)?.name).filter(Boolean), d = $("result");
  const mine = winners.includes(me), several = winners.length > 1;
  $("result-title").textContent = several ? T.draw(names) : mine ? T.won : T.hasWon(names[0]);
  $("result-why").textContent = room.why === "goal" ? T.whyGoal(room.options.goal) : room.why === "alone" ? T.whyAlone : T.whyTime;
  const gold = race?.id === room.game?.id && state?.gold || 0; if (gold) $("result-coins").textContent = T.forShop(gold); $("result-coins").hidden = !gold && !$("result").open; if (!d.open) (mine ? sound.win : sound.goal)();
  const order = [...players].sort((a, b) => (a.finish || 9) - (b.finish || 9) || winners.includes(b.id) - winners.includes(a.id) || a.gone - b.gone || b.score - a.score);
  const place = p => p.finish ? p.finish : winners.includes(p.id) ? 1 : 1 + order.filter(q => q.finish || winners.includes(q.id) || !p.gone && !q.gone && q.score > p.score || p.gone && (!q.gone || q.score > p.score)).length;
  redraw("podium", [room.game?.id, order.map(p => [p.id, place(p), petOf(p)])], () => [1, 0, 2].filter(i => order[i]).map(i => {
    const p = order[i], n = Math.min(3, place(p)), step = make("div", `step s${n}`), block = make("div", "block", n), h = racer(p.id, petOf(p));
    step.style.setProperty("--wait", `${[1.5, .8, .1][n - 1]}s`); if (n === 1) h.classList.add("run"); // Erst Platz 3, dann 2, zuletzt der Sieg
    step.append(h, make("span", "name", p.name), block); return step;
  }));
  redraw("ranking", order, () => order.map(p => {
    const row = make("div", "row"), text = make("span", "name", p.name + (p.id === me ? T.youTag : ""));
    text.append(make("small", "", T.resultLine(p) + (p.gone ? T.leftRace : "")));
    row.append(racer(p.id, petOf(p)), text, make("b", "", T.pts(p.score))); return row;
  }));
  $("again").hidden = !net.host; $("result-wait").hidden = net.host;
  if (party !== room.game?.id) { party = room.game?.id; setTimeout(confetti, 1900); }
  if (!d.open) { wake(); document.querySelectorAll("#rules[open],#looks[open],#shop[open]").forEach(x => x.close()); d.showModal(); d.scrollTop = 0; }
}

/* Energie: bringt Punkte extra und fliegt im Rennen zur eigenen Figur */
const ENERGY = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#0b3b5c" stroke="#fff" stroke-width="1.600"/><path d="M13.500 3.500L6 13.500h4.500L9 20.500l8.500-10.500H13z" fill="#5ff5ff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/></svg>';
function showHay(hay) {
  tiles.forEach((t, c) => {
    if (!t) return; const on = hay.includes(c), old = t.querySelector(".bale"); if (!on) return old?.remove(); if (old) return;
    const e = make("span", "bale"); e.innerHTML = ENERGY; t.firstChild.append(e); if (!calm.matches) e.animate([{transform: "scale(0)"}, {transform: "scale(1.3)", offset: .7}, {transform: "none"}], {duration: 360, easing: "ease-out"});
  });
}
/* „+3“ steigt an der Anzeige auf, wenn nachgetankt wird */
function topUp(goal, n) {
  if (calm.matches || !n || !goal) return; const b = goal.getBoundingClientRect(), e = make("div", "topup", `+${n}`); e.style.cssText = `left:${b.right - 26}px;top:${b.top + b.height / 2}px`; $("game").append(e);
  e.animate([{transform: "translate(-50%,-50%) scale(.3)", opacity: 0}, {transform: "translate(-50%,-50%) scale(1.5)", opacity: 1, offset: .25}, {transform: "translate(-50%,-50%)", opacity: 1, offset: .7}, {transform: "translate(-50%,40%)", opacity: 0}], {duration: 1100, easing: "ease-out", fill: "both"}).onfinish = () => e.remove();
}
function feed(tile, i = 0) {
  if (calm.matches) return; if (trail && i < Rules.REFILL - 1) feed(tile, i + 1); // Im Level fliegt für jeden Treibstoff ein Blitz
  if (solo && !trail) return sparks(+tile.style.getPropertyValue("--c") + SIZE * tile.style.getPropertyValue("--r")); const goal = trail ? $("score") : document.querySelector(".lane.me .racer"); if (!goal) return;
  const a = tile.getBoundingClientRect(), b = goal.getBoundingClientRect(), e = make("div", "flying"); e.innerHTML = ENERGY;
  e.style.cssText = `left:${a.left + a.width / 2 - 16}px;top:${a.top + a.height / 2 - 16}px`; $("game").append(e);
  e.animate([{transform: "scale(.8)"}, {transform: "scale(1.5)", offset: .25}, {transform: `translate(${b.right - 8 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.6)`}], {duration: 750, delay: i * 110, easing: "ease-in-out", fill: "backwards"}).onfinish = () => {
    e.remove(); (trail ? goal : goal.querySelector(".body"))?.animate([{transform: "none"}, {transform: "translateY(-7px)"}, {transform: "none"}, {transform: "translateY(-4px)"}, {transform: "none"}], {duration: 520});
  };
}
let party = null;
function confetti() {
  if (calm.matches || !$("result").open) return;
  for (let i = 0; i < 44; i++) {
    const s = make("i", "confetti"), side = i % 2 ? 1 : -1; s.style.setProperty("--c", ["#2f6bff", "#e2453c", "#1c9a57", "#ffb52e", "#a53fd6", "#7d4a22"][i % 6]); $("podium").append(s);
    const x = side * (20 + Math.random() * 150), up = -40 - Math.random() * 90, turn = Math.random() * 900 - 450;
    s.animate([{transform: "none", opacity: 1}, {transform: `translate(${x * .7}px,${up}px) rotate(${turn / 2}deg)`, opacity: 1, offset: .35, easing: "ease-in"}, {transform: `translate(${x}px,150px) rotate(${turn}deg)`, opacity: 0}], {duration: 1700 + Math.random() * 900, easing: "ease-out"}).onfinish = () => s.remove();
  }
}
