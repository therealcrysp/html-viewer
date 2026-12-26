"use strict";
/* Minispiele fürs Gedächtnis */
{
  const full = (color, d = "M0 0h100v120H0z") => flat(d, color);

  /* Hütchenspiel: Unter welchem Becher liegt die Kirsche? */
  const CUP = sym(blob("M22 14h56l14 74q-42 12-84 0z", "#ff4f6d") + flat("M16.500 44h67l3.400 18h-73.800z", "#fffaf0") + disc(50, 14, 28, "#ff7f96", 6) + gleam("M30 24l-9 50", 5, .5), 100);
  GAMES.cups = {
    kind: "memory", icon: () => CUP,
    plan(dice) { const swaps = []; while (swaps.length < 6) { const a = dice(3), b = (a + 1 + dice(2)) % 3; if (swaps.at(-1)?.slice().sort().join() !== [a, b].sort().join()) swaps.push([a, b]); } let at = dice(3); const start = at; for (const [a, b] of swaps) at = at === a ? b : at === b ? a : at; return {start, swaps, right: at}; },
    async play(stage, {start, swaps, right}) {
      stage.paint(full("#2fa58f") + full("#268a78", "M0 0h100v16H0z") + [10, 30, 50, 70, 90].map(x => dot(x, 8, 2.600, "#ffd21f")).join("") + full("#c98a50", "M0 88h100v7H0z") + full("#a8672f", "M0 95h100v25H0z")); const X = [18, 50, 82], fruit = stage.put(thingArt("cherry"), X[start], 80, 17), cups = X.map((x, i) => stage.put(CUP, x, 74, 29, {name: "cup", label: T.option(i + 1), z: 2}));
      let ready = false; const lift = (e, ms = 220) => stage.glide(e, e.at.x, 48, ms), lower = e => stage.glide(e, e.at.x, 74, 200);
      cups.forEach((e, i) => stage.tap(e, async () => { if (!ready) return; ready = false; const at = X.indexOf(e.at.x); fruit.hidden = false; stage.place(fruit, X[right], 80); sound.whoosh(); lift(e); await stage.wait(230); if (at === right) stage.win(fruit); else { lift(cups.find(c => c.at.x === X[right])); stage.lose(e); } }));
      await stage.wait(150); await lift(cups[start]); await stage.wait(620); await lower(cups[start]); sound.tock(); fruit.hidden = true; await stage.wait(200); const by = [...cups];
      for (const [i, [a, b]] of swaps.entries()) { const ms = 470 - i * 38; by[a].style.zIndex = 3; by[b].style.zIndex = 1; sound.whoosh(); const roads = [stage.glide(by[a], X[b], 74, ms, {high: -9}), stage.glide(by[b], X[a], 74, ms, {high: 9})]; [by[a], by[b]] = [by[b], by[a]]; await Promise.all(roads); await stage.wait(60); }
      ready = true; for (const e of cups) stage.beat(e, [{transform: "none"}, {transform: "translateY(-5%)"}, {transform: "none"}], 260); stage.cue(T.yourTurn);
    }
  };

  /* Erst merken, dann fällt der Vorhang, und etwas fehlt */
  const DRAPE = (side, x) => sym(`<path d="M0 0h52v120q-6 5-13 0t-13 0-13 0-13 0z" fill="#e2355f" stroke="${INK}" stroke-width="2"/>` + nib("M13 0v118M26 0v118M39 0v118", "#b81f47", 3), 100).replace("0 0 100 100", "0 0 52 122");
  GAMES.gone = {
    kind: "memory", icon: () => sym(`<g opacity=".28">${FOOD.apple}</g>` + `<text x="50" y="78" text-anchor="middle" font-size="68" font-weight="900" fill="#fff" stroke="${INK}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">?</text>`, 100),
    plan(dice) { const all = mixed(dice, [...Object.keys(FOOD), ...Object.keys(STUFF)]), before = all.slice(0, 6), lost = before[0]; return {before: mixed(dice, before), after: mixed(dice, before.slice(1)), lost, offers: mixed(dice, [lost, all[6], all[7]])}; },
    async play(stage, {before, after, lost, offers}) {
      stage.paint(full("#ffcf6b") + full("#ffdf9e", "M0 0h100v70H0z") + full("#c98a50", "M0 88h100v32H0z") + full("#a8672f", "M0 88h100v3H0z")); const lay = list => list.map((kind, i) => stage.put(thingArt(kind), 19 + i % 3 * 31, i < 3 ? 24 : 58, 25)), first = lay(before); first.forEach((e, i) => stage.show(e, i * 50));
      await stage.wait(2900); const drapes = [stage.put(DRAPE(), -30, 60, 54, {name: "drape", z: 4}), stage.put(DRAPE(), 130, 60, 54, {name: "drape", z: 4})]; sound.whoosh(); await Promise.all([stage.glide(drapes[0], 25, 60, 330), stage.glide(drapes[1], 75, 60, 330)]);
      for (const e of first) e.remove(); lay(after); await stage.wait(260); sound.whoosh(); await Promise.all([stage.glide(drapes[0], -30, 60, 330), stage.glide(drapes[1], 130, 60, 330)]); stage.choose(offers, lost, {face: thingArt, w: 26, y: 103});
    }
  };

  /* Vier Tiere singen vor, danach singt man nach */
  const SINGERS = ["frog", "cow", "cat", "hen"], PADS = ["#74d444", "#ff8fb0", "#ffb454", "#4fb3ff"];
  GAMES.choir = {
    kind: "memory", icon: () => headArt("frog", {open: true, shut: true}),
    plan(dice) { const song = [dice(4)]; while (song.length < 4) { const n = dice(4); if (n !== song.at(-1) || !dice(4) && song.at(-2) !== n) song.push(n); } return {song}; },
    async play(stage, {song}) {
      stage.paint(full("#7a1f4a") + full("#97285c", "M0 0h20v100H0zM40 0h20v100H40zM80 0h20v100H80z") + full("#e0a566", "M0 104q50-9 100 0v16H0z")); let at = 0, ready = false;
      const sing = (e, i) => { clearTimeout(e.rest); e.classList.add("on"); e.innerHTML = headArt(SINGERS[i], {open: true, shut: true}); sound.sing(i); const n = stage.put('<svg viewBox="0 0 24 24"><path d="M9 18V5l10-2v12" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><ellipse cx="6.500" cy="18" rx="3.500" ry="2.800" fill="#fff"/><ellipse cx="16.500" cy="15" rx="3.500" ry="2.800" fill="#fff"/></svg>', e.at.x + 12, e.at.y - 12, 9); n.animate([{opacity: 0, transform: "scale(.3)"}, {opacity: 1, transform: "none", offset: .3}, {opacity: 0, transform: "translate(40%, -150%) rotate(15deg)"}], {duration: 700, easing: "ease-out"}).onfinish = () => n.remove(); e.rest = setTimeout(() => { e.classList.remove("on"); e.innerHTML = headArt(SINGERS[i]); }, 300); };
      const list = SINGERS.map((kind, i) => { const e = stage.put(headArt(kind), i % 2 ? 74 : 26, i < 2 ? 32 : 80, 41, {name: "pad", label: T.option(i + 1), tap: () => { if (!ready) return; sing(e, i); if (song[at] !== i) return stage.lose(e); marks[at].classList.add("on"); if (++at === song.length) stage.win(e); }}); e.style.background = PADS[i]; return e; });
      const marks = song.map((_, i) => stage.put("", 50 + (i - (song.length - 1) / 2) * 8, 112, 5, {name: "mark"})); await stage.wait(350); for (const i of song) { sing(list[i], i); await stage.wait(520); } await stage.wait(60); ready = true; stage.cue(T.yourTurn); list.forEach((e, i) => stage.beat(e, [{transform: "none"}, {transform: "scale(1.05)"}, {transform: "none"}], 240, {delay: i * 30}));
    }
  };

  /* Sechs Karten ansehen, dann liegen sie verdeckt. Wo war der Käse? */
  GAMES.where = {
    kind: "memory", icon: () => sym(blob("M8 26l38-10 14 52-38 10z", "#ff5c9a") + blob("M44 22h42v56H44z", "#fffaf0") + `<g transform="translate(47 32) scale(.36)">${FOOD.cheese}</g>`, 100),
    plan(dice) { const things = some(dice, [...Object.keys(FOOD), ...Object.keys(STUFF)], 6); return {things, asked: some(dice, range(6), 2)}; },
    async play(stage, {things, asked}) {
      stage.paint(full("#6a8dff") + full("#7f9eff", "M0 0h100v42H0z") + full("#4f70dd", "M0 41h100v2H0z")); let at = 0, ready = false, wish = null; const cards = things.map((kind, i) => stage.put(thingArt(kind), 19 + i % 3 * 31, i < 3 ? 61 : 95, 27, {name: "option flap", label: T.option(i + 1), tap: async e => {
        if (!ready || e.found) return; e.found = true; e.classList.remove("back"); if (i !== asked[at]) { cards[asked[at]].classList.remove("back"); return stage.lose(e); } wish.remove(); if (++at === asked.length) return stage.win(e); ready = false; sound.good(2); stage.hop(e); await stage.wait(380); ask();
      }})), ask = () => { wish = stage.put(thingArt(things[asked[at]]), 50, 22, 30, {name: "wish"}); stage.show(wish); ready = true; }; cards.forEach((e, i) => stage.show(e, i * 50));
      await stage.wait(3300); sound.whoosh(); for (const e of cards) { e.classList.add("back"); stage.beat(e, [{transform: "scaleX(0)"}, {transform: "none"}], 200); } await stage.wait(260); ask();
    }
  };
}
