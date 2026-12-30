"use strict";
/* Allein, mit oder ohne Bots: Dieses Gerät führt die Partie selbst. Sie bleibt gespeichert, bis sie zu Ende ist oder eine neue beginnt. */
const TABLE = `${GAME.id}-allein`, WISHES = `${GAME.id}-auswahl`;
const SOLO_BOTS = {label: T.botsLabel, start: 2, values: [1, 2, 3].map(n => [n, String(n)])};
const SOLO_RULE = {label: T.ruleLabel, start: "classic", values: RULES};
let own = null;
const wish = {bots: SOLO_BOTS.start, rule: SOLO_RULE.start};
/* Ein alter Eintrag kennt nur die Bots */
try { const w = parse(localStorage.getItem(WISHES)); for (const [key, o] of [["bots", SOLO_BOTS], ["rule", SOLO_RULE]]) if (o.values.some(([v]) => v === w[key])) wish[key] = w[key]; } catch (e) {}
/* Auch Partien aus früheren Fassungen laden weiter, ob sie taugen, prüft die Leitung */
try { const k = parse(localStorage.getItem(TABLE)); if (k.version >= 1 && k.version <= GAME.version && Lead.valid(k.t) && k.t.g.phase !== "over") own = k.t; } catch (e) {}
const keepTable = () => { try { own ? localStorage.setItem(TABLE, JSON.stringify({version: GAME.version, t: own})) : localStorage.removeItem(TABLE); } catch (e) {} };

function noteSolo() { $("solo-note").textContent = own ? T.soloOpen(own.g.turn + 1) : T.soloNote; }
function showSolo() {
  solo = true; noteOpen(); view("path"); solo = false; scrollTo(0, 0);
}
function noteOpen() {
  $("open-game").hidden = !own; if (!own) return;
  $("open-name").textContent = T.openName; $("open-note").textContent = T.openNote(own.g.rule === "russian" ? T.russian : T.classic, own.g.turn + 1);
}
for (const [key, o] of [["bots", SOLO_BOTS], ["rule", SOLO_RULE]]) {
  $("solo-options").append(setting(key, o, `solo-${key}`, value => { wish[key] = value; try { localStorage.setItem(WISHES, JSON.stringify(wish)); } catch (e) {} }));
  showSetting(`solo-${key}`, wish[key]);
}

function startSolo() {
  own = Lead.open({people: [{id: 0, name: cleanName($("name").value) || T.you, pet}], bots: wish.bots, rule: wish.rule});
  keepTable(); enterSolo();
}
function enterSolo() {
  solo = true; if ($("result").open) $("result").close();
  openGame(); view("game"); showGame(own.g); awake(); scrollTo(0, 0);
}
function soloMoved() {
  if (own.g.phase !== "over") { keepTable(); showGame(own.g); return; }
  const g = own.g; own = null; keepTable(); showGame(g);
  quiet().then(() => setTimeout(() => { if (solo && seen === g) showEnd(g, `allein ${Date.now()}`); }, 600));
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
