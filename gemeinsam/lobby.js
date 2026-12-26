"use strict";
/* ---------- Startseite und Lobby ----------
   Erst allein oder zusammen, dann die Rolle, dann Name, Figur und Code, danach die Lobby. Was das Spiel dazu beiträgt, steht in GAME:
   face(id, kind) zeichnet eine Figur, pick(kind) und label(kind) ergänzen die Auswahl, home() füllt die Startseite, showing() zeigt überall die eigene Figur, enter() und leave() öffnen und schließen das Rennen,
   render() zeigt seinen Stand, tick() läuft darin viermal pro Sekunde, result() zeigt das Ergebnis, forget() löscht das eigene Feld. */
/* Klötze für Titel und Code */
const bricks = text => [...text].map(l => make("i", "", l));
/* Nur neu aufbauen, wenn sich etwas geändert hat, damit Knöpfe nicht unter dem Finger verschwinden. */
const drawn = {};
function redraw(id, key, build) { key = JSON.stringify(key); if (drawn[id] === key) return; drawn[id] = key; $(id).replaceChildren(...build()); }

function showHome() {
  view("home"); if ($("result").open) $("result").close();
  $("resume").hidden = !recall(); showStep($("error").hidden ? null : step);
}
/* step: null, "multi", "host" oder "guest" */
let step = null;
const panel = s => $(!s ? "mode" : s === "multi" ? "role" : "join"), depth = s => !s ? 0 : s === "multi" ? 1 : 2;
function showStep(next) {
  const old = step; if (gliding.includes($("home"))) return setStep(next);
  slide(panel(old), panel(next), depth(next) < depth(old), () => setStep(next));
}
/* Wer die eigene Seite des Spiels geöffnet hat, etwa über eine Einladung, findet oben links die anderen Spiele. Im Launcher führt der Griff zu ihnen. */
function setStep(next) {
  step = next; $("mode").hidden = !!step; $("back").hidden = !step && !!packs.sprache; $("back").lastChild.data = step ? T.back : T.allGames; $("role").hidden = step !== "multi"; $("join").hidden = step !== "host" && step !== "guest"; if (!step) GAME.home();
  $("home").className = step || ""; drawCode(); if ($("join").hidden) return; // So bleibt der Kasten ganz, während er hinausfliegt
  const own = step === "host"; $("step-title").textContent = own ? T.youHost : T.youGuest; $("code-step").className = ""; $("code-step").hidden = own; $("create").hidden = !own;
}
function choose(next) { $("error").hidden = true; showStep(next); scrollTo(0, 0); if (!next || next === "multi") return; if (next === "guest" && $("name").value) $("code").focus(); else if (!$("name").value) $("name").focus(); else $("step-title").focus(); }
function drawCode() {
  const code = $("code").value; document.querySelectorAll(".code i").forEach((e, i) => { e.textContent = code[i] || ""; e.className = code[i] ? "full" : i === code.length ? "next" : ""; });
}

/* race: das laufende Rennen auf diesem Gerät. id gehört zum Rennen, der Rest ist Sache des Spiels. */
let race = null;
function apply() {
  if (!net || !room) return;
  if (room.phase === "race" && race?.id !== room.game.id) { for (const d of document.querySelectorAll("dialog[open]:not(#result)")) d.close(); GAME.enter(); }
  if (room.phase === "done" && race?.id !== room.game?.id) race = {id: room.game?.id};
  if (room.phase === "race" || room.phase === "done") { view("game"); GAME.render(); }
  else { view("lobby"); leaveRace(); renderLobby(); }
  if (room.phase === "done") GAME.result(); else if ($("result").open) $("result").close();
}
function leaveRace() { if (race) GAME.leave(); race = null; }
const renderRace = () => GAME.render();
setInterval(() => { if (race && room?.phase === "race") GAME.tick?.(); }, 250);
/* Wer mit dem Code anklopft, wird erst zugelassen. */
const showRequests = asking => redraw("requests", asking.map(a => a.token), () => asking.map(a => {
  const card = make("div", "card"), two = make("div", "two");
  card.append(make("h2", "", T.wantsIn(a.name))); two.append(button(T.refuse, "second", () => net.refuse(a)), button(T.admit, "", () => net.admit(a))); card.append(two); return card;
}));
function renderLobby() {
  const {phase} = room, inside = phase === "lobby", ready = !net.host || net.ready;
  $("lobby-title").textContent = net.lost ? T.lost : phase === "connect" ? T.searching : phase === "ask" ? T.asked : net.host ? ready ? T.yourRace : T.opening : T.youreIn;
  $("code-card").hidden = !ready; redraw("lobby-code", room.code, () => bricks(room.code)); $("lobby-code").setAttribute("aria-label", T.code([...room.code].join(" ")));
  $("wait").hidden = inside && ready && !net.lost; $("invite-open").hidden = !net.host; if (net.host) showGuests();
  const mine = room.players.find(p => p.id === me); $("lobby-note").textContent = net.host ? T.codeNote : !inside ? room.hint || "" : mine?.ready ? T.hostWillStart : T.readyNote;
  $("people-card").hidden = $("options-card").hidden = $("pet-card").hidden = !inside;
  showRequests(net.host && inside ? net.asking() : []);
  redraw("people", [room.players.map(p => [p.id, p.name, p.online, p.ready, petOf(p)]), me, net.host], () => [...Array(SEATS).keys()].map(id => {
    const p = room.players.find(p => p.id === id), stall = make("div", `stall p${id}${p ? " full" : ""}${p && !p.online ? " off" : ""}`);
    if (!p) { stall.append(make("span", "free", T.free)); return stall; }
    stall.append(GAME.face(id, petOf(p)), make("span", "name", p.name), make("small", "", !p.online ? T.offline : id === me ? T.you : id === 0 ? T.host : p.ready ? T.ready : T.notReady));
    if (id && p.ready) { const tick = make("span", "set"); tick.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19.500 7"/></svg>'; stall.append(tick); }
    if (net.host && id) { const b = button("", "out", () => net.remove(p)); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>'; b.setAttribute("aria-label", T.kick(p.name)); stall.append(b); }
    return stall;
  }));
  $("options").hidden = !net.host; $("summary").hidden = net.host;
  const o = room.options, enough = room.players.filter(p => p.online).length > 1, late = unready(); $("summary").textContent = T.summary(o);
  if (net.host) for (const [k, v] of Object.entries(o)) showSetting(k, v);
  for (const [k, {only}] of Object.entries(OPTIONS)) if (only) $("options").querySelector(`[data-option="${k}"]`).hidden = !o[only];
  $("start-race").hidden = !net.host; $("start-race").disabled = !enough || !ready || !!late.length; $("start-race").textContent = !enough ? T.waiting : late.length ? T.waitFor(late.map(p => p.name)) : T.startRace;
  $("ready").hidden = net.host || !inside; $("ready").disabled = !!net.lost; $("ready").setAttribute("aria-pressed", !!mine?.ready); $("ready").textContent = mine?.ready ? T.imReady : T.getReady;
}

/* ---------- Knöpfe ---------- */
const SETTINGS = GAME.settings || `${GAME.id}-einstellungen`, NAMED = `${GAME.id}-name`, myName = () => { const n = cleanName($("name").value); $("name").value = n; try { localStorage.setItem(NAMED, n); } catch (e) {} return n; };
/* label: Beschriftung, ohne sie gibt es nichts einzustellen. more: steht unter „Mehr einstellen“. only: gilt nur, wenn die genannte Einstellung an ist */
for (const [key, o] of Object.entries(OPTIONS)) if (o.label) {
  const set = setting(key, o, key, value => { if (!net?.host || room.phase !== "lobby") return; room.options = {...room.options, [key]: value}; try { localStorage.setItem(SETTINGS, JSON.stringify(room.options)); } catch (e) {} net.change(); });
  if (o.more) $("more").append(set); else if ($("more")) $("more").before(set); else $("options").append(set);
}
$("create").onclick = () => { if (!usable()) return; awake(); let kept = {}; try { kept = parse(localStorage.getItem(SETTINGS)); } catch (e) {} settings = cleanOptions(kept); openLobby(myName()); };
$("join").onsubmit = e => {
  e.preventDefault(); if ($("create").disabled) return; if (step === "host") return $("create").click(); if (!usable()) return; const code = $("code").value.trim();
  if (!/^\d{4}$/.test(code)) { $("error").textContent = T.badCode; $("error").hidden = false; return; }
  $("code").blur(); awake(); enterLobby(code, myName(), undefined, code === INVITED[1] ? INVITED[2] : undefined);
};
$("code").oninput = () => { const v = $("code").value.replace(/\D/g, "").slice(0, 4); if (v !== $("code").value) $("code").value = v; drawCode(); };
$("be-host").onclick = () => choose("host"); $("be-guest").onclick = () => choose("guest"); $("back").onclick = () => { if (step) choose(step === "multi" ? null : "multi"); else location.href = new URL("../", location.href).href; }; $("multi-go").onclick = () => choose("multi");
$("resume-drop").onclick = async () => { if (!await confirmed(recall()?.role === "host" ? T.dropHost : T.dropGuest, T.drop)) return; remember(null); GAME.forget(); showHome(); };
$("resume-go").onclick = () => { const s = recall(); if (!s || !usable()) return showHome(); awake(); if (s.role === "host" && s.room) openLobby("", s); else enterLobby(s.code, s.name, s.token); };
$("start-race").onclick = () => { awake(); net.start(); };
$("ready").onclick = () => { awake(); net.prepare(!room.players.find(p => p.id === me)?.ready); };
$("again").onclick = () => net.lobby();
$("leave-lobby").onclick = $("leave-result").onclick = async () => { if (net.host && room.players.length > 1 && !await confirmed(T.closeLobby, T.close)) return; if (net) quit(); };
$("leave-game").onclick = async () => { if (await confirmed(net.host ? T.endRace : T.quitRace, net?.host ? T.end : T.leave) && net) quit(); };
$("result").addEventListener("cancel", e => e.preventDefault());
/* Die eigene Figur wählen: beim Beitreten und in der Lobby */
function showPet() { GAME.showing(); for (const i of document.querySelectorAll(".pets input")) i.checked = i.value === pet; }
document.querySelectorAll(".pets").forEach((box, n) => {
  for (const kind of Object.keys(PETS)) {
    const label = make("label"), input = make("input"), face = make("span"); input.type = "radio"; input.name = `pet${n}`; input.value = kind; input.setAttribute("aria-label", GAME.label?.(kind) ?? T.pets[kind]);
    face.append(...GAME.pick?.(kind) ?? [GAME.face(0, kind), make("b", "", T.pets[kind])]); label.append(input, face); box.append(label);
    input.onchange = () => { pet = kind; try { localStorage.setItem(PET, pet); } catch (e) {} showPet(); if (net) { net.pet(); apply(); } };
  }
});
try { $("name").value = cleanName(localStorage.getItem(NAMED)); } catch (e) {}
