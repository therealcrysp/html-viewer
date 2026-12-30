"use strict";
/* Die Regie, allein wie zusammen: Neue Stände reihen sich ein und werden nacheinander gezeigt, erst der Wurf, dann der Weg. */
let seen = null, shown = null, queue = [], working = false, take = 0, lastN = null, busy = null, news = null, heard = null, waiting = [];
const myId = () => solo ? 0 : me;
const keyOf = g => g.n;
const locked = () => !!busy && busy.key === keyOf(seen) && Date.now() < busy.until;
const mine = g => g.phase !== "over" && Rules.active(g).id === myId();
const idle = () => !working && !queue.length && !!shown && shown.n === seen.n;
const inGoal = p => p.at.filter(a => a >= 40).length;

/* Wurde in diesem Zug schon gewürfelt? Nach einer 6 bleibt man dran, und wer ruht, hat dann weniger als drei Würfe. */
function rolledThisTurn(g) {
  if (g.phase !== "roll") return true;
  if (g.die === 6) return true;
  const at = Rules.active(g).at, home = at.filter(a => a >= 40).length;
  return g.left < 3 && at.every(a => a < 0 || a > 43 - home);
}

function showGame(g) {
  if (!g) return;
  seen = g;
  if (g.n !== lastN) {
    lastN = g.n;
    queue.push(structuredClone(g));
    work();
  } else if (shown) {
    shown.cast.forEach((p, i) => { if (g.cast[i]) p.auto = g.cast[i].auto; });
  }
  draw();
}

/* Immer nur ein Ablauf. Nach closeGame zählt er nicht mehr. */
async function work() {
  if (working) return;
  working = true;
  const my = take;
  while (queue.length) {
    if (!shown || document.hidden || queue.length > 3) {
      shown = queue.at(-1); queue = [];
      continue;
    }
    const g = queue.shift(), loudHere = solo || Rules.active(g).id === myId();
    if (g.toss === shown.toss + 1) {
      draw(T.rolling(nameOf(Rules.active(g)), mine(g)));
      if (loudHere) { sound.shake(); if (!calm.matches) sound.hit(.4); }
      await Dice.fall(g.die);
      if (take !== my) return;
    }
    if (g.runs === shown.runs + 1) {
      Dice.show(g.die, true);
      draw(T.walking(nameOf(Rules.active(g)), mine(g)));
      await Board.run(g);
      if (take !== my) return;
      if (g.last.hit) news = {toss: g.toss, text: kickText(g)};
    }
    shown = g;
    draw();
  }
  working = false;
  draw();
  for (const done of waiting.splice(0)) done();
}

/* Löst sich, sobald nichts mehr läuft oder wartet */
const quiet = () => working || queue.length ? new Promise(done => waiting.push(done)) : Promise.resolve();

function kickText(g) {
  const by = Rules.active(g), victim = g.cast.find(p => p.id === g.last.hit.id);
  return isMe(by) ? T.youKicked(nameOf(victim)) : isMe(victim) ? T.kickedYou(nameOf(by)) : T.kicked(nameOf(by), nameOf(victim));
}

function hintOf(g) {
  if (g.phase === "over") return T.over;
  const my = mine(g), name = nameOf(Rules.active(g));
  if (news && news.toss === g.toss && g.phase !== "rolled") return news.text;
  if (g.phase === "roll") return g.die === 6 && g.toss > 0 ? T.again6(name, my) : my ? T.throwNow : T.turnOf(name);
  if (g.phase === "rolled") {
    if (!Rules.moves(g).length) return T.noMove(name, my);
    return my ? Rules.single(g) ? T.onlyMove : T.tapPawn : T.thinking(name);
  }
  return T.moved(name, my);
}

/* running: Hinweis, solange eine Animation läuft */
function draw(running) {
  if (!shown || !seen) return;
  const g = shown, free = idle(), my = mine(g), player = Rules.active(g), self = g.cast.find(isMe);
  $("who-name").textContent = g.phase === "over" ? T.over : my ? T.yourTurn : T.turnOf(nameOf(player));
  $("who-round").textContent = self ? T.inGoal(inGoal(self)) : "";
  $("mat").className = `p${player.tint}`;
  const may = free && my && !locked();
  $("roll").disabled = !(may && g.phase === "roll");
  $("roll").textContent = my && g.phase === "roll" && g.left > 1 ? T.rollLeft(g.left) : T.rollDie;
  if (running !== undefined) $("hint").textContent = running;
  if (working) return;
  $("hint").textContent = hintOf(g);
  Board.show(g, may && g.phase === "rolled" ? Rules.moves(g) : null);
  Dice.show(g.die, rolledThisTurn(g));
  if (my && heard !== g.turn) sound.turn();
  if (g.phase !== "over") heard = my ? g.turn : null;
}

function closeGame() {
  take++;
  seen = shown = busy = news = heard = lastN = null;
  queue = []; working = false; waiting = [];
  Board.reset(); Dice.reset();
  $("hint").textContent = "";
  $("roll").disabled = true;
}
const openGame = () => closeGame();

/* Alles, was man im Spiel tun kann, läuft hier durch */
function act(m) {
  if (!seen || !idle() || !mine(seen) || locked()) return;
  m = {...m, n: seen.n};
  if (solo) { if (own && Lead.perform(own, 0, m)) soloMoved(); return; }
  if (!net || room?.phase !== "race") return;
  /* Wer nicht Gastgeber ist, wartet auf die Bestätigung. Bleibt sie aus, ist nach 3 Sekunden wieder frei. */
  if (!net.host) { busy = {key: keyOf(seen), until: Date.now() + 3000}; setTimeout(() => { if (seen) showGame(seen); }, 3100); }
  net.act(m);
  if (!net.host) showGame(seen);
}
$("roll").onclick = () => act({do: "roll"});
Board.onPick = k => act({do: "go", k});
/* Im Spiel führt Wischen nie hinaus (gemeinsam/ansichten.js) */
$("game").addEventListener("touchstart", e => e.stopPropagation(), {passive: true});
