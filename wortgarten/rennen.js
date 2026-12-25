"use strict";
/* ---------- Lobby, Rennbahn und Ergebnis ---------- */
/* Figuren: nur das Aussehen, die Regeln sind für alle gleich. Im Code heißt das Futter immer hay. */
const PETS = {
  pferd: {
    body: `<g class="legs-far far"><path class="leg b" style="transform-origin:20px 27px" d="M20 27l-5 8 3 9"/><path class="leg" style="transform-origin:40px 26px" d="M40 26l5 8-2 10"/></g>
<g class="body"><path class="hair" d="M12 20C6 20 4 26 3 33"/><path class="coat" d="M11 24c0-7 6-9 12-8 5 1 9 1 13-2 3-3 5-7 8-9l1-4 3 3c4 2 8 6 11 10 1 3-1 5-4 4l-7-2c-2 5-3 10-7 13-6 3-15 0-21 2-6 1-9-3-9-7z"/><path class="hair" d="M44 5c-4 2-6 6-9 9"/><circle cx="50" cy="9" r="1.500" fill="#fff"/></g>
<path class="leg" style="transform-origin:17px 26px" d="M17 26l-3 9 5 9"/><path class="leg b" style="transform-origin:42px 25px" d="M42 25l2 9-4 10"/>`,
    snack: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l2 4M16 4l-2 5M12 2v5" stroke="#b9770f" stroke-width="2" stroke-linecap="round"/><path d="M1.500 22C2 13 6 6 12 6s10 7 10.500 16z" fill="#f0b429" stroke="#a8690c" stroke-width="1.800" stroke-linejoin="round"/><path d="M7 19l2-6M12 18v-7M17 19l-2-6" stroke="#a8690c" stroke-width="1.800" stroke-linecap="round"/></svg>`},
  igel: {
    body: `<g class="far"><path class="leg" style="transform-origin:18px 35px" d="M18 35l-1 8"/><path class="leg b" style="transform-origin:38px 35px" d="M38 35l2 8"/></g>
<g class="body"><path class="skin" d="M36 20c8 1 13 7 21 12 3 2 2 6-2 6H36z"/><path class="coat" d="M4 38L7.1 37.0L3.1 34.8L7.4 33.4L3.8 30.5L8.3 30.0L5.2 26.4L9.7 26.7L7.2 22.6L11.6 23.8L9.8 19.3L13.9 21.2L12.9 16.5L16.6 19.2L16.4 14.3L19.6 17.7L20.2 12.8L22.8 16.8L24.1 12.1L26.1 16.5L28.2 12.1L29.4 16.8L32.1 12.9L32.6 17.8L35.9 14.4L35.6 19.3L39.4 16.7L38.3 21.4L42 38z"/><path class="quill" d="M14 31l-4-5M22 26l-3-6M31 25l0-7M20 35l-5-3M30 34l-3-6"/><circle class="ink" cx="47" cy="29" r="1.800"/><circle class="dark" cx="58" cy="33" r="2.600"/></g>
<path class="leg b" style="transform-origin:13px 36px" d="M13 36l-1 7"/><path class="leg" style="transform-origin:34px 36px" d="M34 36l1 7"/>`,
    snack: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8c-2-2-9-2-9 5 0 5 3 9 6 9 1 0 2-.6 3-.6s2 .6 3 .6c3 0 6-4 6-9 0-7-7-7-9-5z" fill="#e2453c" stroke="#8e1f19" stroke-width="1.600" stroke-linejoin="round"/><path d="M12 8c0-2 0-4 1-6" stroke="#6b431c" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M13.500 5c1-3 4-4 7-3-1 3-4 4-7 3z" fill="#4caf3a" stroke="#2b7a1e" stroke-width="1.200" stroke-linejoin="round"/><path d="M6 13c0-2 1-3 2.500-3" stroke="#fff" stroke-width="1.600" stroke-linecap="round" fill="none"/></svg>`},
  hund: {
    body: `<g class="far"><path class="leg b" style="transform-origin:18px 28px" d="M18 28l-4 8 1 7"/><path class="leg" style="transform-origin:37px 28px" d="M37 28l4 8-1 7"/></g>
<g class="body"><path class="leg tail" d="M12 20C7 18 5 13 6 7"/><path class="coat" d="M9 24c0-6 4-8 10-8h13c4 0 6-2 7-6 1-5 5-8 10-8 4 0 7 2 8 5l4 1c2 1 2 6-1 7-3 2-7 2-10 2-1 6-3 11-8 13-5 2-13 0-20 1-8 1-13-1-13-7z"/><path class="dark" d="M44 3c-5 0-8 5-8 13 0 4 6 4 7 0 1-5 3-8 3-11z"/><path class="collar" d="M39 19l10 3"/><circle cx="51" cy="8" r="1.700" fill="#fff"/><circle class="dark" cx="61" cy="9" r="2.200"/></g>
<path class="leg" style="transform-origin:14px 28px" d="M14 28l0 8 4 7"/><path class="leg b" style="transform-origin:41px 27px" d="M41 27l1 9-3 7"/>`,
    snack: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 13.500l6-6c-1-2 0-4.500 2-5s4 1 3.800 2.900c2-.2 3.500 1.800 3 3.800s-3 3-5 2l-6 6c1 2 0 4.500-2 5s-4-1-3.800-2.900c-2 .2-3.500-1.800-3-3.800s3-3 5-2z" fill="#fff" stroke="#7a5a3a" stroke-width="1.800" stroke-linejoin="round"/></svg>`},
  maus: {
    body: `<g class="far"><path class="leg b" style="transform-origin:20px 37px" d="M20 37l-2 6"/><path class="leg" style="transform-origin:38px 37px" d="M38 37l3 6"/></g>
<g class="body"><path class="tail hair" d="M10 35C1 36 0 26 5 20s2-12-3-11"/><circle class="coat far" cx="43" cy="14" r="8"/><path class="coat" d="M7 34c0-12 10-18 20-17 5 0 9 1 13 3 8 2 14 7 19 12 2 3 0 6-3 6-10 2-34 3-44 1-3 0-5-2-5-5z"/><circle class="coat" cx="35" cy="14" r="9.500"/><circle class="ear" cx="35" cy="14" r="5.500"/><circle cx="47" cy="27" r="1.900" fill="#fff"/><circle class="dark" cx="59" cy="33" r="2.300"/><path class="quill" d="M54 35l-7 1M54 37l-6 4"/></g>
<path class="leg" style="transform-origin:15px 37px" d="M15 37l0 6"/><path class="leg b" style="transform-origin:34px 37px" d="M34 37l-1 6"/>`,
    snack: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.500 14L15 4c4 0 7 4 7.500 10z" fill="#ffe27a" stroke="#a86f00" stroke-width="1.600" stroke-linejoin="round"/><path d="M1.500 14h21v7h-21z" fill="#ffc62e" stroke="#a86f00" stroke-width="1.600" stroke-linejoin="round"/><circle cx="7" cy="17.500" r="1.700" fill="#a86f00"/><circle cx="14" cy="18.500" r="1.300" fill="#a86f00"/><circle cx="18" cy="16.300" r="1.300" fill="#a86f00"/><circle cx="15" cy="9.500" r="1.700" fill="#d99a10"/></svg>`}
};
const PET = "wortrennen-figur", petOf = p => p?.id === me ? pet : cleanPet(p?.pet);
let pet = "pferd"; try { pet = cleanPet(localStorage.getItem(PET)); } catch (e) {}
function horse(id, kind = pet) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 62 46"); s.setAttribute("class", `horse p${id}`); s.setAttribute("aria-hidden", "true");
  s.innerHTML = PETS[kind].body; return s;
}
/* Buchstabensteine für Titel und Code */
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
  if (room.phase === "done") showResult(); else if ($("result").open) $("result").close();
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
    const p = room.players.find(p => p.id === id), stall = make("div", `stall${p ? " full" : ""}${p && !p.online ? " off" : ""}`);
    if (!p) { stall.append(make("span", "free", T.free)); return stall; }
    stall.append(horse(id, petOf(p)), make("span", "name", p.name), make("small", "", !p.online ? T.offline : id === me ? T.you : id === 0 ? T.host : p.ready ? T.ready : T.notReady));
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
let race = null; const FIELD = "wortrennen-feld";
const playing = () => solo ? !Rules.over(state) : !!race?.dealt && room?.phase === "race" && Date.now() < room.endsAt && !Rules.won(state);
const progressNow = () => race?.dealt || race?.kept ? {game: race.id, score: Math.floor(state.score), count: state.count, longest: state.longest} : {};
function save() { if (solo) return trail ? saveLevel() : saveSolo(); try { localStorage.setItem(FIELD, JSON.stringify({id: race?.id, state})); } catch (e) {} if (race && net) net.report(progressNow()); }
function enterRace() {
  for (const id of ["rules", "looks"]) if ($(id).open) $(id).close(); // Das Rennen beginnt
  settings = room.options; useSize(settings.size, settings.level); race = {id: room.game.id}; view("game");
  let kept = {}; try { kept = parse(localStorage.getItem(FIELD)); } catch (e) {}
  race.kept = kept.id === race.id && Rules.valid(kept.state); if (race.kept) Rules.shine(lex, kept.state);
  state = race.kept ? kept.state : Rules.create(lex, room.game.seed, {goal: settings.goal, extras: settings.extras});
  const mine = room.players.find(p => p.id === me); // Ging das Feld verloren, zählen wenigstens die Punkte weiter
  if (mine && mine.score > state.score) { state.score = mine.score; state.count = mine.count; }
  wake(); path = []; drag = null; clearField();
  document.querySelector("main").style.setProperty("--lanes", room.players.length); $("over").hidden = false; $("shuffle").hidden = true; ray(); layGround();
  stats(); say("", T.firstTo(settings.goal)); awake(); scrollTo(0, 0);
}
function leaveRace() { if (race) { wake(); path = []; drag = null; } race = null; }
/* Viermal pro Sekunde: Startzählung, Restzeit und Schluss */
setInterval(() => {
  if (!race || !room || room.phase !== "race") return;
  const now = Date.now(), left = Math.max(0, Math.ceil((Math.min(room.endsAt - now, room.endsAt - room.startsAt)) / 1000));
  $("time").textContent = `${left / 60 | 0}:${String(left % 60).padStart(2, "0")}`; $("time").className = left <= 30 ? "soon" : "";
  if (!race.dealt && now < room.startsAt) { $("over-text").className = "count"; const n = Math.min(5, Math.ceil((room.startsAt - now) / 1000)); if (n < 4 && $("over-text").textContent !== String(n)) sound.count(); $("over-text").textContent = n; }
  else if (!race.dealt) { race.dealt = true; $("over-text").className = ""; $("over").hidden = true; hint(); save(); deal(); }
  else if (now >= room.endsAt && !race.over) { race.over = true; if (drag) { path = []; drag = null; mark(); } wake(); if (busy) rest(); else settle(); }
}, 250);

/* Wer schon im Ziel ist, schaut den anderen zu. */
const homeText = () => { const mine = room?.players.find(p => p.id === me); return T.home(mine?.finish) + (room?.phase === "race" ? T.othersRun : ""); };
function renderRace() {
  if (!room?.options) return;
  if (!busy && !solo && race?.dealt && Rules.won(state)) $("over-text").textContent = homeText();
  const {goal} = room.options, online = p => p.online || p.id === me;
  redraw("track", room.players.map(p => [p.id, p.name, p.id === me, petOf(p)]), () => room.players.map(p => {
    const lane = make("div", `lane${p.id === me ? " me" : ""}`), turf = make("div", "turf"); lane.dataset.id = p.id;
    turf.append(horse(p.id, petOf(p))); lane.append(make("span", "name", p.name), turf, make("b", "", "0")); return lane;
  }));
  for (const p of room.players) {
    const lane = document.querySelector(`.lane[data-id="${p.id}"]`), h = lane.querySelector(".horse"), score = p.id === me && state && race?.id === room.game.id && room.phase === "race" ? Math.max(p.score, Math.floor(state.score)) : p.score;
    const at = String(Math.min(1, score / goal)); lane.classList.toggle("off", !online(p)); lane.lastChild.textContent = score;
    if (h.style.getPropertyValue("--at") !== at) { h.style.setProperty("--at", at); h.classList.add("run"); clearTimeout(h.rest); h.rest = setTimeout(() => h.classList.remove("run"), 1200); }
  }
  $("net").hidden = !net?.lost;
}
function showResult() {
  const {players, winners} = room, names = winners.map(id => players.find(p => p.id === id)?.name).filter(Boolean), d = $("result");
  const mine = winners.includes(me), several = winners.length > 1;
  $("result-title").textContent = several ? T.draw(names) : mine ? T.won : T.hasWon(names[0]);
  $("result-why").textContent = room.why === "goal" ? T.whyGoal(room.options.goal) : room.why === "alone" ? T.whyAlone : T.whyTime;
  const gold = race?.id === room.game?.id && state?.gold || 0; if (gold) $("result-coins").textContent = T.forShop(gold); $("result-coins").hidden = !gold && !$("result").open; if (!d.open) (mine ? sound.win : () => sound.praise(4))();
  const order = [...players].sort((a, b) => (a.finish || 9) - (b.finish || 9) || winners.includes(b.id) - winners.includes(a.id) || a.gone - b.gone || b.score - a.score);
  const place = p => p.finish ? p.finish : winners.includes(p.id) ? 1 : 1 + order.filter(q => q.finish || winners.includes(q.id) || !p.gone && !q.gone && q.score > p.score || p.gone && (!q.gone || q.score > p.score)).length;
  redraw("podium", [room.game?.id, order.map(p => [p.id, place(p), petOf(p)])], () => [1, 0, 2].filter(i => order[i]).map(i => {
    const p = order[i], n = Math.min(3, place(p)), step = make("div", `step s${n}`), block = make("div", "block", n), h = horse(p.id, petOf(p));
    step.style.setProperty("--wait", `${[1.5, .8, .1][n - 1]}s`); if (n === 1) h.classList.add("run"); // Erst Platz 3, dann 2, zuletzt der Sieg
    step.append(h, make("span", "name", p.name), block); return step;
  }));
  redraw("ranking", order, () => order.map(p => {
    const row = make("div", "row"), text = make("span", "name", p.name + (p.id === me ? T.youTag : ""));
    text.append(make("small", "", T.resultLine(p) + (p.gone ? T.leftRace : "")));
    row.append(horse(p.id, petOf(p)), text, make("b", "", T.pts(p.score))); return row;
  }));
  $("again").hidden = !net.host; $("result-wait").hidden = net.host;
  if (party !== room.game?.id) { party = room.game?.id; setTimeout(confetti, 1900); }
  if (!d.open) { wake(); document.querySelectorAll("#rules[open],#looks[open],#shop[open]").forEach(x => x.close()); d.showModal(); d.scrollTop = 0; }
}

/* Futter: Aussehen der Steine und der Flug zur eigenen Figur */
/* Der besondere Stein trägt das Bild des Themas. */
const STARS = {
  weihnachten: {art: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="2" r="2.600" fill="none" stroke="#c98d12" stroke-width="1.800"/><rect x="2" y="6" width="36" height="34" rx="10" fill="#8f1620"/><rect x="2" y="6" width="36" height="32" rx="10" fill="#cf2631"/><path d="M5 10.300h30" stroke="#ffd75e" stroke-width="1.600"/><path d="M5.500 22v-4" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".55"/><rect x="14" y="3.500" width="12" height="5.500" rx="1.800" fill="#ffd75e" stroke="#c98d12"/></svg>'},
  halloween: {art: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M18 9q-1-6 4-9l3 2q-3 3-2 7z" fill="#3f7d3a"/><rect x="1" y="7" width="38" height="33" rx="14" fill="#b8540a"/><rect x="1" y="7" width="38" height="31" rx="14" fill="#ff962e"/><path d="M12 8q-7 14 0 29M28 8q7 14 0 29M20 7v3M20 35v3" fill="none" stroke="#d96c10" stroke-width="1.800" stroke-linecap="round"/></svg>'},
  sommer: {art: '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="41.0,20.0 35.0,24.0 38.2,30.5 31.0,31.0 30.5,38.2 24.0,35.0 20.0,41.0 16.0,35.0 9.5,38.2 9.0,31.0 1.8,30.5 5.0,24.0 -1.0,20.0 5.0,16.0 1.8,9.5 9.0,9.0 9.5,1.8 16.0,5.0 20.0,-1.0 24.0,5.0 30.5,1.8 31.0,9.0 38.2,9.5 35.0,16.0" fill="#ff9d1c" stroke="#ff9d1c" stroke-width="1.500" stroke-linejoin="round"/><circle cx="20" cy="20" r="14.500" fill="#ffdf57"/></svg>'},
  fruehling: {art: '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="#ff86b4" stroke="#d9558a" stroke-width=".8"><circle cx="32.2" cy="25.0" r="7.2"/><circle cx="25.1" cy="32.2" r="7.2"/><circle cx="15.0" cy="32.2" r="7.2"/><circle cx="7.8" cy="25.1" r="7.2"/><circle cx="7.8" cy="15.0" r="7.2"/><circle cx="14.9" cy="7.8" r="7.2"/><circle cx="25.0" cy="7.8" r="7.2"/><circle cx="32.2" cy="14.9" r="7.2"/></g><circle cx="20" cy="20" r="13" fill="#ffe680"/></svg>'}
};
function showStar() {
  const {art} = STARS[document.documentElement.dataset.season];
  tiles.forEach((t, c) => {
    const on = state?.star === c, was = t.classList.contains("special"); if (!on && !was) return;
    t.classList.toggle("special", on); t.querySelector(".star")?.remove(); t.querySelector("small").textContent = on ? Rules.STAR : Rules.VALUES[state.cells[c]];
    if (on) { const e = make("span", "star"); e.innerHTML = art; t.firstChild.append(e); if (!was && !calm.matches) e.animate([{transform: "scale(0)"}, {transform: "scale(1.25)", offset: .7}, {transform: "none"}], {duration: 420, easing: "ease-out"}); }
  });
}
function showHay() {
  const sought = state?.goals && playing() ? Rules.sought(state) : null; // Der letzte gesuchte Buchstabe leuchtet überall im Feld
  showStar();
  tiles.forEach((t, c) => {
    t.classList.toggle("wanted", !!sought && t.kind === sought);
    const on = state.hay.includes(c); if (t.classList.contains("hay") === on) return;
    t.classList.toggle("hay", on); t.classList.toggle("dew", on && !!state.goals); if (on) { const e = make("span", "bale"); e.innerHTML = state.goals ? DROP : PETS[pet].snack; t.firstChild.append(e); } else t.querySelector(".bale")?.remove();
  });
}
function feed(tile) {
  const goal = solo ? null : document.querySelector(".lane.me .horse"); if (calm.matches || !goal) return;
  const a = tile.getBoundingClientRect(), b = goal.getBoundingClientRect(), e = make("div", "flying"); e.innerHTML = PETS[pet].snack;
  e.style.cssText = `left:${a.left + a.width / 2 - 16}px;top:${a.top + a.height / 2 - 16}px`; $("game").append(e);
  e.animate([{transform: "scale(.8)"}, {transform: "scale(1.5)", offset: .25}, {transform: `translate(${b.right - 8 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.6)`}], {duration: 750, easing: "ease-in-out"}).onfinish = () => {
    e.remove(); goal.querySelector(".body")?.animate([{transform: "none"}, {transform: "translateY(-7px)"}, {transform: "none"}, {transform: "translateY(-4px)"}, {transform: "none"}], {duration: 520});
  };
}
let party = null;
function confetti() {
  if (calm.matches || !$("result").open) return;
  for (let i = 0; i < 44; i++) {
    const s = make("i", "confetti"), side = i % 2 ? 1 : -1; s.style.setProperty("--c", RAINBOW[i % 7]); $("podium").append(s);
    const x = side * (20 + Math.random() * 150), up = -40 - Math.random() * 90, turn = Math.random() * 900 - 450;
    s.animate([{transform: "none", opacity: 1}, {transform: `translate(${x * .7}px,${up}px) rotate(${turn / 2}deg)`, opacity: 1, offset: .35, easing: "ease-in"}, {transform: `translate(${x}px,150px) rotate(${turn}deg)`, opacity: 0}], {duration: 1700 + Math.random() * 900, easing: "ease-out"}).onfinish = () => s.remove();
  }
}
