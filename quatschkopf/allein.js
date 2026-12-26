"use strict";
/* ---------- Allein ----------
   Derselbe Chat, nur ohne Verbindung: Dieses Gerät führt ihn selbst, und alle anderen sind automatische Kontakte. Er bleibt gespeichert, bis er zu Ende ist oder ein neuer beginnt. */
const TABLE = `${GAME.id}-allein`, WISHES = `${GAME.id}-auswahl`; let own = null, wishes = {friends: ["oma", "kevin", "chef"], goal: 5, wild: true};
try { const k = parse(localStorage.getItem(WISHES)), friends = Array.isArray(k.friends) ? Lead.KINDS.filter(b => k.friends.includes(b)) : []; if (friends.length > 1 && friends.length < 8) wishes.friends = friends; for (const o of ["goal", "wild"]) if (OPTIONS[o].values.some(([x]) => x === k[o])) wishes[o] = k[o]; } catch (e) {}
const keepWishes = () => { try { localStorage.setItem(WISHES, JSON.stringify(wishes)); } catch (e) {} }, keepTable = () => { try { own ? localStorage.setItem(TABLE, JSON.stringify({version: GAME.version, t: own})) : localStorage.removeItem(TABLE); } catch (e) {} };
/* Ein gespeicherter Chat gilt nur, wenn jede Karte noch da ist, wo sie hingehört. */
try { const k = parse(localStorage.getItem(TABLE)); if (k.version === GAME.version && Rules.valid(k.t.g) && k.t.g.phase !== "over") own = k.t; } catch (e) {}
function noteSolo() { $("solo-note").textContent = own ? T.soloOpen(titleOf(own.g)) : T.soloNote; }
function showSolo() { solo = true; noteFriends(); noteOpen(); view("path"); solo = false; scrollTo(0, 0); }
function noteOpen() { const g = own?.g; $("open-chat").hidden = !g; if (!g) return; const mine = g.cast.find(p => p.id === 0).pins, best = Math.max(...g.cast.map(p => p.pins)); $("open-name").textContent = titleOf(g); $("open-note").textContent = mine >= best && mine ? T.leading(mine, g.goal) : T.standing(mine, best, g.goal); }

/* Kontakte auswählen, dazu dieselben Einstellungen wie in der Gruppe */
$("contacts").append(...Lead.KINDS.map(kind => { const label = make("label"), input = make("input"), row = make("span"), text = make("span"); input.type = "checkbox"; input.value = kind; input.onchange = () => { wishes.friends = Lead.KINDS.filter(k => k === kind ? input.checked : wishes.friends.includes(k)); keepWishes(); noteFriends(); }; text.append(make("b", "", T.bots[kind].name), make("small", "", T.bots[kind].likes)); row.append(face(0, kind), text); row.insertAdjacentHTML("beforeend", TICKART); label.append(input, row); return label; }));
for (const key of ["goal", "wild"]) { $("solo-options").append(setting(key, OPTIONS[key], `solo-${key}`, value => { wishes[key] = value; keepWishes(); })); showSetting(`solo-${key}`, wishes[key]); }
function noteFriends() { const n = wishes.friends.length; for (const i of document.querySelectorAll("#contacts input")) { i.checked = wishes.friends.includes(i.value); i.disabled = i.checked ? n < 3 : n > 6; } }

function startSolo() { own = Lead.open({people: [{id: 0, name: cleanName($("name").value) || T.you, pet}], bots: wishes.friends, goal: wishes.goal, wild: wishes.wild, used: oldPiles(), easy: true}); keepTable(); enterSolo(); }
function enterSolo() { solo = true; if ($("result").open) $("result").close(); openChat(); view("game"); show(lookNow()); awake(); scrollTo(0, 0); }
function soloMoved() { if (own.g.phase === "over") { const v = lookNow(); keepPiles(own); own = null; keepTable(); show(v); setTimeout(() => { if (solo && seen === v) showEnd(v, `allein ${Date.now()}`); }, calm.matches ? 0 : 500); return; } keepTable(); show(lookNow()); }
setInterval(() => { if (solo && own && !$("game").hidden && !document.hidden && Lead.tick(own)) soloMoved(); }, 250);
$("solo-go").onclick = showSolo; $("path-back").onclick = () => { solo = false; showHome(); }; $("solo-resume").onclick = () => { if (own) enterSolo(); };
$("solo-start").onclick = async () => { if (own && !await confirmed(T.dropOld, T.newChat)) return; startSolo(); };
$("menu").onclick = () => { if (solo) { closeChat(); showSolo(); } }; // Der Chat bleibt gespeichert, deshalb fragt niemand nach
$("fresh").onclick = async () => { if (!solo || own && !await confirmed(T.dropOld, T.newChat)) return; if ($("settings").open) $("settings").close(); startSolo(); };
/* Die Knöpfe unter dem Ergebnis gehören in der Gruppe zur Lobby, allein hierher. */
for (const [id, alone] of [["again", startSolo], ["leave-result", () => { $("result").close(); closeChat(); showSolo(); }]]) { const together = $(id).onclick; $(id).onclick = () => solo ? alone() : together(); }
