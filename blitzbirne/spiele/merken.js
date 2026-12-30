"use strict";
/* Minispiele fürs Gedächtnis */
{
  const full = (color, d = "M0 0h100v120H0z") => flat(d, color);
  /* Weiche Hintergründe. hue: Verlauf von oben nach unten, beam: Lichtschein, der nach außen verschwindet, floor: Holz ab y mit runder heller Kante */
  const hue = (id, ...colors) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${colors.map((c, i) => `<stop offset="${+(i / (colors.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
  const beam = (id, x, y, rx, ry, color, power = .5) => `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${power}"/><stop offset=".5" stop-color="${color}" stop-opacity="${power * .45}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>` + dot(x, y, rx, `url(#${id})`, ry);
  /* Schwung, der nur schmückt: entfällt bei reduzierter Bewegung */
  const swing = (stage, ...more) => { if (!calm.matches) stage.beat(...more); };
  const floor = (id, y) => hue(id, "#dba066", "#b5753b", "#94592a") + full(`url(#${id})`, `M0 ${y + 3}q0-3 4-3h92q4 0 4 3V120H0z`) + nib(`M4 ${y + 1.6}h92`, "#f6cf9c", 1.4, ' opacity=".8"') + nib(`M8 ${y + 13}q22-2 40 0t44-1M14 ${y + 22}q18 2 34 0t38 1`, "#7d4820", .8, ' opacity=".3"');

  /* Hütchenspiel: Unter welchem Becher liegt die Kirsche? */
  const CUP = tileArt("cup");
  GAMES.cups = {
    kind: "memory", icon: () => CUP,
    plan(dice) { const swaps = []; while (swaps.length < 6) { const a = dice(3), b = (a + 1 + dice(2)) % 3; if (swaps.at(-1)?.slice().sort().join() !== [a, b].sort().join()) swaps.push([a, b]); } let at = dice(3); const start = at; for (const [a, b] of swaps) at = at === a ? b : at === b ? a : at; return {start, swaps, right: at}; },
    async play(stage, {start, swaps, right}) {
      const X = [18, 50, 82]; stage.paint(hue("cups-wall", "#3cb8a0", "#2c9e89", "#1f7f70") + full("url(#cups-wall)") + beam("cups-light", 50, 62, 62, 48, "#c9fff0", .55) + hue("cups-frill", "#1c7667", "#2a9583") + flat("M0 0h100v13q-5 7-10 0-5 7-10 0-5 7-10 0-5 7-10 0-5 7-10 0-5 7-10 0-5 7-10 0-5 7-10 0-5 7-10 0-5 7-10 0z", "url(#cups-frill)") + [10, 30, 50, 70, 90].map((x, i) => beam(`cups-bulb${i}`, x, 8, 7, 7, "#ffe98a", .7) + dot(x, 8, 2.600, "#ffd21f") + dot(x - .8, 7.200, .8, "#fff")).join("") + floor("cups-wood", 82) + X.map(x => dot(x, 87.500, 15, "#5a2f12", 2.600, ' opacity=".16"') + dot(x, 87.300, 12.500, "#5a2f12", 1.700, ' opacity=".2"')).join("")); const fruit = stage.put(tileArt("cherry"), X[start], 80, 17), cups = X.map((x, i) => stage.put(CUP, x, 74, 29, {name: "cup", label: T.option(i + 1), z: 2}));
      let ready = false; const lean = (e, turns, ms, more) => swing(stage, e, turns.map(t => ({transform: t})), ms, {easing: "ease-in-out", ...more});
      const lift = (e, ms = 260) => { lean(e, ["none", "scale(1.05, .93)", "scale(.96, 1.05) rotate(-5deg)", "none"], ms + 120); return stage.glide(e, e.at.x, 48, ms, {ease: "cubic-bezier(.3, 0, .2, 1)"}); };
      const lower = async e => { await stage.glide(e, e.at.x, 74, 200, {ease: "cubic-bezier(.5, 0, .9, .6)"}); lean(e, ["scale(1.07, .9)", "scale(.98, 1.03)", "none"], 180, {easing: "ease-out"}); };
      cups.forEach((e, i) => stage.tap(e, async () => { if (!ready) return; ready = false; const at = X.indexOf(e.at.x); fruit.hidden = false; stage.place(fruit, X[right], 80); sound.whoosh(); lift(e); await stage.wait(230); if (at === right) stage.win(fruit); else { lift(cups.find(c => c.at.x === X[right])); stage.lose(e); } }));
      await stage.wait(150); await lift(cups[start]); await stage.wait(620); await lower(cups[start]); sound.tock(); fruit.hidden = true; await stage.wait(200); const by = [...cups];
      for (const [i, [a, b]] of swaps.entries()) { const ms = 470 - i * 38, side = Math.sign(X[b] - X[a]) * 7; for (const e of by) e.style.zIndex = 2; by[a].style.zIndex = 3; by[b].style.zIndex = 1; sound.whoosh(); for (const [e, way] of [[by[a], side], [by[b], -side]]) lean(e, ["none", `rotate(${way}deg)`, `rotate(${-way * .6}deg)`, "none"], ms + 50); const roads = [stage.glide(by[a], X[b], 74, ms, {high: -9}), stage.glide(by[b], X[a], 74, ms, {high: 9})]; [by[a], by[b]] = [by[b], by[a]]; await Promise.all(roads); await stage.wait(60); }
      ready = true; for (const e of cups) lean(e, ["none", "scale(1.05, .94)", "scale(.97, 1.05)", "none"], 320); stage.cue(T.yourTurn);
    }
  };

  /* Erst merken, dann fällt der Vorhang, und etwas fehlt */
  const DRAPE = `<svg viewBox="0 0 52 122" aria-hidden="true">${tile("drape", -35, 0, 122)}</svg>`;
  GAMES.gone = {
    kind: "memory", icon: () => sym(`<g opacity=".28">${tile("apple")}</g>` + `<text x="50" y="78" text-anchor="middle" font-size="68" font-weight="900" fill="#fff" stroke="${INK}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">?</text>`, 100),
    plan(dice) { const all = mixed(dice, [...FOOD, ...STUFF]), before = all.slice(0, 6), lost = before[0]; return {before: mixed(dice, before), after: mixed(dice, before.slice(1)), lost, offers: mixed(dice, [lost, all[6], all[7]])}; },
    async play(stage, {before, after, lost, offers}) {
      stage.paint(hue("gone-wall", "#ffd984", "#ffc65c") + full("url(#gone-wall)") + hue("gone-panel", "#fff0c9", "#ffe0a0") + full("url(#gone-panel)", "M12 5h76q8 0 8 8v57q0 8-8 8H12q-8 0-8-8V13q0-8 8-8z") + nib("M12 7h76q6 0 6 6v57q0 6-6 6H12q-6 0-6-6V13q0-6 6-6z", "#fff", 1, ' opacity=".7"') + beam("gone-light", 38, 26, 46, 36, "#fff", .6) + [24, 58].map(y => [19, 50, 81].map(x => dot(x, y + 13, 10, "#b8782a", 1.800, ' opacity=".22"')).join("")).join("") + floor("gone-wood", 86)); const lay = list => list.map((kind, i) => stage.put(tileArt(kind), 19 + i % 3 * 31, i < 3 ? 24 : 58, 25)), first = lay(before); first.forEach((e, i) => stage.show(e, i * 50));
      await stage.wait(2900); const drapes = [stage.put(DRAPE, -30, 60, 54, {name: "drape", z: 4}), stage.put(DRAPE, 130, 60, 54, {name: "drape", z: 4})]; const pull = (e, x, way) => { swing(stage, e, [0, -5, -3, 1, 0].map((n, i) => ({transform: `skewX(${n * way}deg)`, offset: [0, .3, .6, .85, 1][i]})), 480, {easing: "ease-in-out"}); return stage.glide(e, x, 60, 360, {ease: "cubic-bezier(.45, 0, .3, 1)"}); }; for (const e of drapes) e.style.transformOrigin = "50% 0";
      sound.whoosh(); await Promise.all([pull(drapes[0], 25, 1), pull(drapes[1], 75, -1)]);
      for (const e of first) e.remove(); lay(after); await stage.wait(260); sound.whoosh(); await Promise.all([pull(drapes[0], -40, -1), pull(drapes[1], 140, 1)]); stage.choose(offers, lost, {face: tileArt, w: 26, y: 103});
    }
  };

  /* Vier Tiere singen vor, danach singt man nach */
  const SINGERS = ["frog", "cow", "cat", "hen"], PADS = ["#74d444", "#ff8fb0", "#ffb454", "#4fb3ff"];
  GAMES.choir = {
    kind: "memory", icon: () => headArt("frog", {open: true, shut: true}),
    plan(dice) { const song = [dice(4)]; while (song.length < 4) { const n = dice(4); if (n !== song.at(-1) || !dice(4) && song.at(-2) !== n) song.push(n); } return {song}; },
    async play(stage, {song}) {
      stage.paint(`<linearGradient id="choir-folds" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="12.5" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="#701a43"/><stop offset=".5" stop-color="#a32f66"/><stop offset="1" stop-color="#701a43"/></linearGradient>` + full("url(#choir-folds)") + beam("choir-light", 50, 52, 66, 62, "#ffb7d5", .42) + hue("choir-frill", "#8d2355", "#c13f7c") + flat("M0 0h100v6q-6.250 7-12.500 0-6.250 7-12.500 0-6.250 7-12.500 0-6.250 7-12.500 0-6.250 7-12.500 0-6.250 7-12.500 0-6.250 7-12.500 0-6.250 7-12.500 0z", "url(#choir-frill)") + nib("M0 6q6.250 7 12.500 0 6.250 7 12.500 0 6.250 7 12.500 0 6.250 7 12.500 0 6.250 7 12.500 0 6.250 7 12.500 0 6.250 7 12.500 0 6.250 7 12.500 0", "#ffd21f", 1.200) + hue("choir-wood", "#f2bd80", "#c9874a") + full("url(#choir-wood)", "M0 104q50-9 100 0v16H0z") + nib("M0 104.500q50-9 100 0", "#ffe2b4", 1.200)); let at = 0, ready = false;
      const sing = (e, i) => { clearTimeout(e.rest); e.classList.add("on"); e.innerHTML = headArt(SINGERS[i], {open: true, shut: true}); sound.sing(i); swing(stage, e.firstChild, [{scale: 1}, {scale: "1.2 1.06"}, {scale: "1.08 1.18"}, {scale: 1.12}], 260); swing(stage, e, [{transform: "none"}, {transform: "scale(1.05, .96)"}, {transform: "scale(.98, 1.03)"}, {transform: "none"}], 300); const n = stage.put(`<svg viewBox="0 0 24 24">${tile("note", 0, 0, 24)}</svg>`, e.at.x + 12, e.at.y - 12, 9, {z: 3}); const u = n.offsetWidth; n.animate([{opacity: 0, transform: "scale(.3)"}, {opacity: 1, transform: `translate(${u * .1}px, ${-u * .3}px) scale(1.1) rotate(-8deg)`, offset: .25}, {opacity: 1, transform: `translate(${u * .35}px, ${-u * .9}px) rotate(12deg)`, offset: .65}, {opacity: 0, transform: `translate(${u * .2}px, ${-u * 1.5}px) scale(.9) rotate(-6deg)`}], {duration: 800, easing: "ease-out"}).onfinish = () => n.remove(); e.rest = setTimeout(() => { e.classList.remove("on"); e.innerHTML = headArt(SINGERS[i]); swing(stage, e.firstChild, [{scale: 1.12}, {scale: .98}, {scale: 1}], 200); }, 300); };
      const list = SINGERS.map((kind, i) => { const e = stage.put(headArt(kind), i % 2 ? 74 : 26, i < 2 ? 32 : 80, 41, {name: "pad", label: T.option(i + 1), tap: () => { if (!ready) return; sing(e, i); if (song[at] !== i) return stage.lose(e); marks[at].classList.add("on"); swing(stage, marks[at], [{transform: "scale(.6)"}, {transform: "scale(1.45)"}, {transform: "none"}], 240); if (++at === song.length) stage.win(e); }}); e.style.background = `radial-gradient(circle at 32% 22%, #ffffff8c, #fff0 55%), radial-gradient(circle at 60% 110%, #2a174540, #2a174500 60%), ${PADS[i]}`; return e; });
      const marks = song.map((_, i) => stage.put("", 50 + (i - (song.length - 1) / 2) * 8, 112, 5, {name: "mark"})); await stage.wait(350); for (const i of song) { sing(list[i], i); await stage.wait(520); } await stage.wait(60); ready = true; stage.cue(T.yourTurn); list.forEach((e, i) => stage.beat(e, [{transform: "none"}, {transform: "scale(1.05)"}, {transform: "none"}], 240, {delay: i * 30}));
    }
  };

  /* Sechs Karten ansehen, dann liegen sie verdeckt. Wo war der Käse? */
  GAMES.where = {
    kind: "memory", icon: () => sym(tile("iconCards") + `<g transform="translate(47 32) scale(.36)">${tile("cheese")}</g>`, 100),
    plan(dice) { const things = some(dice, [...FOOD, ...STUFF], 6); return {things, asked: some(dice, range(6), 2)}; },
    async play(stage, {things, asked}) {
      stage.paint(hue("where-wall", "#93aeff", "#7391ff") + full("url(#where-wall)") + beam("where-light", 50, 22, 46, 32, "#fff", .7) + hue("where-table", "#6484f2", "#4a68d6") + full("url(#where-table)", "M0 50q0-7 7-7h86q7 0 7 7v70H0z") + nib("M6 44.500h88", "#a9bfff", 1.200, ' opacity=".8"')); let at = 0, ready = false, wish = null; const flip = e => { e.classList.remove("back"); stage.beat(e, [{scale: "0 1.05"}, {scale: "1.08 1", offset: .7}, {scale: "1 1"}], 230); }; const cards = things.map((kind, i) => stage.put(tileArt(kind), 19 + i % 3 * 31, i < 3 ? 61 : 95, 27, {name: "option flap", label: T.option(i + 1), tap: async e => {
        if (!ready || e.found) return; e.found = true; flip(e); if (i !== asked[at]) { flip(cards[asked[at]]); return stage.lose(e); } const hit = wish; stage.beat(hit, [{scale: 1}, {scale: .55}], 240, {easing: "ease-in", fill: "forwards"}); stage.glide(hit, e.at.x, e.at.y, 240, {ease: "cubic-bezier(.4, 0, .6, 1)"}).then(() => hit.remove()); if (++at === asked.length) return stage.win(e); ready = false; sound.good(2); stage.hop(e); await stage.wait(380); ask();
      }})), ask = () => { wish = stage.put(tileArt(things[asked[at]]), 50, 22, 30, {name: "wish", z: 3}); stage.show(wish); ready = true; }; cards.forEach((e, i) => stage.show(e, i * 50));
      await stage.wait(3300); sound.whoosh(); cards.forEach((e, i) => { stage.beat(e, [{scale: "1 1", easing: "ease-in"}, {scale: "0 1.05", offset: .45, easing: "ease-out"}, {scale: "1 1"}], 240, {delay: i * 25, easing: "linear"}); stage.wait(i * 25 + 108).then(() => e.classList.add("back")); }); await stage.wait(390); ask();
    }
  };
}
