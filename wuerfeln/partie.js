"use strict";
/* Die Partie auf dem Bildschirm, allein wie zusammen: gezeigter Stand, eigene Auswahl, Seitenwechsel und Kopfzeile. */
let seen = null, draft = null, busy = null, mode = null, peek = false, benched = false;
const myId = () => solo ? 0 : me;
const mine = g => g.phase === "roll" && Rules.active(g).id === myId();
const shownPlace = g => draft && draft.turn === g.turn && draft.toss === g.toss ? draft.place : g.place;
const keyOf = g => `${g.turn}.${g.toss}.${g.kept}.${g.phase}`;
const locked = () => !!busy && busy.key === keyOf(seen) && Date.now() < busy.until;

/* Die eigene Auswahl gilt nur, solange sie zum Stand passt: derselbe Wurf, nichts zurück auf den Filz, keine Vertretung */
const stale = g => draft.turn !== g.turn || draft.toss !== g.toss 
  || draft.place.some((spot, i) => spot === "table" && g.place[i] !== "table");

/* Von selbst: Gewürfelt wird am Tisch, eingetragen auf dem Block. Von Hand gewechselt gilt bis zum nächsten Mal,
   beim Zuschauen bleibt der Block, bis man selbst dran ist oder von Hand zurückwechselt. */
function autoSide(g) {
  const my = mine(g), next = my ? g.kept ? `enter ${g.turn}` : `throw ${g.turn}`
    : g.phase === "roll" ? `watch ${g.turn}` : g.phase === "wrote" ? `wrote ${g.turn}` : mode;
  if (next === mode) return;
  mode = next; if (my) peek = false;
  if (next.startsWith("throw")) sound.turn();
  setSide(next.startsWith("throw") || next.startsWith("watch") && !peek ? "dice" : "card");
}
function setSide(side) {
  $("game").dataset.side = side;
  $("side").innerHTML = side === "dice"
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.500h14v17H5zM9 8h6M9 12h6M9 16h6"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM8.500 8.500v.1M15.500 15.500v.1M12 12v.1"/></svg>';
  $("side").setAttribute("aria-label", side === "dice" ? T.showCard : T.showDice);
}

function showGame(g) {
  if (!g) return;
  /* Nur beim Beginn der Vertretung verwerfen: Wer zurückkommt, darf schon wieder wählen, bevor der Stand es weiß */
  const auto = !!g.cast.find(isMe)?.auto, taken = auto && !benched;
  benched = auto;
  seen = g; if (draft && (taken || stale(g))) draft = null;
  autoSide(g);
  if (mine(g) && g.kept) setSide("card");
  $("side").disabled = mine(g) && g.kept;
  $("who-name").textContent = g.phase === "over" ? T.over : Rules.active(g).id === myId() ? T.yourTurn : T.turnOf(nameOf(Rules.active(g)));
  $("who-round").textContent = T.roundOf(Math.min(Rules.FIELDS, Math.floor(g.turn / g.cast.length) + 1), Rules.FIELDS);
  Dice.render(g); Block.render(g);
}

function closeGame() {
  seen = draft = busy = mode = null; peek = benched = false;
  Dice.reset(); Block.reset();
}
function openGame() { closeGame(); setSide("dice"); }

/* Alles, was man im Spiel tun kann, läuft hier durch */
function act(m) {
  if (!seen) return;
  m = {...m, r: seen.turn, n: seen.toss};
  if (solo) { if (own && Lead.perform(own, 0, m)) soloMoved(); return; }
  if (!net || room?.phase !== "race") return;
  /* Wer nicht Gastgeber ist, wartet auf die Bestätigung. Bleibt sie aus, ist nach 3 Sekunden wieder frei. */
  if (!net.host && m.do !== "place") { busy = {key: keyOf(seen), until: Date.now() + 3000}; setTimeout(() => { if (seen) showGame(seen); }, 3100); }
  net.act(m);
  if (!net.host) showGame(seen);
}
$("side").onclick = () => {
  const side = $("game").dataset.side === "dice" ? "card" : "dice";
  peek = side === "card" && !!seen && !mine(seen);
  setSide(side); if (seen) showGame(seen);
};
new ResizeObserver(() => { if (seen) Dice.relayout(); }).observe($("board"));
