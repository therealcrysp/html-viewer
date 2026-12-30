"use strict";
/* Die Regie, allein wie zusammen: Neue Stände reihen sich ein und werden nacheinander gezeigt, erst der Wurf, dann der Weg. */
let seen = null, shown = null, queue = [], working = false, take = 0, lastN = null, busy = null, news = null, heard = null, waiting = [];
const myId = () => solo ? 0 : me;
const keyOf = g => g.n;
const locked = () => !!busy && busy.key === keyOf(seen) && Date.now() < busy.until;
const mine = g => g.phase !== "over" && Rules.active(g).id === myId();
const idle = () => !working && !queue.length && !!shown && shown.n === seen.n;
const inGoal = p => p.at.filter(a => a >= 40).length;
const captives = p => p.at.filter(a => a < -1).length;
const isRussian = g => g.rule === "russian";
/* Allein das Freikaufen möglich: dann darf man verzichten */
const onlyBuys = list => list.length > 0 && list.every(o => o.to < 0);

/* Immer genau ein Würfel ist gewählt: der angetippte, sonst der erste mit Möglichkeiten. Die Wahl gilt nur für den jetzigen Stand. */
let pick = null;
function choices(g) {
  const all = Rules.options(g), dice = [...new Set(all.map(o => o.d))].sort();
  const d = pick?.n === g.n && dice.includes(pick.d) ? pick.d : dice[0];
  return {all, dice, d, list: all.filter(o => o.d === d)};
}

/* Was die Würfel zeigen; may: die eigene Person darf jetzt wählen */
function diceView(g, choice, may) {
  if (!isRussian(g)) return [{value: g.die, off: !rolledThisTurn(g)}];
  if (g.eyes) return [{value: g.dice[0], off: g.phase === "roll"}];
  const thrown = g.phase !== "roll", choose = may && g.phase === "rolled";
  return g.dice.map((value, d) => ({
    value, off: !thrown, used: thrown && (g.gift ? d !== g.gift.d : g.used[d]),
    picked: choose && d === choice.d, can: choose && choice.dice.length > 1 && choice.dice.includes(d)
  }));
}

/* Wer wegen Untätigkeit vertreten wird, meldet sich mit einem Tipp zurück */
const benched = () => !solo && !!seen?.cast.find(isMe)?.auto;
let quietUntil = 0, wokeAt = 0;

/* Eine Tat mit unpassender Nummer: Der Gastgeber weckt nur, gewürfelt oder gezogen wird nicht */
function wakeUp() {
  if (!net || room?.phase !== "race" || Date.now() - wokeAt < 1000) return;
  wokeAt = Date.now();
  net.act({do: "roll", n: -1});
}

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
      await Dice.fall(!isRussian(g) ? [g.die] : g.eyes ? [g.dice[0]] : g.dice);
      if (take !== my) return;
    }
    if (g.runs === shown.runs + 1) {
      Dice.show(diceView(g));
      draw(T.walking(nameOf(Rules.active(g)), mine(g)));
      await Board.run(g);
      if (take !== my) return;
      if (g.last.from < -1) news = {toss: g.toss, text: T.bought(nameOf(Rules.active(g)), isMe(Rules.active(g)))};
      else if (g.last.hit) news = {toss: g.toss, text: kickText(g)};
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
  if (isRussian(g)) return isMe(by) ? T.youCaptured(nameOf(victim)) : isMe(victim) ? T.capturedYou(nameOf(by)) : T.captured(nameOf(by), nameOf(victim));
  return isMe(by) ? T.youKicked(nameOf(victim)) : isMe(victim) ? T.kickedYou(nameOf(by)) : T.kicked(nameOf(by), nameOf(victim));
}

/* Bleibt nach jedem möglichen Zug kein zweiter? */
function otherLost(g, list) {
  if (g.used.includes(true)) return false;
  const id = Rules.active(g).id;
  return !list.some(o => {
    if (o.to < 0) return false;
    const next = structuredClone(g);
    Rules.go(next, id, o.k, o.d); Rules.next(next);
    return next.turn === g.turn && next.phase === "rolled" && !next.gift && Rules.options(next).some(x => x.to >= 0);
  });
}

function russianHint(g) {
  const my = mine(g), name = nameOf(Rules.active(g));
  if (g.eyes) {
    if (g.phase === "rolled") return T.eyeThrown(name, g.dice[0], my);
    /* Nach einem Gleichstand sind alle Zahlen wieder weg, obwohl schon geworfen wurde */
    if (g.toss > 0 && !g.eyes.some(v => v > 0)) return T.tie;
    return my ? T.openThrow : T.turnOf(name);
  }
  if (g.phase === "roll") return g.turn === 0 && g.runs === 0 && g.toss > 0 ? T.starts(name, my) : my ? T.throwNow : T.turnOf(name);
  if (g.phase !== "rolled") return T.moved(name, my);
  const {all, dice} = choices(g);
  if (!all.length) return g.gift ? T.giftLost(name, my) : T.noMove(name, my);
  if (!my) return g.gift ? T.giftOther(name) : T.thinking(name);
  if (onlyBuys(all)) return T.buyOrSkip;
  if (g.gift) return T.giftYou;
  if (dice.length > 1) return T.pickTwo;
  if (Rules.single(g)) return T.onlyMove;
  return otherLost(g, all) ? T.dieLost : T.tapPawn;
}

function hintOf(g) {
  if (g.phase === "over") return T.over;
  const my = mine(g), name = nameOf(Rules.active(g));
  if (news && news.toss === g.toss && g.phase !== "rolled") return news.text;
  if (isRussian(g)) return russianHint(g);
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
  $("who-round").textContent = !self ? "" : captives(self) ? T.inGoalHeld(inGoal(self), captives(self)) : T.inGoal(inGoal(self));
  $("mat").className = `p${player.tint}${isRussian(g) && !g.eyes ? " two" : ""}`;
  const may = free && my && !locked() && !benched(), choice = choices(g), leave = may && g.phase === "rolled" && onlyBuys(choice.all);
  $("roll").disabled = !(may && (g.phase === "roll" || leave));
  $("roll").textContent = leave ? T.skipBuy : my && g.phase === "roll" && g.left > 1 ? T.rollLeft(g.left) : T.rollDie;
  if (running !== undefined) $("hint").textContent = running;
  if (working) return;
  $("hint").textContent = benched() && g.phase !== "over" ? T.botPlays : hintOf(g);
  Board.show(g, may && g.phase === "rolled" ? {list: choice.all, die: choice.d} : null);
  Dice.show(diceView(g, choice, may));
  /* Auch wer als Fänger die 6 bekommt, hört den Ton */
  const key = `${g.turn} ${player.id}`;
  if (my && heard !== key) sound.turn();
  if (g.phase !== "over") heard = my ? key : null;
}

function closeGame() {
  take++;
  seen = shown = busy = news = heard = lastN = pick = null;
  queue = []; working = false; waiting = []; quietUntil = 0;
  Board.reset(); Dice.reset();
  $("hint").textContent = "";
  $("roll").disabled = true;
}
const openGame = () => closeGame();

/* Alles, was man im Spiel tun kann, läuft hier durch */
function act(m) {
  /* Der Tipp, der geweckt hat, tut sonst nichts */
  if (Date.now() < quietUntil) return;
  if (benched()) return wakeUp();
  if (!seen || !idle() || !mine(seen) || locked()) return;
  m = {...m, n: seen.n};
  if (solo) { if (own && Lead.perform(own, 0, m)) soloMoved(); return; }
  if (!net || room?.phase !== "race") return;
  /* Wer nicht Gastgeber ist, wartet auf die Bestätigung. Bleibt sie aus, ist nach 3 Sekunden wieder frei. */
  if (!net.host) { busy = {key: keyOf(seen), until: Date.now() + 3000}; setTimeout(() => { if (seen) showGame(seen); }, 3100); }
  net.act(m);
  if (!net.host) showGame(seen);
}
$("roll").onclick = () => act({do: seen?.phase === "rolled" && onlyBuys(Rules.options(seen)) ? "skip" : "roll"});
Board.onPick = k => {
  const o = shown && choices(shown).list.find(o => o.k === k);
  if (o) act({do: "go", k, d: o.d});
};
Dice.onPick = d => {
  if (!shown) return;
  pick = {n: shown.n, d};
  draw();
};
$("game").addEventListener("pointerdown", () => { if (!benched()) return; quietUntil = Date.now() + 600; wakeUp(); }, true);
/* Im Spiel führt Wischen nie hinaus, auch nicht neben dem Spiel (gemeinsam/ansichten.js) */
document.body.addEventListener("touchstart", e => { if (!$("game").hidden) e.stopPropagation(); }, {passive: true});
