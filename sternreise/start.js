"use strict";
/* Knöpfe, Menüs und der Start */
/* Wurde noch kein Zug gespielt, wird nach einer Änderung sofort neu ausgeteilt. */
const changedSolo = () => soloSettings.size !== SIZE || soloSettings.level !== Rules.LEVEL || soloSettings.goal !== state.goal || soloSettings.extras !== state.extras, untouched = () => !state.count && !state.score && !state.bought;
function refreshSolo() { document.querySelector('#settings [data-option="wait"]').hidden = !soloSettings.tips; $("pending").hidden = !changedSolo() || untouched(); }
for (const [key, o] of Object.entries(SOLO)) {
  const set = make("fieldset"), row = make("div", "choice"); set.dataset.option = key;
  for (const [value, text] of o.values) {
    const label = make("label"), input = make("input"); input.type = "radio"; input.name = `solo-${key}`; input.value = String(value); input.checked = soloSettings[key] === value;
    input.onchange = () => { soloSettings[key] = value; try { localStorage.setItem(SOLO_SETTINGS, JSON.stringify(soloSettings)); } catch (e) {} refreshSolo(); };
    label.append(input, make("span", "", text)); row.append(label);
  }
  set.append(make("legend", "", o.label), row); $(o.game ? "game-options" : "view-options").append(set);
}
$("solo-go").onclick = () => { showPath(); scrollTo(0, 0); }; $("free-go").onclick = openSolo; $("menu").onclick = closeSolo;
$("new").onclick = $("solo-again").onclick = () => {
  if (trail) {
    if (Rules.won(state)) { const from = state.stage; wake(); clearTimeout(sayTimer); clearField(); solo = trail = false; $("solo-again").hidden = true; scrollTo(0, 0); return showPath(from); }
    if (!state.still && (state.count || state.bought) && !Rules.over(state) && !confirm(T.restartLevel(state.bought))) return;
    if (!Rules.over(state) && state.count * 2 >= state.tank) way.tries++; // Wer nach der Hälfte aufgibt, hat den Versuch auch verloren
    wake(); freshLevel(); return dealSolo();
  }
  if ((state.count || state.bought) && !Rules.won(state) && !confirm(T.restartGame)) return; startSolo();
};
$("settings-open").onclick = () => { wake(); refreshSolo(); $("free-only").hidden = trail; $("settings").showModal(); $("settings").scrollTop = 0; };
$("settings").onclick = e => { if (e.target === $("settings") || e.target.closest("[data-close]")) shut($("settings")); };
$("settings").onclose = () => { if (!solo) return; if (!trail && changedSolo() && untouched()) startSolo(); else idle(); };
$("restart").onclick = () => { shut($("settings")); startSolo(); };


for (const [key, o] of Object.entries(OPTIONS)) {
  const set = make("fieldset"), row = make("div", "choice"); set.dataset.option = key;
  for (const [value, text] of o.values) {
    const label = make("label"), input = make("input"); input.type = "radio"; input.name = key; input.value = String(value);
    input.onchange = () => { if (!net?.host || room.phase !== "lobby") return; settings = room.options = {...room.options, [key]: value}; try { localStorage.setItem(SETTINGS, JSON.stringify(settings)); } catch (e) {} net.change(); };
    label.append(input, make("span", "", text)); row.append(label);
  }
  set.append(make("legend", "", o.label), row);
  if (["minutes", "goal", "level"].includes(key)) $("more").before(set); else $("more").append(set);
}
for (const id of ["rules", "looks", "shop"]) $(id).onclick = e => { if (e.target === $(id) || e.target.closest("[data-close]")) shut($(id)); };
$("rules").onclose = $("looks").onclose = $("shop").onclose = () => { if ((solo || race?.dealt) && !busy) idle(); };
/* Unter dem Feld steht nur, was dort ganz hinpasst. Als Erstes weichen Bestmarken, dann die längste Reihe, die Extras bleiben bis zuletzt. */
function fitUnder() {
  if ($("game").hidden) return;
  const space = innerHeight - $("board").getBoundingClientRect().bottom - scrollY - parseFloat(getComputedStyle(document.querySelector("main")).paddingBottom), list = $("game").classList; list.remove("tight", "low", "none");
  $("under").style.marginTop = ""; for (const name of ["tight", "low", "none"]) { if ($("under").offsetHeight <= space + 6) break; list.add(name); }
  $("under").style.marginTop = `${Math.max(0, Math.min(44, (space - $("under").offsetHeight) * .3))}px`; // Ist Platz übrig, sitzt alles etwas tiefer
}
addEventListener("resize", () => {
  fitUnder(); if ($("path").hidden || chart.flight && $("road").clientWidth === chart.W && $("road").clientHeight === chart.H) return; chart.flight?.skip(); drawPath();
});
const sizes = new ResizeObserver(fitUnder); for (const id of ["track", "board"]) sizes.observe($(id));
/* Im Raum gelten die Einstellungen des Hosts, auf der Startseite die üblichen. */
function openRules(e) {
  wake(); const settings = solo ? {...soloSettings, extras: state.extras, goal: state.goal, level: Rules.LEVEL} : room?.options || cleanOptions(), inside = !!room && /^(lobby|race|done)$/.test(room.phase);
  for (const e of document.querySelectorAll("[data-room]")) e.hidden = (e.dataset.room === "yes") !== inside;
  for (const e of document.querySelectorAll("[data-if]")) { const [key, want] = e.dataset.if.split("="); e.hidden = String(settings[key]) !== want; }
  for (const e of document.querySelectorAll("[data-for]")) e.hidden = solo || !$("path").hidden ? e.dataset.for !== "solo" : (!!room || !!step) && e.dataset.for !== "multi"; // Im Menü beides
  $("rule-goal").textContent = T.pts(settings.goal || 0); $("rule-minutes").textContent = T.within(settings.minutes || 0); $("rules").showModal(); $("rules").scrollTop = 0;
  if (e.currentTarget.dataset.help !== undefined) $("connect-help").scrollIntoView();
}
for (const b of [$("help"), ...document.querySelectorAll("[data-rules],[data-help]")]) b.onclick = openRules;
/* Welten: jeder wählt für sich, sie bleibt auf dem Gerät und wird nicht übertragen. */
const tint = () => { document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--bg1").trim(); };
for (const [look, text] of Object.entries(LOOKS)) {
  const label = make("label"), input = make("input"), box = make("span"), sample = make("span", "pv"); sample.dataset.look = look;
  input.type = "radio"; input.name = "look"; input.value = look; input.checked = document.documentElement.dataset.look === look; sample.setAttribute("aria-hidden", "true"); sample.append(...[..."adcb"].map(gem)); box.append(sample, text);
  input.onchange = () => { document.documentElement.dataset.look = look; tint(); try { localStorage.setItem("steinrennen-darstellung", look); } catch (e) {} if (!$("path").hidden) { chart.flight?.skip(); drawPath(); } };
  label.append(input, box); document.querySelector(".looks").append(label);
}
tint();
for (const b of document.querySelectorAll("[data-looks]")) b.onclick = () => { wake(); $("looks").showModal(); };
for (const b of document.querySelectorAll("[data-shop]")) b.onclick = () => openShop(); showCoins();
for (const i of document.querySelectorAll('[name="sounds"]')) { i.checked = (i.value === "an") === loud; i.onchange = () => { loud = i.value === "an"; try { localStorage.setItem(SOUNDS, i.value); } catch (e) {} if (loud) { listen(); sound.goal(); } }; }
$("result").addEventListener("cancel", e => e.preventDefault());
const myName = () => { const n = cleanName($("name").value); $("name").value = n; try { localStorage.setItem("steinrennen-name", n); } catch (e) {} return n; };
$("create").onclick = () => { if (!usable()) return; awake(); try { settings = cleanOptions(parse(localStorage.getItem(SETTINGS))); } catch (e) { settings = cleanOptions(); } openLobby(myName()); };
$("join").onsubmit = e => {
  e.preventDefault(); if ($("create").disabled) return; if (step === "host") return $("create").click(); if (!usable()) return; const code = $("code").value.trim();
  if (!/^\d{4}$/.test(code)) { $("error").textContent = T.badCode; $("error").hidden = false; return; }
  $("code").blur(); awake(); enterLobby(code, myName());
};
$("code").oninput = () => { const v = $("code").value.replace(/\D/g, "").slice(0, 4); if (v !== $("code").value) $("code").value = v; drawCode(); };
$("be-host").onclick = () => choose("host"); $("be-guest").onclick = () => choose("guest"); $("back").onclick = () => choose(step === "multi" ? null : "multi"); $("multi-go").onclick = () => choose("multi");
/* Schriftzug und Himmel */
{ let i = 0; const logo = document.querySelector(".logo");
  for (const word of T.logo) { const line = make("span"); for (const l of word) { const e = make("i", "", l); e.style.setProperty("--c", PARTY[i % PARTY.length]); e.style.setProperty("--i", i++); line.append(e); } logo.append(line); }
  const g = make("span", "gems"); g.append(...[..."dbce"].map(gem)); document.querySelector("#solo-go .art").append(g);
  [["a", 6, 12, 46, 5], ["b", 82, 7, 38, 6], ["d", 88, 60, 54, 7], ["e", -3, 66, 60, 6.5], ["c", 74, 88, 44, 5.5], ["f", 16, 90, 40, 7.5]].forEach(([l, x, y, w, t]) => { const e = gem(l); e.style.cssText = `--x:${x}%;--y:${y}%;--w:${w}px;--t:${t}s`; $("sky").append(e); }); }
/* Die eigene Figur wählen: beim Beitreten und in der Lobby */
function showPet() {
  
  for (const [box, id, run] of [[$("wait"), 0, true], [$("multi-go").firstChild, 1], [$("be-host").firstChild, 0], [$("be-guest").firstChild, 3]]) { const h = racer(id); if (run) h.classList.add("run"); box.replaceChildren(h); }
    for (const i of document.querySelectorAll(".pets input")) i.checked = i.value === pet;
}
document.querySelectorAll(".pets").forEach((box, n) => {
  for (const [kind, p] of Object.entries(PETS)) {
    const label = make("label"), input = make("input"), face = make("span"); input.type = "radio"; input.name = `pet${n}`; input.value = kind; input.setAttribute("aria-label", T.pets[kind]);
    face.append(racer(0, kind), make("b", "", T.pets[kind])); label.append(input, face); box.append(label);
    input.onchange = () => { pet = kind; try { localStorage.setItem(PET, pet); } catch (e) {} showPet(); if (net) { net.pet(); apply(); } };
  }
});
showPet();
$("resume-drop").onclick = () => {
  if (!confirm(recall()?.role === "host" ? T.dropHost : T.dropGuest)) return;
  remember(null); try { localStorage.removeItem(FIELD); } catch (e) {} showHome();
};
$("resume-go").onclick = () => { const s = recall(); if (!s || !usable()) return showHome(); awake(); if (s.role === "host" && s.room) openLobby("", s); else enterLobby(s.code, s.name, s.token); };
$("start-race").onclick = () => { awake(); net.start(); };
$("ready").onclick = () => { awake(); net.prepare(!room.players.find(p => p.id === me)?.ready); };
$("again").onclick = () => net.lobby();
$("leave-lobby").onclick = $("leave-result").onclick = () => { if (net.host && room.players.length > 1 && !confirm(T.closeLobby)) return; quit(); };
$("leave-game").onclick = () => { if (confirm(net.host ? T.endRace : T.quitRace)) quit(); };

useSize(8);
for (const key of Object.keys(T.hurdles)) $("hurdles").append(hurdleRow(key, PICTURE[key]));
/* Zahlen kommen aus den Spielregeln, damit der Text immer dazu passt */
document.querySelectorAll("[data-rule]").forEach(e => { e.textContent = Rules[e.dataset.rule]; });
for (const {kind, title, rows, text} of SHAPE) {
  const row = make("div", "gift"), p = make("p"); row.innerHTML = `${pattern(rows)}<span>${ICON[kind]}</span>`;
  p.append(make("b", "", `${title}: ${NAME[kind]}`), make("br"), text[0].toUpperCase() + text.slice(1)); row.append(p); $("gifts").append(row);
}

try { $("name").value = cleanName(localStorage.getItem("steinrennen-name")); } catch (e) {}
showHome();
