"use strict";
/* Knöpfe, Menüs und der Start */
for (const id of ["rules", "settings"]) $(id).onclick = e => { if (e.target === $(id) || e.target.closest("[data-close]")) shut($(id)); };
for (const b of document.querySelectorAll("[data-rules],[data-help]")) b.onclick = openRules;
$("settings-open").onclick = () => { $("settings").showModal(); $("settings").scrollTop = 0; };
$("fresh").onclick = async () => { if (!solo || run?.score && !run.only && $("finish").hidden && !await confirmed(T.giveUp, T.startOver)) return; if ($("settings").open) $("settings").close(); startSolo(run?.only ? {only: run.only, goal: Infinity} : {}); };
$("throw").onclick = throwPrank;
const mutes = document.querySelectorAll("[data-mute]"), showSound = () => { for (const b of mutes) { b.setAttribute("aria-pressed", loud); b.querySelector("span").textContent = loud ? T.soundOn : T.soundOff; } };
for (const b of mutes) b.onclick = () => { loud = !loud; try { localStorage.setItem(SOUNDS, loud ? "an" : "aus"); } catch (e) {} showSound(); if (loud) { listen(); sound.win(); } }; showSound();
/* Schriftzug und Blitzbirne */
{ const logo = document.querySelector(".logo"); logo.insertAdjacentHTML("afterbegin", `<span class="mascot">${bulbArt("wow")}</span>`); T.logo.forEach((word, n) => { const line = make("span", `line l${n}`); line.append(...[...word].map(l => make("i", "", l))); logo.append(line); }); }
/* Unten auf der Startseite steht die ganze Truppe. Beim Antippen springt eine Figur in die Luft. */
$("crowd").append(...Object.keys(PETS).map((kind, i) => {
  const e = make("span", "fan"); e.style.setProperty("--i", i); e.append(racer(i, kind, i % 2 ? "" : "wow")); e.onpointerdown = () => { sound.good(i); if (!calm.matches) e.firstChild.animate([{transform: "none"}, {transform: "scale(1.14, .82)", offset: .16}, {transform: "translateY(-58%) scale(.92, 1.1) rotate(9deg)", offset: .5}, {transform: "scale(1.1, .88)", offset: .86}, {transform: "none"}], {duration: 520, easing: "ease-out"}); }; return e;
}));
showPet(); showHome(); followInvite();
