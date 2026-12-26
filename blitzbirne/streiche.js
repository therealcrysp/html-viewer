"use strict";
/* ---------- Streiche ----------
   Nach drei Minispielen ohne Fehler darf man der Person einen Streich spielen, die gerade führt. Es braucht dafür keine eigene Nachricht: Jeder führt mit, wie oft er geworfen hat (throws), auf wen (aim) und womit (prank). Steigt die Zahl, wirkt der Streich auf dem Handy der getroffenen Person. */
const PRANKS = ["cake", "ducks", "jelly", "tiny", "flip", "mirror", "bubbles"], LASTS = 4600, RELOAD = 9000; let waiting = [], struck = null;
const prankOn = () => !!race && room?.options.pranks !== false && room.players.filter(p => !p.gone).length > 1;
/* Wer vorn liegt und noch unterwegs ist, bei Gleichstand immer dieselbe Person */
const target = () => room.players.filter(p => p.id !== me && !p.gone && !p.finish && p.online).sort((a, b) => b.score - a.score || a.id - b.id)[0];
/* Unter der Bühne: der Knopf für den Streich oder wie weit es bis dahin ist. Wer schon fertig ist, darf alle paar Sekunden. */
function drawUnder() {
  const on = prankOn() && run && !race.over && room.phase === "race", done = run && run.score >= run.goal, ready = on && (done ? Date.now() > (race.reload || 0) : run.streak >= STREAK), goal = on && target(); $("under").hidden = !on;
  if (!on) return; const button = $("throw"); $("streak").hidden = ready && !!goal || done; button.hidden = !(ready && goal);
  if (!button.hidden) { const text = T.throwAt(goal.name); if ($("throw-at").textContent !== text) $("throw-at").textContent = text; }
  else redraw("streak", [run.streak], () => [...range(STREAK).map(i => make("i", i < run.streak ? "on" : "")), make("span", "", T.streak(STREAK - run.streak))]);
}
function throwPrank() {
  const p = prankOn() && target(); if (!p || !run) return; if (run.score >= run.goal) { if (Date.now() < (race.reload || 0)) return; race.reload = Date.now() + RELOAD; } else { if (run.streak < STREAK) return; run.streak = 0; }
  run.throws++; run.aim = p.id; run.prank = Math.floor(Math.random() * PRANKS.length); sound.toss(); saveRun(); fly(me, p.id, run.prank); drawUnder(); notice(T.thrown(p.name));
}
/* Das Bild zum Streich fliegt auf der Rennbahn von einer Figur zur anderen */
const THROWN = [() => sym(SPLASH + STUFFING, 100), () => thingArt("duck"), () => sym(PUDDING, 100), () => sym(inked("M62 62L88 88", 12) + disc(40, 40, 29, "#c6f3ff") + inked("M30 40h20", 6), 100), () => sym(`<g transform="rotate(180 50 50)">${HEADS.hen({})}</g>`, 100), () => sym(blob("M43 66h14v30H43z", "#ff8a2b") + disc(50, 38, 32, "#ffd21f", 35) + disc(50, 38, 22, "#c6f3ff", 25) + gleam("M38 38q1-12 9-16", 5), 100),
  () => sym([[36, 58, 30], [74, 30, 20], [78, 76, 15]].map(([x, y, r]) => disc(x, y, r, "#d6f4ff") + gleam(`M${x - r * .5} ${y}q0-${r * .4} ${r * .4}-${r * .5}`, 4)).join(""), 100)];
const SPLASH = blob(wool(9, 50, 54, 36, .5), "#fffaf0"), STUFFING = disc(50, 50, 13, "#ff3f5c") + gleam("M43 47q1-5 6-6", 4, .8), PUDDING = blob("M22 34q28-14 56 0l12 44q-40 16-80 0z", "#ffd45e") + blob("M22 34q28-14 56 0l4 14q-7 8-12 0-6 9-13 1-6 9-13 0-6 8-12 0-6 7-13-1z", "#8a4b2a") + eye(40, 62, 6) + eye(60, 62, 6) + inked("M45 72q5 4 10 0", 3);
function fly(from, to, kind) {
  const spot = id => document.querySelector(`.lane[data-id="${id}"] .racer`)?.getBoundingClientRect(), a = spot(from), b = spot(to); if (!a || !b || calm.matches) return; const e = make("div", "flying"); e.innerHTML = THROWN[kind]?.() || ""; document.body.append(e);
  const at = r => `${r.left + r.width / 2 - 15}px ${r.top + r.height / 2 - 15}px`; e.animate([{translate: at(a), scale: .6, rotate: "0deg"}, {scale: 1.7, rotate: "300deg", offset: .5}, {translate: at(b), scale: .9, rotate: "540deg"}], {duration: 700, easing: "ease-in-out"}).onfinish = () => e.remove();
}

/* Nachsehen, ob seit dem letzten Stand jemand geworfen hat */
function checkPranks() {
  if (!race?.seen) return; for (const p of room.players) { const old = race.seen[p.id] || 0; if (p.id === me || p.throws <= old) continue; race.seen[p.id] = p.throws; fly(p.id, p.aim, p.prank % PRANKS.length); if (p.aim === me && run?.on && run.score < run.goal && !race.over && waiting.length < 2) { waiting.push([PRANKS[p.prank % PRANKS.length], p.name]); if (!struck) strike(); } }
}
/* Der nächste wartende Streich wirkt */
async function strike() {
  const next = waiting.shift(); if (!next || !run) return void (struck = null); let [kind, name] = next; if (calm.matches) kind = "cake"; const mine = struck = {moves: []}, mess = $("mess"), scene = $("scene"); notice(T.hitBy[kind](name), true); drawUnder();
  const move = (e, frames, more) => { const a = e.animate(frames, {duration: LASTS, ...more}); mine.moves.push(a); return a; };
  if (kind === "cake") { await splatter(mess, () => struck === mine); }
  else {
    if (kind === "ducks") range(9).forEach(i => { const e = make("div", "parade"); e.innerHTML = thingArt("duck"); e.style.top = `${4 + i * 37 % 78}%`; mess.append(e); move(e, range(15).map(k => ({translate: `${-100 + k * 32}% ${k % 2 ? -9 : 0}%`, rotate: `${k % 2 ? 8 : -8}deg`})), {duration: 2600, delay: i * 210, fill: "both"}); setTimeout(() => { if (struck === mine) sound.quack(); }, 200 + i * 330); });
    if (kind === "jelly") { sound.boing(); move(scene, range(25).map(i => { const s = Math.sin(i * Math.PI / 24), w = i % 4 === 1 ? 1 : i % 4 === 3 ? -1 : 0; return {transform: `rotate(${(w * 5 * s).toFixed(1)}deg) skew(${(w * 9 * s).toFixed(1)}deg, ${(w * -4 * s).toFixed(1)}deg) scale(${(1 - .12 * s + w * .05 * s).toFixed(3)}, ${(1 - .12 * s - w * .06 * s).toFixed(3)})`}; }), {easing: "ease-in-out"}); }
    if (kind === "tiny") { sound.shrink(); const spots = [[0, 0], [-24, -24], [26, -8], [-20, 22], [24, 26], [0, -20], [0, 0]]; move(scene, spots.map(([x, y], i) => ({transform: `translate(${x}%, ${y}%) scale(${i && i < 6 ? .44 : 1}) rotate(${i && i < 6 ? i % 2 ? -8 : 8 : 0}deg)`, offset: [0, .09, .3, .5, .7, .9, 1][i]})), {easing: "ease-in-out"}); }
    if (kind === "flip" || kind === "mirror") { sound.boing(); const over = kind === "flip" ? "rotate(180deg)" : "scaleX(-1)"; move(scene, [{transform: "none"}, {transform: over, offset: .1}, {transform: over, offset: .9}, {transform: "none"}], {easing: "ease-in-out"}); }
    if (kind === "bubbles") { sound.pour(); range(16).forEach(i => { const e = make("div", "bubble"), far = i % 3 - 1; e.style.cssText = `left:${i * 37 % 86}%;top:100%;width:${18 + i * 11 % 16}cqw`; mess.append(e); move(e, [{translate: "0 0"}, {translate: `${far * 40}% -45cqw`, offset: .33}, {translate: `${far * -30}% -95cqw`, offset: .66}, {translate: `${far * 20}% -165cqw`}], {duration: 2400, delay: i * 135, fill: "both"}); }); }
    await rest(LASTS);
  }
  if (struck !== mine) return; mess.replaceChildren(); struck = null; strike();
}
/* Sahnetorte: Die Kleckse verschwinden erst, wenn man sie wegwischt. Nach acht Sekunden rutschen sie von selbst ab. */
async function splatter(mess, still) {
  sound.splat(); const spots = [[30, 26], [70, 22], [50, 50], [24, 74], [76, 78]], list = spots.map(([x, y], i) => { const e = make("div", "cream"); e.innerHTML = sym(SPLASH + (i % 2 ? "" : STUFFING), 100); e.style.cssText = `left:${x}%;top:${y}%;rotate:${i * 67}deg`; e.left = 1; mess.append(e); e.animate([{transform: "scale(0)"}, {transform: "scale(1.2)", offset: .6}, {transform: "none"}], {duration: calm.matches ? 1 : 200, delay: i * 45, fill: "backwards"}); return e; });
  const tip = make("b", "tip", T.wipeIt); mess.append(tip); let last = null;
  const rub = e => { const b = mess.getBoundingClientRect(), far = last ? Math.hypot(e.clientX - last.x, e.clientY - last.y) : 26; last = {x: e.clientX, y: e.clientY}; for (const s of list) { if (s.left <= 0) continue; const r = s.getBoundingClientRect(); if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) > r.width * .55) continue; s.left -= Math.min(.34, far / b.width * 1.5); s.firstChild.style.scale = Math.max(0, .45 + s.left * .55); if (s.left <= 0) { sound.wipe(); s.remove(); } } if (list.every(s => s.left <= 0)) tip.remove(); };
  for (const s of list) { s.onpointerdown = e => { e.preventDefault(); last = null; rub(e); }; s.onpointermove = e => { if (e.buttons || e.pointerType === "touch") rub(e); }; }
  for (const end = Date.now() + 8000; still() && list.some(s => s.left > 0) && Date.now() < end;) await rest(120);
  if (still()) for (const s of list) if (s.left > 0) s.animate([{translate: "0 0", opacity: 1}, {translate: "0 60%", opacity: 0}], {duration: 380, easing: "ease-in", fill: "forwards"}); if (still()) await rest(380);
}
function clearMess() { waiting = []; for (const a of struck?.moves || []) a.cancel(); struck = null; $("mess").replaceChildren(); $("notice").replaceChildren(); }
/* Eine Zeile quer über der Bühne */
function notice(text, bad) { const e = make("b", bad ? "bad" : "", text); $("notice").replaceChildren(e); e.animate([{transform: "translateX(-110%) rotate(-2deg)"}, {transform: "rotate(-2deg)", offset: .1}, {transform: "rotate(-2deg)", offset: .86}, {transform: "translateX(110%) rotate(-2deg)"}], {duration: 1900, easing: "ease-out"}).onfinish = () => e.remove(); }
