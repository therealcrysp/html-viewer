"use strict";
/* ---------- Das Rennen zusammen ----------
   Alle spielen dasselbe Feld, jeder für sich. Hier steht, was lobby.js, verbindung.js und ergebnis.js dafür vom Spiel brauchen. */
/* Das eigene Feld. race.id gehört zum laufenden Rennen, der Stand wird gespeichert und übersteht ein Neuladen. */
const FIELD = "wortrennen-feld";
const playing = () => solo ? !Rules.over(state) : !!race?.dealt && room?.phase === "race" && Date.now() < room.endsAt && !Rules.won(state);
const progressNow = () => race?.dealt || race?.kept ? {game: race.id, score: Math.floor(state.score), count: state.count, longest: state.longest} : {};
function save() { if (solo) return daily ? saveDaily() : trail ? saveLevel() : saveSolo(); try { localStorage.setItem(FIELD, JSON.stringify({id: race?.id, state})); } catch (e) {} if (race && net) net.report(progressNow()); }
/* Wer schon im Ziel ist, schaut den anderen zu. */
const homeText = () => { const mine = room?.players.find(p => p.id === me); return T.home(mine?.finish) + (room?.phase === "race" ? T.othersRun : ""); };
Object.assign(GAME, {
  face: (id, kind) => horse(id, kind), label: kind => T.petLabel(T.pets[kind]), pick(kind) { const food = make("i"); food.innerHTML = PETS[kind].snack; return [horse(0, kind), food, make("b", "", T.pets[kind].name)]; },
  home: () => noteSolo(), forget() { try { localStorage.removeItem(FIELD); } catch (e) {} },
  showing() {
    document.documentElement.dataset.pet = pet;
    for (const [box, id, run] of [[$("logo-pet"), 1, true], [$("wait"), 0, true], [$("multi-go").firstChild, 1], [$("be-host").firstChild, 0], [$("be-guest").firstChild, 3]]) { const h = horse(id); if (run) h.classList.add("run"); box.replaceChildren(h); }
  },
  enter() {
    settings = room.options; useSize(settings.size, settings.level); race = {id: room.game.id}; view("game");
    let kept = {}; try { kept = parse(localStorage.getItem(FIELD)); } catch (e) {}
    race.kept = kept.id === race.id && Rules.valid(kept.state); if (race.kept) Rules.shine(lex, kept.state);
    state = race.kept ? kept.state : Rules.create(lex, room.game.seed, {goal: settings.goal, extras: settings.extras});
    const mine = room.players.find(p => p.id === me); // Ging das Feld verloren, zählen wenigstens die Punkte weiter
    if (mine && mine.score > state.score) { state.score = mine.score; state.count = mine.count; }
    wake(); path = []; drag = null; clearField();
    document.querySelector("main").style.setProperty("--lanes", room.players.length); $("over").hidden = false; $("shuffle").hidden = true; ray(); layGround();
    stats(); say("", T.firstTo(settings.goal)); awake(); scrollTo(0, 0);
  },
  leave() { wake(); path = []; drag = null; },
  /* Startzählung, Restzeit und Schluss */
  tick() {
    const now = Date.now(), left = Math.max(0, Math.ceil((Math.min(room.endsAt - now, room.endsAt - room.startsAt)) / 1000));
    $("time").textContent = `${left / 60 | 0}:${String(left % 60).padStart(2, "0")}`; $("time").className = left <= 30 ? "soon" : "";
    if (!race.dealt && now < room.startsAt) { $("over-text").className = "count"; const n = Math.min(5, Math.ceil((room.startsAt - now) / 1000)); if (n < 4 && $("over-text").textContent !== String(n)) sound.count(); $("over-text").textContent = n; }
    else if (!race.dealt) { race.dealt = true; $("over-text").className = ""; $("over").hidden = true; hint(); save(); deal(); }
    else if (now >= room.endsAt && !race.over) { race.over = true; if (drag) { path = []; drag = null; mark(); } wake(); if (busy) rest(); else settle(); }
  },
  render() {
    if (!room?.options) return;
    if (!busy && !solo && race?.dealt && Rules.won(state)) $("over-text").textContent = homeText();
    const {goal} = room.options, online = p => p.online || p.id === me;
    redraw("track", room.players.map(p => [p.id, p.name, p.id === me, petOf(p)]), () => room.players.map(p => {
      const lane = make("div", `lane p${p.id}${p.id === me ? " me" : ""}`), turf = make("div", "turf"); lane.dataset.id = p.id;
      turf.append(make("i", "streak"), horse(p.id, petOf(p))); lane.append(make("span", "name", p.name), turf, make("b", "", "0")); return lane;
    }));
    for (const p of room.players) {
      const lane = document.querySelector(`.lane[data-id="${p.id}"]`), h = lane.querySelector(".horse"), score = p.id === me && state && race?.id === room.game.id && room.phase === "race" ? Math.max(p.score, Math.floor(state.score)) : p.score;
      const at = String(Math.min(1, score / goal)); lane.classList.toggle("off", !online(p)); lane.lastChild.textContent = score;
      if (lane.style.getPropertyValue("--at") !== at) { lane.style.setProperty("--at", at); h.classList.add("run"); clearTimeout(h.rest); h.rest = setTimeout(() => h.classList.remove("run"), 1200); }
    }
    $("net").hidden = !net?.lost;
  },
  result() { if (race) countUp(room.players.find(p => p.id === me)?.score ?? 0); showResult({detail: T.resultLine, value: p => T.pts(p.score), gold: race?.id === room.game?.id && state?.gold || 0}); },
  applause(mine) { wake(); if (mine) sound.win(); else sound.praise(4); }
});

/* Futter: Aussehen der Steine und der Flug zur eigenen Figur */
function showStar() {
  const art = STARS[document.documentElement.dataset.season];
  tiles.forEach((t, c) => {
    const on = state?.star === c, was = t.classList.contains("special"); if (!on && !was) return;
    t.classList.toggle("special", on); t.querySelector(".star")?.remove(); t.querySelector("small").textContent = on ? Rules.STAR : Rules.VALUES[state.cells[c]];
    if (on) { const e = make("span", "star"); e.innerHTML = art; t.firstChild.append(e); if (!was && !calm.matches) e.animate([{transform: "scale(0)"}, {transform: "scale(1.25)", offset: .7}, {transform: "none"}], {duration: 420, easing: "ease-out"}); }
  });
}
function showHay() {
  const sought = state?.goals && playing() ? Rules.sought(state) : null; // Der letzte gesuchte Buchstabe leuchtet überall im Feld
  showStar();
  tiles.forEach((t, c) => {
    t.classList.toggle("wanted", !!sought && t.kind === sought);
    const on = state.hay.includes(c); if (t.classList.contains("hay") === on) return;
    t.classList.toggle("hay", on); t.classList.toggle("dew", on && !!state.goals); if (on) { const e = make("span", "bale"); e.innerHTML = state.goals ? DROP : PETS[pet].snack; t.firstChild.append(e); } else t.querySelector(".bale")?.remove();
  }); showBee();
}
function feed(tile) {
  const goal = solo ? null : document.querySelector(".lane.me .horse"); if (calm.matches || !goal) return;
  const a = tile.getBoundingClientRect(), b = goal.getBoundingClientRect(), e = make("div", "flying"); e.innerHTML = PETS[pet].snack;
  e.style.cssText = `left:${a.left + a.width / 2 - 16}px;top:${a.top + a.height / 2 - 16}px`; $("game").append(e);
  e.animate([{transform: "scale(.8)"}, {transform: "scale(1.5)", offset: .25}, {transform: `translate(${b.right - 8 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.6)`}], {duration: 750, easing: "ease-in-out"}).onfinish = () => {
    e.remove(); goal.querySelector(".body")?.animate([{transform: "none"}, {transform: "translateY(-14px)"}, {transform: "none"}, {transform: "translateY(-8px)"}, {transform: "none"}], {duration: 520});
  };
}
