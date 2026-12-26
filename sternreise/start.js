"use strict";
/* Knöpfe, Menüs und der Start */
/* Wurde noch kein Zug gespielt, wird nach einer Änderung sofort neu ausgeteilt. */
const changedSolo = () => soloSettings.size !== SIZE || soloSettings.level !== Rules.LEVEL || soloSettings.goal !== state.goal || soloSettings.extras !== state.extras, untouched = () => !state.count && !state.score && !state.bought;
function refreshSolo() { document.querySelector('#settings [data-option="wait"]').hidden = !soloSettings.tips; $("pending").hidden = !changedSolo() || untouched(); }
for (const [key, o] of Object.entries(SOLO)) {
  $(o.game ? "game-options" : "view-options").append(setting(key, o, `solo-${key}`, value => { soloSettings[key] = value; try { localStorage.setItem(SOLO_SETTINGS, JSON.stringify(soloSettings)); } catch (e) {} refreshSolo(); })); showSetting(`solo-${key}`, soloSettings[key]);
}
$("solo-go").onclick = () => { showPath(); scrollTo(0, 0); }; $("free-go").onclick = openSolo; $("menu").onclick = closeSolo;
$("new").onclick = $("solo-again").onclick = async () => {
  if (drag || !solo) return; const open = $("settings"), sure = async text => { if (!await confirmed(text, T.startOver)) return false; if (open.open) open.close(); return solo; };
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

for (const id of ["rules", "looks", "shop"]) $(id).onclick = e => { if (e.target === $(id) || e.target.closest("[data-close]")) shut($(id)); };
$("rules").onclose = $("looks").onclose = $("shop").onclose = () => { if ((solo || race?.dealt) && !busy) idle(); };
/* Unter dem Feld steht nur, was dort ganz hinpasst. Als Erstes weichen Bestmarken, dann die längste Reihe, die Extras bleiben bis zuletzt. */
function fitUnder() {
  if ($("game").hidden) return;
  $("under").style.marginTop = ""; const list = $("game").classList; list.remove("tight", "low", "none"); const space = innerHeight - $("under").getBoundingClientRect().top - scrollY - parseFloat(getComputedStyle(document.querySelector("main")).paddingBottom);
  for (const name of ["tight", "low", "none"]) { if ($("under").offsetHeight <= space + 6) break; list.add(name); }
  $("under").style.marginTop = `${Math.max(0, Math.min(44, (space - $("under").offsetHeight) * .3))}px`; // Ist Platz übrig, sitzt alles etwas tiefer
}
addEventListener("resize", () => {
  fitUnder(); if (state?.goals) fitRow($("goals")); if ($("path").hidden || chart.flight && $("road").clientWidth === chart.W && $("road").clientHeight === chart.H) return; chart.flight?.skip(); drawPath();
});
const sizes = new ResizeObserver(fitUnder); for (const id of ["track", "board"]) sizes.observe($(id));
for (const b of [$("help"), ...document.querySelectorAll("[data-rules],[data-help]")]) b.onclick = openRules;
/* Welten: jeder wählt für sich, sie bleibt auf dem Gerät und wird nicht übertragen. */
for (const [look, text] of Object.entries(LOOKS)) {
  const label = make("label"), input = make("input"), box = make("span"), sample = make("span", "pv"); sample.dataset.look = look;
  input.type = "radio"; input.name = "look"; input.value = look; input.checked = document.documentElement.dataset.look === look; sample.setAttribute("aria-hidden", "true"); sample.append(...[..."adcb"].map(gem)); box.append(sample, text);
  input.onchange = () => { document.documentElement.dataset.look = look; try { localStorage.setItem("steinrennen-darstellung", look); } catch (e) {} if ($("path").hidden) drawSky(); else { chart.flight?.skip(); drawPath(); } };
  label.append(input, box); document.querySelector(".looks").append(label);
}
for (const b of document.querySelectorAll("[data-looks]")) b.onclick = () => { wake(); $("looks").showModal(); };
for (const b of document.querySelectorAll("[data-shop]")) b.onclick = () => openShop(); showCoins();
const mutes = document.querySelectorAll("[data-mute]"), showSound = () => { showSetting("sounds", loud); for (const b of mutes) { b.setAttribute("aria-pressed", loud); b.lastChild.textContent = loud ? T.soundOn : T.soundOff; } };
function setSound(on) { loud = on; try { localStorage.setItem(SOUNDS, on ? "an" : "aus"); } catch (e) {} showSound(); if (on) { listen(); sound.goal(); } }
$("sound-option").append(setting("sounds", {label: T.sounds, values: YES_NO}, "sounds", setSound)); for (const b of mutes) b.onclick = () => setSound(!loud); showSound();
/* Schriftzug */
{ let i = 0; const logo = document.querySelector(".logo");
  for (const word of T.logo) { const line = make("span"); for (const l of word) { const e = make("i", "", l); e.style.setProperty("--c", PARTY[i++ % PARTY.length]); line.append(e); } logo.append(line); }
  const g = make("span", "gems"); g.append(...[..."dbce"].map(gem)); document.querySelector("#solo-go .art").append(g); }
$("tank").onclick = () => { if (drag || !state?.goals) return; clearTimeout(sayTimer); say("", state.still ? T.riddleTask(gauge) : T.tankNote(gauge, Rules.REFILL)); sayTimer = setTimeout(hint, 4000); };

useSize(8);
showPet(); showHome(); followInvite();
