"use strict";
/* Kleine Helfer, die beide Spiele brauchen */
fillTexts();
const $ = id => document.getElementById(id);
/* Der Rahmen um das aktive Element erscheint nur bei Bedienung mit der Tastatur. Safari zeigt ihn sonst auch nach dem Tippen. */
addEventListener("keydown", e => { if (e.key === "Tab" || e.key.startsWith("Arrow")) document.documentElement.dataset.keys = ""; }, true);
addEventListener("pointerdown", () => { delete document.documentElement.dataset.keys; }, true);
const calm = matchMedia("(prefers-reduced-motion:reduce)"), pause = ms => new Promise(done => setTimeout(done, calm.matches ? 0 : ms));
const whole = n => Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0;
const parse = text => { try { return JSON.parse(text) || {}; } catch (e) { return {}; } };
const make = (tag, className, text) => { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; };
const button = (text, className, action) => { const b = make("button", className, text); b.type = "button"; b.onclick = action; return b; };
/* Rückt die Einträge einer Zeile zusammen, bis sie hineinpassen: erst enger (tight), dann mit dem Bild über der Zahl (tower) */
function fitRow(box) { for (const size of ["", "tight", "tower"]) { box.className = size; if (box.scrollWidth <= box.clientWidth) return; } }
/* Hält den Bildschirm an, wenn der Browser es erlaubt */
let lock = null;
async function awake() { try { if (!lock || lock.released) lock = await navigator.wakeLock.request("screen"); } catch (e) {} }
document.addEventListener("visibilitychange", () => { if (!document.hidden && net) awake(); });
const usable = () => { $("error").hidden = true; if (window.RTCPeerConnection) return true; $("error").textContent = T.noRtc; $("error").hidden = false; return false; };
