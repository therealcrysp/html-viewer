"use strict";
/* Knöpfe, Menüs und der Start */
for (const b of document.querySelectorAll("[data-rules],[data-help]")) b.onclick = openRules;
/* Die Knöpfe oben links sind unsichtbar, beendet wird über das Menü */
$("end").onclick = () => { $("settings").close(); $(solo ? "menu" : "leave-game").click(); };
$("settings-open").onclick = () => { $("settings").showModal(); $("settings").scrollTop = 0; };
const mutes = document.querySelectorAll("[data-mute]"), showSound = () => { for (const b of mutes) { b.setAttribute("aria-pressed", loud); b.querySelector("span").textContent = loud ? T.soundOn : T.soundOff; } };
for (const b of mutes) b.onclick = () => { loud = !loud; try { localStorage.setItem(SOUNDS, loud ? "an" : "aus"); } catch (e) {} showSound(); if (loud) { listen(); sound.turn(); } }; showSound();
/* Schriftzug aus Würfelsteinen und ein fröhlicher Würfel */
{
  const logo = document.querySelector(".logo"), line = make("span", "line");
  line.append(...bricks(T.logo)); logo.append(face(1, "krone"), line);
}
Coach.start(); showPet(); showHome(); followInvite();
