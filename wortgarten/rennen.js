"use strict";
/* ---------- Lobby, Rennbahn und Ergebnis ---------- */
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
  const mine = room.players.find(p => p.id === me); $("lobby-note").textContent = net.host ? T.codeNote : !inside ? room.hint || "" : mine?.ready ? T.hostWillStart : T.readyNote;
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
  if (net.host) for (const [k, v] of Object.entries(o)) showSetting(k, v);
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
  for (const id of ["rules", "looks", "settings", "ask"]) if ($(id).open) $(id).close(); // Das Rennen beginnt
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
    const lane = make("div", `lane p${p.id}${p.id === me ? " me" : ""}`), turf = make("div", "turf"); lane.dataset.id = p.id;
    turf.append(make("i", "streak"), horse(p.id, petOf(p))); lane.append(make("span", "name", p.name), turf, make("b", "", "0")); return lane;
  }));
  for (const p of room.players) {
    const lane = document.querySelector(`.lane[data-id="${p.id}"]`), h = lane.querySelector(".horse"), score = p.id === me && state && race?.id === room.game.id && room.phase === "race" ? Math.max(p.score, Math.floor(state.score)) : p.score;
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
  const gold = race?.id === room.game?.id && state?.gold || 0; if (gold) $("result-coins").textContent = T.forShop(gold); if (gold || !d.open) $("result-coins").hidden = !gold; if (race) countUp(players.find(p => p.id === me)?.score ?? 0); if (!d.open) (mine ? sound.win : () => sound.praise(4))();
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
function showStar() {
  const art = STARS[document.documentElement.dataset.season];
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
  }); showBee();
}
function feed(tile) {
  const goal = solo ? null : document.querySelector(".lane.me .horse"); if (calm.matches || !goal) return;
  const a = tile.getBoundingClientRect(), b = goal.getBoundingClientRect(), e = make("div", "flying"); e.innerHTML = PETS[pet].snack;
  e.style.cssText = `left:${a.left + a.width / 2 - 16}px;top:${a.top + a.height / 2 - 16}px`; $("game").append(e);
  e.animate([{transform: "scale(.8)"}, {transform: "scale(1.5)", offset: .25}, {transform: `translate(${b.right - 8 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.6)`}], {duration: 750, easing: "ease-in-out"}).onfinish = () => {
    e.remove(); goal.querySelector(".body")?.animate([{transform: "none"}, {transform: "translateY(-14px)"}, {transform: "none"}, {transform: "translateY(-8px)"}, {transform: "none"}], {duration: 520});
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
