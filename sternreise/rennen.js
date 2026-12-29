"use strict";
/* ---------- Das Rennen zusammen ----------
   Alle spielen dasselbe Feld, jeder für sich. Hier steht, was lobby.js, verbindung.js und ergebnis.js dafür vom Spiel brauchen. */
/* Das eigene Feld. race.id gehört zum laufenden Rennen, der Stand wird gespeichert und übersteht ein Neuladen. */
const FIELD = "steinrennen-feld";
const progressNow = () => race?.dealt || race?.kept ? {game: race.id, score: state.score, count: state.count, top: state.top} : {};
function save() { if (solo) return saveSolo(); try { localStorage.setItem(FIELD, JSON.stringify({id: race?.id, state})); } catch (e) {} if (race && net) net.report(progressNow()); }
/* Wer schon im Ziel ist, schaut den anderen zu. */
const homeText = () => { const mine = room?.players.find(p => p.id === me); return T.home(mine?.finish) + (room?.phase === "race" ? T.othersRun : ""); };
Object.assign(GAME, {
  face: (id, kind) => racer(id, kind), home: () => noteSolo(), forget() { try { localStorage.removeItem(FIELD); } catch (e) {} },
  showing() { for (const [box, id, run, kind] of [[$("wait"), 0, true], [$("multi-go").firstChild, 1], [$("be-host").firstChild, 0, false, "shuttle"], [$("be-guest").firstChild, 3, false, "astro"]]) { const h = racer(id, kind); if (run) h.classList.add("run"); box.replaceChildren(h); } },
  enter() {
    settings = room.options; useSize(settings.size, settings.level); race = {id: room.game.id}; view("game");
    let kept = {}; try { kept = parse(localStorage.getItem(FIELD)); } catch (e) {}
    race.kept = kept.id === race.id && Rules.valid(kept.state);
    state = race.kept ? kept.state : Rules.create(room.game.seed, {goal: settings.goal, extras: settings.extras});
    const mine = room.players.find(p => p.id === me); // Ging das Feld verloren, zählen wenigstens die Punkte weiter
    if (mine && mine.score > state.score) { state.score = mine.score; state.count = mine.count; }
    wake(); clearField(); shown = state.score;
    document.querySelector("main").style.setProperty("--lanes", room.players.length); $("over").hidden = false;
    stats(); say("", T.firstTo(settings.goal)); awake(); scrollTo(0, 0);
  },
  leave() { wake(); clearField(); },
  /* Startzählung, Restzeit und Schluss */
  tick() {
    const now = Date.now(), left = Math.max(0, Math.ceil((Math.min(room.endsAt - now, room.endsAt - room.startsAt)) / 1000));
    $("time").textContent = `${left / 60 | 0}:${String(left % 60).padStart(2, "0")}`; $("time").className = left <= 30 ? "soon" : "";
    if (!race.dealt && now < room.startsAt) { const n = Math.min(5, Math.ceil((room.startsAt - now) / 1000)); if (n < 4 && $("over-text").textContent !== String(n)) sound.count(); $("over-text").className = "count"; $("over-text").textContent = n; }
    else if (!race.dealt) { race.dealt = true; sound.count(true); $("over-text").className = ""; $("over").hidden = true; hint(); save(); deal(); }
    else if (now >= room.endsAt && !race.over) { race.over = true; drag = null; wake(); if (!busy) settle(); }
  },
  render() {
    if (!room?.options) return;
    if (!busy && !solo && race?.dealt && Rules.won(state)) $("over-text").textContent = homeText();
    const {goal} = room.options, online = p => p.online || p.id === me;
    redraw("track", room.players.map(p => [p.id, p.name, p.id === me, petOf(p)]), () => room.players.map(p => {
      const lane = make("div", `lane p${p.id}${p.id === me ? " me" : ""}`), orbit = make("div", "orbit"); lane.dataset.id = p.id; orbit.append(make("div", "trail"), racer(p.id, petOf(p))); lane.append(make("span", "name", p.name), orbit, make("b", "", "0")); return lane;
    }));
    for (const p of room.players) {
      const lane = document.querySelector(`.lane[data-id="${p.id}"]`), h = lane.querySelector(".racer"), score = p.id === me && state && race?.id === room.game.id && room.phase === "race" ? shown : p.score;
      const at = String(Math.min(1, score / goal)); lane.classList.toggle("off", !online(p)); lane.lastChild.textContent = score;
      if (lane.style.getPropertyValue("--at") !== at) { lane.style.setProperty("--at", at); h.classList.add("run"); clearTimeout(h.rest); h.rest = setTimeout(() => h.classList.remove("run"), 1200); }
    }
    $("net").hidden = !net?.lost;
  },
  /* Der letzte Zug darf noch zu Ende platzen, höchstens fünf Sekunden */
  result() { if (busy && race?.dealt && Date.now() <= (race.until ??= Date.now() + 5000)) return; showResult({detail: T.resultLine, value: p => T.pts(p.score), gold: race?.id === room.game?.id && state?.gold || 0}); },
  applause(mine) { wake(); if (mine) sound.win(); else sound.goal(); }
});

/* Energie: bringt Punkte extra und fliegt im Rennen zur eigenen Figur */
function showHay(hay) {
  tiles.forEach((t, c) => {
    if (!t) return; const on = hay.includes(c), old = t.querySelector(".bale"); if (!on) return old?.remove(); if (old) return;
    const e = make("span", "bale"); e.innerHTML = ENERGY; t.firstChild.append(e); if (!calm.matches) e.animate([{transform: "scale(0)"}, {transform: "scale(1.3)", offset: .7}, {transform: "none"}], {duration: 360, easing: "ease-out"});
  });
}
/* „+3“ steigt am Tank auf, wenn der Treibstoff dort ankommt */
function topUp(goal, n) {
  if (calm.matches || !n || !goal) return; const b = goal.getBoundingClientRect(), e = make("div", "topup", `+${n}`); e.style.cssText = `left:${b.right - 4}px;top:${b.top + 6}px`; $("game").append(e);
  e.animate([{transform: "translate(-50%,-50%) scale(.3)", opacity: 0}, {transform: "translate(-50%,-50%) scale(1.5)", opacity: 1, offset: .25}, {transform: "translate(-50%,-50%)", opacity: 1, offset: .7}, {transform: "translate(-50%,40%)", opacity: 0}], {duration: 1100, easing: "ease-out", fill: "both"}).onfinish = () => e.remove();
}
function feed(tile, i = 0) {
  const fill = () => { if (trail) { gauge++; showTank(); } }; if (trail && i < Rules.REFILL - 1) feed(tile, i + 1); /* Im Level fliegt für jeden Treibstoff ein Blitz */ if (calm.matches) return fill();
  if (solo && !trail) return sparks(+tile.style.getPropertyValue("--c") + SIZE * tile.style.getPropertyValue("--r")); const goal = trail ? $("tank") : document.querySelector(".lane.me .racer"); if (!goal) return;
  const a = tile.getBoundingClientRect(), b = goal.getBoundingClientRect(), e = make("div", "flying"); e.innerHTML = ENERGY;
  e.style.cssText = `left:${a.left + a.width / 2 - 16}px;top:${a.top + a.height / 2 - 16}px`; $("game").append(e);
  soar(e, [{transform: "scale(.8)"}, {transform: "scale(1.5)", offset: .25}, {transform: `translate(${(trail ? b.left + b.width / 2 : b.right - 8) - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.6)`}], {duration: 750, delay: i * 110, easing: "ease-in-out", fill: "backwards"}, () => {
    fill(); if (trail) goal.animate([{transform: "none"}, {transform: "scale(1.1)"}, {transform: "none"}], 240); else goal.querySelector(".body")?.animate([{transform: "none"}, {transform: "translateY(-7px)"}, {transform: "none"}, {transform: "translateY(-4px)"}, {transform: "none"}], {duration: 520});
  });
}
