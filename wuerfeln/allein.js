"use strict";
/* Allein, mit oder ohne Bots: Dieses Gerät führt die Partie selbst. Sie bleibt gespeichert, bis sie zu Ende ist oder eine neue beginnt. */
const TABLE = `${GAME.id}-allein`, WISHES = `${GAME.id}-auswahl`;
const SOLO_BOTS = {label: T.botsLabel, start: 2, values: [0, 1, 2, 3, 4, 5].map(n => [n, n ? String(n) : T.noBots])};
let own = null, wish = SOLO_BOTS.start;
try { const n = parse(localStorage.getItem(WISHES)).bots; if (SOLO_BOTS.values.some(([v]) => v === n)) wish = n; } catch (e) {}
try { const k = parse(localStorage.getItem(TABLE)); if (k.version === GAME.version && Lead.valid(k.t) && k.t.g.phase !== "over") own = k.t; } catch (e) {}
const keepTable = () => { try { own ? localStorage.setItem(TABLE, JSON.stringify({version: GAME.version, t: own})) : localStorage.removeItem(TABLE); } catch (e) {} };
const roundOf = g => Math.floor(g.turn / g.cast.length) + 1;

function noteSolo() { $("solo-note").textContent = own ? T.soloOpen(roundOf(own.g)) : T.soloNote; }
function showSolo() {
  solo = true; noteOpen(); view("path"); solo = false; scrollTo(0, 0);
}
function noteOpen() {
  $("open-game").hidden = !own; if (!own) return;
  $("open-name").textContent = T.openName; $("open-note").textContent = T.roundOf(roundOf(own.g), Rules.FIELDS);
}
$("solo-options").append(setting("bots", SOLO_BOTS, "solo-bots", n => { wish = n; try { localStorage.setItem(WISHES, JSON.stringify({bots: n})); } catch (e) {} }));
showSetting("solo-bots", wish);

function startSolo() {
  Coach.stop();
  own = Lead.open({people: [{id: 0, name: cleanName($("name").value) || T.you, pet}], bots: wish});
  keepTable(); enterSolo();
}
function enterSolo() {
  solo = true; if ($("result").open) $("result").close();
  openGame(); view("game"); showGame(own.g); awake(); scrollTo(0, 0);
}
function soloMoved() {
  if (own.g.phase !== "over") { keepTable(); showGame(own.g); return; }
  const g = own.g; own = null; keepTable(); showGame(g);
  setTimeout(() => { if (solo && seen === g) showEnd(g, `allein ${Date.now()}`); }, calm.matches ? 0 : 900);
}
setInterval(() => { if (solo && own && !$("game").hidden && !document.hidden && Lead.tick(own)) soloMoved(); }, 250);

$("solo-go").onclick = showSolo;
$("path-back").onclick = () => { solo = false; showHome(); };
$("solo-resume").onclick = () => { if (own) enterSolo(); };
$("solo-start").onclick = async () => { if (own && !await confirmed(T.dropOld, T.newGame)) return; startSolo(); };
$("menu").onclick = () => { if (solo) { closeGame(); showSolo(); } };
$("fresh").onclick = async () => { if (!solo || own && !await confirmed(T.dropOld, T.newGame)) return; if ($("settings").open) $("settings").close(); startSolo(); };
/* Die Knöpfe unter dem Ergebnis gehören zusammen zur Lobby, allein hierher */
for (const [id, alone] of [["again", startSolo], ["leave-result", () => { $("result").close(); closeGame(); showSolo(); }]]) {
  const together = $(id).onclick; $(id).onclick = () => solo ? alone() : together();
}
