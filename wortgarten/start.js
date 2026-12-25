"use strict";
/* Knöpfe, Menüs und der Start */
/* Wurde noch kein Wort gespielt, wird nach einer Änderung sofort neu ausgeteilt. */
const changedSolo = () => soloSettings.size !== SIZE || soloSettings.level !== Rules.LEVEL || soloSettings.goal !== state.goal || soloSettings.extras !== state.extras, untouched = () => !state.count && !state.score && !state.bought;
function refreshSolo() { document.querySelector('#settings [data-option="wait"]').hidden = !soloSettings.tips; $("pending").hidden = !changedSolo() || untouched(); }
for (const [key, o] of Object.entries(SOLO)) {
  $(o.game ? "game-options" : "view-options").append(setting(key, o, `solo-${key}`, value => { soloSettings[key] = value; try { localStorage.setItem(SOLO_SETTINGS, JSON.stringify(soloSettings)); } catch (e) {} refreshSolo(); })); showSetting(`solo-${key}`, soloSettings[key]);
}
$("solo-go").onclick = () => { showPath(); scrollTo(0, 0); }; $("free-go").onclick = openSolo; $("menu").onclick = closeSolo;
$("new").onclick = $("solo-again").onclick = async () => {
  if (drag || !solo) return; const open = $("settings"), sure = async text => { if (!await confirmed(text, T.startOver)) return false; if (open.open) open.close(); return solo; }; wrapUp();
  if (trail) {
    if (Rules.won(state)) return closeSolo(); if (!state.still && (state.count || state.bought) && !Rules.over(state) && !await sure(T.restartLevel(state.bought))) return;
    if (!Rules.over(state) && state.count * 2 >= state.tank) way.tries++; // Wer nach der Hälfte aufgibt, hat den Versuch auch verloren
    if (open.open) open.close(); wake(); freshLevel(); return dealSolo();
  }
  if ((state.count || state.bought) && !Rules.won(state) && !await sure(T.restartGame)) return; if (open.open) open.close(); startSolo();
};
$("settings-open").onclick = () => { if (drag) return; wake(); if (solo) refreshSolo(); $("settings").showModal(); $("settings").scrollTop = 0; };
$("settings").onclick = e => { if (e.target === $("settings") || e.target.closest("[data-close]")) shut($("settings")); };
$("settings").onclose = () => { if (busy || !solo) return; if (!trail && changedSolo() && untouched()) startSolo(); else idle(); };
$("restart").onclick = () => { shut($("settings")); startSolo(); };

for (const [key, o] of Object.entries(OPTIONS)) {
  const set = setting(key, o, key, value => { if (!net?.host || room.phase !== "lobby") return; settings = room.options = {...room.options, [key]: value}; try { localStorage.setItem(SETTINGS, JSON.stringify(settings)); } catch (e) {} net.change(); });
  if (["minutes", "goal", "level"].includes(key)) $("more").before(set); else $("more").append(set);
}
for (const id of ["rules", "looks", "shop"]) $(id).onclick = e => { if (e.target === $(id) || e.target.closest("[data-close]")) shut($(id)); };
$("rules").onclose = $("looks").onclose = $("shop").onclose = () => { if ((solo || race?.dealt) && !busy) idle(); };
/* Wie viel Platz unter dem Feld bleibt, bestimmt die Größe der Wörteranzeige. Allein weichen erst die Wörter, dann das längste Wort. Die Extras bleiben bis zuletzt. */
function fitWords() {
  if ($("game").hidden) return; $("under").style.marginTop = ""; $("game").classList.remove("wordless", "low", "none");
  if (solo) {
    const list = $("game").classList, u = $("under"), space = innerHeight - $("board").getBoundingClientRect().bottom - scrollY - parseFloat(getComputedStyle(document.querySelector("main")).paddingBottom); list.remove("small", "line"); list.add("wordless");
    for (const name of ["low", "none"]) { if (u.offsetHeight <= space + 6) break; list.add(name); } if (list.contains("low")) return;
    const rows = Math.min(4, Math.floor((space - u.offsetHeight - 9) / 29)); if (rows > 0) { list.remove("wordless"); $("game").style.setProperty("--rows", rows); } u.style.marginTop = `${Math.max(0, Math.min(26, (space - u.offsetHeight - (rows > 0 ? 9 + 29 * rows - $("last").offsetHeight : 0)) * .4))}px`; return;
  }
  const space = innerHeight - $("board").getBoundingClientRect().bottom - scrollY, list = $("game").classList;
  list.toggle("small", space >= 80 && space < 175); list.toggle("line", space < 80);
  $("game").style.setProperty("--rows", Math.max(1, Math.floor((space - 52) / 27)));
}
addEventListener("resize", () => { fitWords(); if (!$("path").hidden && !chart.flight) drawPath(); });
const sizes = new ResizeObserver(fitWords); for (const id of ["track", "board"]) sizes.observe($(id));
/* Im Raum gelten die Einstellungen des Hosts, auf der Startseite die üblichen. */
function openRules(e) {
  wake(); const settings = solo ? {...soloSettings, extras: state.extras, goal: state.goal, level: Rules.LEVEL} : room?.options || cleanOptions(), inside = !!room && /^(lobby|race|done)$/.test(room.phase);
  for (const e of document.querySelectorAll("[data-room]")) e.hidden = (e.dataset.room === "yes") !== inside;
  for (const e of document.querySelectorAll("[data-if]")) { const [key, want] = e.dataset.if.split("="); e.hidden = String(settings[key]) !== want; }
  for (const e of document.querySelectorAll("[data-for]")) e.hidden = solo ? e.dataset.for !== "solo" : (!!room || !!step) && e.dataset.for !== "multi"; // Im Menü beides
  $("rule-goal").textContent = T.pts(settings.goal || 0); $("rule-minutes").textContent = T.within(settings.minutes || 0); $("rules").showModal(); $("rules").scrollTop = 0;
  if (e.currentTarget.dataset.help !== undefined) $("connect-help").scrollIntoView();
}
for (const b of [$("help"), ...document.querySelectorAll("[data-rules],[data-help]")]) b.onclick = openRules;
/* Darstellung: jeder wählt für sich, sie bleibt auf dem Gerät und wird nicht übertragen. */
for (const [look, text] of Object.entries(T.styles)) {
  const label = make("label"), input = make("input"), box = make("span"), sample = make("span", `pv ${look}`);
  input.type = "radio"; input.name = "look"; input.value = look; input.checked = document.documentElement.dataset.look === look; sample.setAttribute("aria-hidden", "true"); sample.append(...bricks(T.sampleWord)); box.append(sample, text);
  input.onchange = () => { document.documentElement.dataset.look = look; try { localStorage.setItem("wortregen-darstellung", look); } catch (e) {} };
  label.append(input, box); document.querySelector(".looks").append(label);
}
for (const [value, text] of [["", T.auto(SEASONS[seasonOf()])], ...Object.entries(SEASONS)]) {
  const label = make("label"), input = make("input"); input.type = "radio"; input.name = "season"; input.value = value; input.checked = chosenSeason() === value;
  input.onchange = () => { document.documentElement.dataset.season = value || seasonOf(); try { localStorage.setItem("wortregen-thema", value); } catch (e) {} showStar(); if ($("path").hidden) drawScene(); else drawPath(); if (state?.goals && solo) showGoals(); };
  label.append(input, make("span", "", text)); document.querySelector(".seasons").append(label);
}
showStar();
for (const i of document.querySelectorAll('[name="stones"]')) {
  i.checked = (i.value === "weiss") === ("plain" in document.documentElement.dataset);
  i.onchange = () => { document.documentElement.toggleAttribute("data-plain", i.value === "weiss"); try { localStorage.setItem("wortregen-steine", i.value); } catch (e) {} };
}
const mutes = document.querySelectorAll("[data-mute]"), showSound = () => { showSetting("sounds", loud); for (const b of mutes) { b.setAttribute("aria-pressed", loud); b.lastChild.textContent = loud ? T.soundOn : T.soundOff; } };
function setSound(on) { loud = on; try { localStorage.setItem(SOUNDS, on ? "an" : "aus"); } catch (e) {} showSound(); if (on) { listen(); chime(9); chime(12, .1); } }
$("sound-option").append(setting("sounds", {label: T.sounds, values: YES_NO}, "sounds", setSound)); for (const b of mutes) b.onclick = () => setSound(!loud); showSound();
for (const b of document.querySelectorAll("[data-looks]")) b.onclick = () => { wake(); $("looks").showModal(); };
for (const b of document.querySelectorAll("[data-shop]")) b.onclick = () => openShop(); showCoins();
/* Beim ersten Start: Stil und Steine wählen, das Feld in der Mitte zeigt sofort, wie es aussieht. Gespeichert wird wie unter „Darstellung“, dort lässt es sich ändern. */
const SETUP = "wortregen-eingerichtet", SAMPLE = T.sample, SHOWN = 48; // SHOWN: Dieser Stein der Vorschau ist der besondere;
const isFresh = () => { try { return localStorage.getItem(SETUP) === null && !recall(); } catch (e) { return false; } }; // Ein laufendes Rennen geht vor
function setupStep(second) {
  $("setup-look").hidden = second; $("setup-stones").hidden = !second; $("setup-back").hidden = !second;
  $("setup-title").textContent = second ? T.askStones : T.askLook; $("setup-next").textContent = second ? T.letsGo : T.next;
  if (second) $("setup-stones").querySelector("span").textContent = document.documentElement.dataset.look === "mono" ? T.grey : T.colored;
}
function openSetup() {
  for (const name of ["look", "stones"]) for (const twin of document.querySelectorAll(`#looks [name="${name}"]`)) {
    const label = make("label"), input = make("input"); input.type = "radio"; input.name = `setup-${name}`; input.value = twin.value; input.checked = twin.checked;
    input.onchange = () => { twin.checked = true; twin.onchange(); }; label.append(input, make("span", "", twin.nextElementSibling.lastChild.data)); $(`setup-${name}`).firstElementChild.append(label);
  }
  [...SAMPLE].forEach((l, c) => { const t = makeTile(l); place(t, c); $("sample-field").append(t); });
  const star = $("sample-field").children[SHOWN], art = make("span", "star"); art.innerHTML = STARS[document.documentElement.dataset.season].art; star.classList.add("special"); star.querySelector("small").textContent = Rules.STAR; star.firstChild.append(art);
  $("home").hidden = true; $("setup").hidden = false; setupStep(false);
}
$("setup-back").onclick = () => slide($("setup-stones"), $("setup-look"), true, () => setupStep(false));
$("setup-next").onclick = () => {
  if (landed) return; if ($("setup-stones").hidden) return slide($("setup-look"), $("setup-stones"), false, () => setupStep(true));
  for (const i of document.querySelectorAll("#looks :is([name=look],[name=stones]):checked")) i.onchange(); // Auch die unveränderte Wahl speichern
  try { localStorage.setItem(SETUP, "1"); } catch (e) {} showHome(); scrollTo(0, 0); setTimeout(() => $("sample-field").replaceChildren(), 500);
};
$("result").addEventListener("cancel", e => e.preventDefault());
const myName = () => { const n = cleanName($("name").value); $("name").value = n; try { localStorage.setItem("wortrennen-name", n); } catch (e) {} return n; };
$("create").onclick = () => { if (!usable()) return; awake(); try { settings = cleanOptions(parse(localStorage.getItem(SETTINGS))); } catch (e) { settings = cleanOptions(); } openLobby(myName()); };
$("join").onsubmit = e => {
  e.preventDefault(); if ($("create").disabled) return; if (step === "host") return $("create").click(); if (!usable()) return; const code = $("code").value.trim();
  if (!/^\d{4}$/.test(code)) { $("error").textContent = T.badCode; $("error").hidden = false; return; }
  $("code").blur(); awake(); enterLobby(code, myName());
};
$("code").oninput = () => { const v = $("code").value.replace(/\D/g, "").slice(0, 4); if (v !== $("code").value) $("code").value = v; drawCode(); };
$("be-host").onclick = () => choose("host"); $("be-guest").onclick = () => choose("guest"); $("back").onclick = () => choose(step === "multi" ? null : "multi"); $("multi-go").onclick = () => choose("multi");
for (const word of T.logo) { const line = make("span"); line.append(...bricks(word)); document.querySelector(".logo").append(line); }
{ const e = make("b"); e.id = "logo-pet"; const c = make("b"); c.id = "logo-cloud"; c.innerHTML = document.querySelector("#solo-go .art").innerHTML; document.querySelector(".logo span").append(e, c); }
/* Die eigene Figur wählen: beim Beitreten und in der Lobby */
function showPet() {
  document.documentElement.dataset.pet = pet;
  for (const [box, id, run] of [[$("logo-pet"), 1, true], [$("wait"), 0, true], [$("multi-go").firstChild, 1], [$("be-host").firstChild, 0], [$("be-guest").firstChild, 3]]) { const h = horse(id); if (run) h.classList.add("run"); box.replaceChildren(h); }
  for (const e of document.querySelectorAll("[data-pet-text]")) e.textContent = T.pets[pet][e.dataset.petText];
  for (const i of document.querySelectorAll(".pets input")) i.checked = i.value === pet;
}
document.querySelectorAll(".pets").forEach((box, n) => {
  for (const [kind, p] of Object.entries(PETS)) {
    const label = make("label"), input = make("input"), face = make("span"), food = make("i"); input.type = "radio"; input.name = `pet${n}`; input.value = kind; input.setAttribute("aria-label", T.petLabel(T.pets[kind]));
    food.innerHTML = p.snack; face.append(horse(0, kind), food, make("b", "", T.pets[kind].name)); label.append(input, face); box.append(label);
    input.onchange = () => { pet = kind; try { localStorage.setItem(PET, pet); } catch (e) {} showPet(); if (net) { net.pet(); apply(); } };
  }
});
showPet();
$("resume-drop").onclick = async () => {
  if (!await confirmed(recall()?.role === "host" ? T.dropHost : T.dropGuest, T.drop)) return;
  remember(null); try { localStorage.removeItem(FIELD); } catch (e) {} showHome();
};
$("resume-go").onclick = () => { const s = recall(); if (!s || !usable()) return showHome(); awake(); if (s.role === "host" && s.room) openLobby("", s); else enterLobby(s.code, s.name, s.token); };
$("start-race").onclick = () => { awake(); net.start(); };
$("ready").onclick = () => { awake(); net.prepare(!room.players.find(p => p.id === me)?.ready); };
$("again").onclick = () => net.lobby();
$("leave-lobby").onclick = $("leave-result").onclick = async () => { if (net.host && room.players.length > 1 && !await confirmed(T.closeLobby, T.close)) return; if (net) quit(); };
$("leave-game").onclick = async () => { if (await confirmed(net.host ? T.endRace : T.quitRace, net?.host ? T.end : T.leave) && net) quit(); };

useSize(8);
/* Zahlen kommen aus den Spielregeln, damit der Text immer dazu passt */
document.querySelectorAll("[data-rule]").forEach(e => { e.textContent = Rules[e.dataset.rule]; });
for (const kind of [Rules.ROCKET, Rules.BOMB, Rules.STORM, Rules.MINI]) {
  const row = make("div", "gift"), p = document.createElement("p");
  row.innerHTML = ICON[kind]; p.append(make("b", "", NAME[kind]), document.createElement("br"), T.gifts[kind]); row.append(p); $("gifts").append(row);
}
for (const key of Object.keys(T.hurdles)) $("hurdles").append(hurdleRow(key, THING[PICTURE[key]]));
for (let i = 0; i < 22; i++) { const e = make("i"); e.style.cssText = `--x:${around(-2, 104).toFixed(1)}%;--z:${around(.7, 1.3).toFixed(2)};--w:${around(-10, 0).toFixed(2)}s`; $("weather").append(e); }
for (const id of ["tank", "rover"]) $(id).prepend(document.querySelector("#solo-go .cloudy").cloneNode(true));
$("tank").onclick = () => { if (drag || !state?.goals) return; clearTimeout(sayTimer); say("", state.still ? T.riddleTask(gauge) : T.tankNote(gauge, Rules.RAINBOW_AT)); sayTimer = setTimeout(hint, 4000); };

try { $("name").value = cleanName(localStorage.getItem("wortrennen-name")); } catch (e) {}
for (const b of [$("create"), $("enter"), $("resume-go"), $("solo-go")]) b.disabled = true;
drawScene(); if (isFresh()) openSetup(); else showHome();
delete document.documentElement.dataset.fresh;
(async () => {
  try { await later(); const mine = ["common", "hard", "easy"].map(k => readWords(WORDS[k])); list = await loadWords(mine.flat()); lex = Rules.lexicon(list, ...mine); WORDS = null; }
  catch (e) { $("error").textContent = T.noWords; $("error").hidden = false; return; }
  for (const b of [$("create"), $("enter"), $("resume-go"), $("solo-go")]) b.disabled = false;
  sow();
})();
