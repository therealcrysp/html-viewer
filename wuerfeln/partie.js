"use strict";
/* Die Partie auf dem Bildschirm, allein wie zusammen: gezeigter Stand, eigene Auswahl, Seitenwechsel und Kopfzeile. */
let seen = null, draft = null, busy = null, mode = null, peek = false, benched = false, swipe = null;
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
    : g.phase === "roll" ? `${g.kept ? "seek" : "watch"} ${g.turn}` : g.phase === "wrote" ? `wrote ${g.turn}` : mode;
  if (next === mode) return;
  mode = next; if (my) peek = false;
  if (next.startsWith("throw")) sound.turn();
  setSide(next.startsWith("throw") || next.startsWith("watch") && !peek ? "dice" : "card");
}
function setSide(side, still) {
  if (swipe?.on && $("game").dataset.side !== side) swipe.drop(); // Das Spiel blättert selbst um, der Finger hat dann nichts mehr zu ziehen
  const turned = $("game").dataset.side !== side;
  $("game").dataset.side = side;
  /* Die neue Seite schwenkt herein: der Block von rechts, der Tisch von links */
  const panel = $(side === "dice" ? "board" : "card");
  if (turned && !still && seen && panel.offsetWidth && !calm.matches)
    panel.animate([{transform: `translateX(${side === "dice" ? -100 : 100}%)`}, {transform: "none"}], {duration: 280, easing: "cubic-bezier(.3,.7,.2,1)"});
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
  Coach.stop();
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
/* Von Hand umblättern. still: Die Seite ist schon mit dem Finger herübergezogen. */
function flip(still) {
  const side = $("game").dataset.side === "dice" ? "card" : "dice";
  peek = side === "card" && !!seen && !mine(seen);
  setSide(side, still); if (seen) showGame(seen);
}
$("side").onclick = () => flip();

/* Tisch und Block hängen wie zwei Fotos nebeneinander am Finger: nach links kommt der Block, nach rechts der Tisch zurück.
   Im Spiel führt Wischen nie hinaus (gemeinsam/ansichten.js). */
{
  const GAP = 12, FAR = .35, FAST = .35;
  const panels = () => $("game").dataset.side === "dice" ? [$("board"), $("card"), 1] : [$("card"), $("board"), -1];
  const place = x => { const [now, next, dir] = swipe.panels; swipe.x = x; now.style.translate = `${x}px`; next.style.translate = `${x + dir * (swipe.width + GAP)}px`; };
  function clear() {
    if (!swipe) return;
    if (swipe.on) {
      cancelAnimationFrame(swipe.frame);
      for (const panel of swipe.panels.slice(0, 2)) { panel.getAnimations().forEach(a => a.cancel()); panel.style.cssText = ""; }
      $("game").classList.remove("swiping");
      $("board").classList.remove("still");
    }
    swipe = null;
  }
  /* Die zweite Seite liegt deckungsgleich daneben, bis der Finger loslässt */
  function lift() {
    const [now, next] = swipe.panels = panels(), box = {left: now.offsetLeft, top: now.offsetTop, width: now.offsetWidth, height: now.offsetHeight};
    swipe.on = true; swipe.width = box.width; swipe.drop = clear;
    $("board").classList.add("still");
    $("game").classList.add("swiping");
    Object.assign(next.style, {position: "absolute", left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, margin: "0"});
    place(0);
    if (seen) showGame(seen);
  }
  $("game").addEventListener("touchstart", e => {
    e.stopPropagation();
    if (swipe?.done) return;
    clear();
    const t = e.touches[0];
    if (e.touches.length === 1) swipe = {x0: t.clientX, y0: t.clientY, rolled: $("pad").contains(e.target) ? $("pad").scrollLeft : 0, trail: [[e.timeStamp, t.clientX]], x: 0};
  }, {passive: true});
  $("game").addEventListener("touchmove", e => {
    if (!swipe || swipe.done) return;
    const t = e.touches[0], dx = t.clientX - swipe.x0, dy = t.clientY - swipe.y0;
    if (!swipe.on) {
      const card = $("game").dataset.side === "card";
      /* Ein seitlich verschobener Block rollt erst zurück; nach dem Eintrag-Wurf bleibt der Block stehen */
      const ours = Math.abs(dx) > Math.abs(dy) * 1.2 && (card ? dx > 0 && swipe.rolled < 2 && !$("side").disabled : dx < 0);
      if (!ours) { if (Math.abs(dx) > 10 || Math.abs(dy) > 10) swipe = null; return; }
      if (e.cancelable) e.preventDefault();
      if (Math.abs(dx) < 8) return;
      swipe.x0 += dx > 0 ? 8 : -8; // Ohne Sprung anfangen
      lift();
    }
    if (e.cancelable) e.preventDefault();
    swipe.trail.push([e.timeStamp, t.clientX]);
    while (swipe.trail.length > 2 && e.timeStamp - swipe.trail[0][0] > 100) swipe.trail.shift();
    const x = t.clientX - swipe.x0, dir = swipe.panels[2];
    place(dir > 0 ? Math.max(-swipe.width - GAP, Math.min(0, x)) : Math.min(swipe.width + GAP, Math.max(0, x)));
  }, {passive: false});
  const release = e => {
    if (!swipe || swipe.done) return;
    if (!swipe.on) { swipe = null; return; }
    const [now, next, dir] = swipe.panels, first = swipe.trail[0], last = swipe.trail.at(-1);
    const speed = e.timeStamp - last[0] > 80 ? 0 : (last[1] - first[1]) / Math.max(1, last[0] - first[0]);
    const go = e.type === "touchend" && -dir * speed > -FAST && (Math.abs(swipe.x) > swipe.width * FAR || -dir * speed > FAST && Math.abs(swipe.x) > 20);
    const to = go ? -dir * (swipe.width + GAP) : 0, rest = Math.abs(to - swipe.x), mine = swipe;
    swipe.done = true;
    const end = () => { if (swipe !== mine) return; clear(); if (go) flip(true); else if (seen) showGame(seen); };
    if (calm.matches || rest < 1) return end();
    const how = {duration: Math.round(Math.max(120, Math.min(320, rest / Math.max(Math.abs(speed), 1.1) * 1.6))), easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards"};
    now.animate([{translate: now.style.translate}, {translate: `${to}px`}], how);
    next.animate([{translate: next.style.translate}, {translate: `${to + dir * (swipe.width + GAP)}px`}], how).onfinish = end;
  };
  $("game").addEventListener("touchend", release, {passive: true});
  $("game").addEventListener("touchcancel", release, {passive: true});
}
new ResizeObserver(() => { if (seen) Dice.relayout(); }).observe($("board"));
