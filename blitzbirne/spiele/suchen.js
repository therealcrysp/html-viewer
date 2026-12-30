"use strict";
/* Minispiele zum Suchen und Vergleichen */
{
  const full = (color, d = "M0 0h100v120H0z") => flat(d, color);
  /* Eine Fläche mit sanftem Verlauf von oben nach unten, mit round von der Mitte nach außen */
  const soft = (id, from, to, d = "M0 0h100v120H0z", round) => { const kind = round ? "radial" : "linear"; return `<${kind}Gradient id="suchen-${id}" ${round ? "" : 'x1="0" y1="0" x2="0" y2="1"'}><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></${kind}Gradient>` + flat(d, `url(#suchen-${id})`); };
  const box = (x, y, w, h, r, fill, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${more}/>`, moving = (name, art) => `<g class="${name}">${art}</g>`;

  /* Neun Socken auf der Leine, nur zwei gehören zusammen */
  const WOOL = range(6), KNIT = ["plain", "bands", "dots", "zigzag", "heart", "star", "rows"]; // Nummern der Farben, das sind die Reihen in tiles/socken.png, und die Muster
  const sockArt = ([base, second, knit]) => sym(tile(`sock${base}`) + (knit === "plain" ? "" : tile(knit + second)) + tile(`cuff${second}`), 100);
  GAMES.socks = {
    kind: "look", icon: () => sockArt([WOOL[0], WOOL[2], "bands"]),
    plan(dice) { const all = WOOL.flatMap(a => WOOL.filter(b => b !== a).flatMap(b => KNIT.map(k => [a, b, k]))), first = oneOf(dice, all), list = [first, first]; while (list.length < 9) { const near = list.length < 6 ? all.filter(s => s.filter((v, i) => v === first[i]).length === 2) : all, s = oneOf(dice, near); if (!list.some(x => x.join() === s.join())) list.push(s); } const order = mixed(dice, range(9)); return {socks: order.map(i => list[i]), pair: [order.indexOf(0), order.indexOf(1)]}; },
    play(stage, {socks, pair}) {
      const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${dot(1, 3, 13, "#a9dcf5", 5)}${[[-10, 0, 6], [-2, -5, 8], [8, -2, 7], [14, 1, 4.500]].map(([a, b, r]) => dot(a, b, r, "#fff")).join("")}${box(-15, -2, 33, 7.500, 3.700, "#fff")}</g>`;
      const daisy = (x, y, c) => turnsOf(5, a => `<circle cx="${x}" cy="${y - 1.300}" r="1" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`) + dot(x, y, .900, "#ffd21f"), rope = y => { const d = `M-2 ${y - 3}Q50 ${y + 4} 102 ${y - 3}`; return inked(d, 1.900) + nib(d, "#f6e3b8", .800); };
      stage.paint(soft("sky", "#8fd8ff", "#e6f8ff") + soft("sun", "#fff7c4", "#fff7c400", "M88-14a30 30 0 1 1 0 60 30 30 0 0 1 0-60z", true) + dot(88, 16, 9, "#ffe680") + moving("drifting", cloud(24, 24, 1.100) + cloud(78, 62, .900)) + moving("drifting slow", cloud(12, 72, .700) + cloud(60, 28, .600)) + soft("hill", "#b9e97c", "#93d65a", "M0 105C18 96 34 100 52 105S86 101 100 98V120H0z") + soft("meadow", "#93dc58", "#5fb83f", "M0 111C24 104 60 108 100 107V120H0z") + daisy(9, 115, "#fff") + daisy(34, 113.500, "#ffb3cf") + daisy(66, 115.500, "#fff") + daisy(93, 112.500, "#ffb3cf") + [10, 48, 86].map(rope).join("")); let first = null;
      socks.forEach((kind, i) => { const col = i % 3, row = Math.floor(i / 3), e = stage.put(sockArt(kind) + '<i class="peg"></i>', 19 + col * 31, 24 + row * 38, 30, {name: "sock", turn: [-4, 3, -2, 4][i % 4], label: T.option(i + 1), tap: () => {
        if (e === first) { e.classList.remove("on"); first = null; return sound.tick(); } e.classList.add("on"); if (!first) { first = e; return sound.tick(1); }
        if (pair.includes(i) && pair.includes(+first.dataset.i)) { stage.hop(first); stage.win(e); } else { stage.shake(first); stage.lose(e); }
      }}); e.dataset.i = i; e.style.setProperty("--late", `${-i * .53 % 2.600}s`); stage.show(e, i * 30); });
    }
  };

  /* Steckbrief lesen und das richtige Monster antippen */
  const CROWN = ["horns", "feelers", "hat", "bow"], JAW = ["fangs", "tongue", "grin", "tiny"], monster = ({eyes, top, jaw, skin}) => sym(tile(`monster${skin}`) + tile(top) + tile(`eyes${eyes}`) + tile(jaw), 100);
  GAMES.wanted = {
    kind: "look", icon: () => monster({eyes: 3, top: "horns", jaw: "fangs", skin: 0}),
    plan(dice) {
      const any = {eyes: [1, 2, 3, 4], top: CROWN, jaw: JAW}, keys = Object.keys(any), who = Object.fromEntries(keys.map(k => [k, oneOf(dice, any[k])])), list = [who], same = (a, b) => keys.every(k => a[k] === b[k]);
      while (list.length < 6) { const other = {...who}; for (const k of some(dice, keys, list.length < 4 ? 1 : 2)) other[k] = oneOf(dice, any[k].filter(v => v !== who[k])); if (!list.some(m => same(m, other))) list.push(other); }
      const crowd = mixed(dice, list), skins = mixed(dice, range(6)); return {who: crowd.indexOf(who), crowd: crowd.map((m, i) => ({...m, skin: skins[i]}))};
    },
    play(stage, {who, crowd}) {
      const bricks = range(9).flatMap(row => range(5).map(n => box(n * 26 - (row % 2 ? 19 : 6), row * 12.500 + 1, 24.400, 11, 3, n * 7 + row * 5 & 2 ? "#7354ae" : "#694aa3", ' opacity=".75"'))).join("");
      stage.paint(soft("wall", "#6a4aa6", "#4d3480") + bricks + soft("lamp", "#ffe9b055", "#ffe9b000", "M50-32a64 60 0 1 1 0 120 64 60 0 0 1 0-120z", true) + soft("floor", "#4a3379", "#33225c", "M0 114Q50 111 100 114V120H0z") + nib("M0 114Q50 111 100 114", "#8a6cc4", .800)); const m = crowd[who], paper = stage.put("", 50, 24, 70, {name: "poster"}); paper.append(make("b", "", T.wantedTitle), ...[T.clue.eyes(m.eyes), T.clue.top[m.top], T.clue.jaw[m.jaw]].map(t => make("span", "", t))); stage.beat(paper, [{transform: "translateY(-12cqw) rotate(-7deg)", opacity: 0}, {transform: "rotate(3deg)", opacity: 1, offset: .45}, {transform: "rotate(-1.5deg)", offset: .75}, {transform: "none"}], 520, {easing: "ease-in-out"});
      crowd.forEach((c, i) => { const e = stage.put(monster(c), 19 + i % 3 * 31, i < 3 ? 65 : 98, 28, {name: "suspect", label: T.option(i + 1), tap: () => i === who ? stage.win(e) : stage.lose(e)}); e.style.setProperty("--late", `${-i * .47 % 2}s`); stage.show(e, 60 + i * 50); });
    }
  };

  /* Zwanzig Badeenten, eine tanzt aus der Reihe */
  const TWIST = {flip: `<g transform="matrix(-1 0 0 1 100 0)">${tile("duck")}</g>`, sleepy: tile("duckSleepy"), beak: tile("duckBlue"), hatted: tile("duck") + tile("duckHat", 15, -48)};
  GAMES.odd = {
    kind: "look", icon: () => tileArt("duck"),
    plan: dice => ({odd: dice(20), twist: oneOf(dice, Object.keys(TWIST)), flip: !!dice(2)}),
    play(stage, {odd, twist, flip}) {
      /* Die Wellen wiederholen sich alle 50 Einheiten, so weit wandern sie auch */
      const crest = y => `M-50 ${y}c8.300-4 16.700-4 25 0${"s16.700 4 25 0 16.700-4 25 0".repeat(3)}`, wave = (y, i) => moving(`wave${i % 2 ? " back" : ""}`, flat(`${crest(y)}V${y + 13}H-50z`, "#4fc0f2", ' opacity=".38"') + nib(crest(y), "#fff", .900, ' opacity=".55"'));
      const foam = (x, y, r) => dot(x, y, r, "#fff", r, ' opacity=".4"') + `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width=".7" opacity=".85"/>` + dot(x - r * .350, y - r * .350, r * .220, "#fff");
      stage.paint(soft("bath", "#a5ebff", "#5cc4f3") + [20, 43.500, 67, 90.500, 114].map(wave).join("") + moving("floating", [[4, 6, 3], [97, 109, 3.500], [50, 58, 2.600], [27, 113, 2.400], [75, 34, 2.200], [2, 83, 2.600]].map(b => foam(...b)).join("")));
      range(20).forEach(i => { const e = stage.put(i === odd ? sym(TWIST[twist], 100) : tileArt("duck"), 14 + i % 4 * 24, 13 + Math.floor(i / 4) * 23.500, 20, {name: `duckling${flip ? " flipped" : ""}`, label: T.option(i + 1), tap: () => i === odd ? stage.win(e) : stage.lose(e)}); e.firstChild.style.animationDelay = `${-i * .37 % 3.2}s`; });
    }
  };

  /* Nur der Schatten ist zu sehen, gedreht noch dazu */
  GAMES.shadow = {
    kind: "look", icon: () => `<span class="shade">${headArt("rabbit")}</span>`,
    plan(dice) { const offers = some(dice, KINDS, 6); return {offers, who: dice(6), turn: (dice(3) - 1) * 90 + (dice(2) ? 25 : -25)}; },
    play(stage, {offers, who, turn}) {
      stage.paint(soft("room", "#ffd07a", "#ffbf66") + soft("glow", "#fffbe6", "#ffe3a000", "M50-14a58 54 0 1 1 0 108 58 54 0 0 1 0-108z", true) + dot(50, 38, 37, "#fff6d8", 36, ' opacity=".75"') + soft("table", "#eeb060", "#cf8238", "M0 76Q50 72 100 76V120H0z") + nib("M0 76Q50 72 100 76", "#ffd596", 1.400) + nib("M6 95q22-2 40 0M58 96q20 2 38 0M10 116q30-2 52 0", "#c47a33", .800, ' opacity=".5"')); const s = stage.put(headArt(offers[who]), 50, 38, 52, {name: "shade", turn}); stage.show(s);
      offers.forEach((kind, i) => { const e = stage.put(headArt(kind), 19 + i % 3 * 31, i < 3 ? 85 : 106, 20, {name: "badge", label: T.option(i + 1), tap: () => { if (i === who) { s.classList.add("lit"); s.style.rotate = "0deg"; stage.beat(s, [{rotate: `${turn}deg`, scale: 1}, {scale: 1.12, offset: .55}, {rotate: "0deg", scale: 1}], 520, {easing: "cubic-bezier(.3, 1.35, .5, 1)"}); stage.win(e); } else stage.lose(e); }}); stage.show(e, i * 40); });
    }
  };

  /* Im Dunkeln leuchtet nur die Taschenlampe unter dem Finger */
  const ROOM = soft("night", "#9a7ae0", "#7d5fc6") + range(6).map(i => box(i * 18 - 2, -4, 9, 84, 4.500, "#8767d0", ' opacity=".6"')).join("") + soft("boards", "#c98a50", "#9c5c2a", "M0 78h100v42H0z") + box(-2, 75, 104, 5, 2, "#e9d9ff") + nib("M0 80.500h100", "#6b3f1d", .800, ' opacity=".5"') + nib("M0 91q50 1 100 0M0 105q50 1 100 0M28 81v9M70 92v12M18 106v14M84 106v14", "#7d4720", .900, ' opacity=".55"')
    + box(58, 6, 30, 28, 5, "#fffaf0", ` stroke="${INK}" stroke-width="1.8"`) + box(61, 9, 24, 22, 3, "#23356e") + dot(78, 15, 3.800, "#ffeeb0") + dot(76.300, 14, 3.200, "#23356e") + dot(66, 14, .600, "#fff") + dot(70, 25, .600, "#fff") + dot(81, 26, .500, "#fff") + nib("M73 9v22M61 20h24", "#fffaf0", 1.800)
    + dot(46, 101.500, 35, "#3d1f10", 11, ' opacity=".25"') + dot(46, 100, 34, "#ff7fb2", 11, ` stroke="${INK}" stroke-width="1.8"`) + `<ellipse cx="46" cy="100" rx="28.500" ry="8.300" fill="none" stroke="#ffd3e4" stroke-width="1.6" stroke-dasharray="3 2.4" stroke-linecap="round"/>` + dot(46, 100, 19, "#ff9cc5", 5.200);
  GAMES.cats = {
    kind: "hand", icon: () => headArt("cat"),
    plan(dice) { const spots = mixed(dice, range(12)).slice(0, 8), at = s => [15 + s % 3 * 34 + dice(5) - 2, 15 + Math.floor(s / 3) * 27 + dice(5) - 2]; return {cats: spots.slice(0, 3).map(at), clutter: spots.slice(3).map(at).map(([x, y], i) => [x, y, some(diceOf(dice(1e6)), ["cactus", "umbrella", "clock", "duck", "shoe", "soap", "brick"], 5)[i]])}; },
    play(stage, {cats, clutter}) {
      stage.paint(ROOM); for (const [x, y, kind] of clutter) stage.put(tileArt(kind), x, y, 19); const list = cats.map(([x, y]) => stage.put(headArt("cat"), x, y, 21, {name: "cat"})); let left = 3;
      const dark = stage.put("", 50, 60, 100, {name: "dark"}), light = {x: 50, y: 112}, goal = {...light}, shine = (x, y) => { goal.x = x; goal.y = y; }, draw = () => { dark.style.setProperty("--lx", `${light.x.toFixed(2)}cqw`); dark.style.setProperty("--ly", `${light.y.toFixed(2)}cqw`); }; draw();
      /* Der Lichtkegel gleitet dem Finger weich nach, gefunden wird sofort */
      stage.every(dt => { const dx = goal.x - light.x, dy = goal.y - light.y; if (!dx && !dy) return; const part = calm.matches || Math.hypot(dx, dy) < .05 ? 1 : 1 - Math.exp(-dt / 38); light.x += dx * part; light.y += dy * part; if (part === 1) Object.assign(light, goal); draw(); });
      const look = ({x, y}) => { y -= 7; shine(x, y); for (const [i, e] of list.entries()) if (!e.found && Math.hypot(cats[i][0] - x, cats[i][1] - y) < 10) { e.found = true; e.innerHTML = headArt("cat", {open: true}); e.style.zIndex = 5; e.classList.add("found"); stage.hop(e); stage.burst(...cats[i], ["#ffe45c", "#fffaf0"], 7, 13); sound.meow(); if (!--left) stage.win(e); } };
      stage.drag(dark, {down: look, move: look});
    }
  };

  /* Aus dem Bild fehlt ein Viertel. Zur Wahl stehen alle vier, die Spiegelbilder sehen sich ähnlich. */
  const PART = 30, corner = n => [20 + n % 2 * PART, 24 + (n >> 1) * PART], piece = (kind, n) => `<svg viewBox="${corner(n).join(" ")} ${PART} ${PART}" aria-hidden="true">${head(kind)}</svg>`;
  GAMES.puzzle = {
    kind: "look", icon: () => tileArt("iconPuzzle"),
    plan: dice => ({kind: oneOf(dice, KINDS), hole: dice(4), offers: mixed(dice, range(4))}),
    play(stage, {kind, hole, offers}) {
      stage.paint(soft("studio", "#a6f2dc", "#6fd6b9") + range(6).flatMap(r => range(6).map(c => dot(c * 20 + (r % 2 ? 10 : 0), r * 16 + 4, 2.600, "#fff", 2.600, ' opacity=".28"'))).join("") + soft("desk", "#d99c60", "#b06f36", "M0 88Q50 85 100 88V120H0z") + nib("M0 88Q50 85 100 88", "#f3c48e", 1.500) + nib("M4 99q30-2 46 0M60 116q20-2 36 0", "#9c5f2b", .800, ' opacity=".45"')); stage.put("", 50, 44, 78, {name: "canvas"}); const W = 72, u = W / 100, [x, y] = corner(hole), spot = [50 - W / 2 + (x + PART / 2) * u, 45 - W / 2 + (y + PART / 2) * u], pic = stage.put(headArt(kind), 50, 45, W); stage.show(pic); const gap = stage.put("", ...spot, PART * u, {name: "gap", text: "?"}); stage.show(gap, 80);
      stage.choose(offers, hole, {face: n => piece(kind, n), w: 21, name: "piece", hit(e) { gap.textContent = ""; e.firstChild.style.visibility = "hidden"; const e2 = stage.put(piece(kind, hole), e.at.x, e.at.y, PART * u, {name: "piece", z: 5}); stage.glide(e2, ...spot, 320, {ease: "cubic-bezier(.4, 0, .2, 1)", high: 3}).then(() => stage.beat(e2, [{transform: "scale(1.1)"}, {transform: "scale(.97)", offset: .6}, {transform: "none"}], 200)); }});
    }
  };
}
