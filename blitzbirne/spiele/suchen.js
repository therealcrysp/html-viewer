"use strict";
/* Minispiele zum Suchen und Vergleichen */
{
  const full = (color, d = "M0 0h100v120H0z") => flat(d, color);

  /* Neun Socken auf der Leine, nur zwei gehören zusammen */
  const WOOL = ["#ff5c9a", "#3f8cff", "#ffd21f", "#3fae5c", "#9a5cff", "#ff8a2b"], KNIT = {
    plain: () => "", bands: c => flat("M31.800 26h30.400v7H31.800zM31.800 40h30.400v7H31.800z", c), dots: c => dot(40, 29, 4.200, c) + dot(54, 29, 4.200, c) + dot(47, 40, 4.200, c) + dot(40, 51, 4.200, c) + dot(55, 51, 4.200, c), zigzag: c => nib("M34 33l6.500-7 6.500 7 6.500-7 6.500 7M34 48l6.500-7 6.500 7 6.500-7 6.500 7", c, 4.600),
    heart: c => flat("M47 54c-16-11-13-23-6-23 4 0 6 4 6 4s2-4 6-4c7 0 10 12-6 23z", c), star: c => flat(zigzag(5, 47, 40, 13, 5.600), c), rows: c => nib("M39 25v27M47 25v29M55 25v28", c, 4.200)
  };
  const sock = ([base, second, knit]) => blob("M30 12h34v34q0 9 8 14l12 8q12 10 4 20-9 10-25 3L40 74Q30 68 30 56z", base) + KNIT[knit](second) + flat("M83 69.500q9.500 9 3.300 17-4.300 4.700-11.300 4.500-1-14 8-21.500z", second) + blob("M27 6h40v14H27z", second), sockArt = kind => sym(sock(kind), 100);
  GAMES.socks = {
    kind: "look", icon: () => sockArt([WOOL[0], WOOL[2], "bands"]),
    plan(dice) { const all = WOOL.flatMap(a => WOOL.filter(b => b !== a).flatMap(b => Object.keys(KNIT).map(k => [a, b, k]))), first = oneOf(dice, all), list = [first, first]; while (list.length < 9) { const near = list.length < 6 ? all.filter(s => s.filter((v, i) => v === first[i]).length === 2) : all, s = oneOf(dice, near); if (!list.some(x => x.join() === s.join())) list.push(s); } const order = mixed(dice, range(9)); return {socks: order.map(i => list[i]), pair: [order.indexOf(0), order.indexOf(1)]}; },
    play(stage, {socks, pair}) {
      stage.paint(full("#bdeeff") + full("#fff", "M8 24q3-11 13-8 6-10 16-3 10 0 10 9 0 6-7 6H14q-7 0-6-4zM64 62q2-8 10-6 5-8 12-2 8 0 8 7 0 4-5 4H69q-6 0-5-3z") + full("#8bd450", "M0 108q50-10 100 0v12H0z") + [10, 48, 86].map(y => inked(`M-2 ${y - 3}Q50 ${y + 4} 102 ${y - 3}`, 1.4)).join("")); let first = null;
      socks.forEach((kind, i) => { const col = i % 3, row = Math.floor(i / 3), e = stage.put(sockArt(kind) + '<i class="peg"></i>', 19 + col * 31, 24 + row * 38, 30, {name: "sock", turn: [-4, 3, -2, 4][i % 4], label: T.option(i + 1), tap: () => {
        if (e === first) { e.classList.remove("on"); first = null; return sound.tick(); } e.classList.add("on"); if (!first) { first = e; return sound.tick(1); }
        if (pair.includes(i) && pair.includes(+first.dataset.i)) { stage.hop(first); stage.win(e); } else { stage.shake(first); stage.lose(e); }
      }}); e.dataset.i = i; stage.show(e, i * 30); });
    }
  };

  /* Steckbrief lesen und das richtige Monster antippen */
  const SKIN = ["#74d444", "#ff8a2b", "#8f7bff", "#2fd1c0", "#ff7fb2", "#ffd21f"], CROWN = {
    horns: both(blob("M30 24Q14 20 16 2q12 4 22 13z", "#fff6ea")), feelers: both(inked("M38 18Q34 6 26 4", 3.600) + disc(25, 4, 4.600, "#ff4747")), hat: blob("M22 21h56q3 7-28 7t-28-7z", "#2c4bd8") + blob("M34 20l2-20h28l2 20q-16 4-32 0z", "#3f6bff") + flat("M35 13h30l.700 6q-15 3.500-31.400 0z", "#ff5c9a"), bow: blob("M50 13L30 3q-6 9 0 20zM50 13l20-10q6 9 0 20z", "#ff5c9a") + disc(50, 13, 5.500, "#ff8fbf")
  }, JAW = {
    fangs: blob("M30 62h40q-3 17-20 17T30 62z", "#8f1d3f") + blob("M34 62h9l-4.500 9zM57 62h9l-4.500 9z", "#fff"), tongue: inked("M32 62q18 12 36 0") + blob("M46 67h16v10q-8 9-16 0z", "#ff6f8f"), grin: blob("M28 60q22 7 44 0-2 17-22 17T28 60z", "#fff") + inked("M39 63v12M50 64v13M61 63v12", 2.600), tiny: disc(50, 68, 5, "#8f1d3f", 6)
  }, GAZE = {1: [[50, 42, 13]], 2: [[37, 43, 9.500], [63, 43, 9.500]], 3: [[30, 45, 8], [50, 36, 8], [70, 45, 8]], 4: [[25, 47, 6.800], [41, 37, 6.800], [59, 37, 6.800], [75, 47, 6.800]]};
  const monster = ({eyes, top, jaw, skin}) => blob("M13 94V54C13 29 28 17 50 17s37 12 37 37v40l-12-8-12.500 8-12.500-8-12.500 8L25 86z", SKIN[skin]) + flat("M20 60C20 36 30 25 46 23 32 33 28 50 29 76l-9-3z", "#fff", ' opacity=".28"') + CROWN[top] + GAZE[eyes].map(([x, y, r]) => eye(x, y, r)).join("") + JAW[jaw];
  GAMES.wanted = {
    kind: "look", icon: () => sym(monster({eyes: 3, top: "horns", jaw: "fangs", skin: 0}), 100),
    plan(dice) {
      const any = {eyes: [1, 2, 3, 4], top: Object.keys(CROWN), jaw: Object.keys(JAW)}, keys = Object.keys(any), who = Object.fromEntries(keys.map(k => [k, oneOf(dice, any[k])])), list = [who], same = (a, b) => keys.every(k => a[k] === b[k]);
      while (list.length < 6) { const other = {...who}; for (const k of some(dice, keys, list.length < 4 ? 1 : 2)) other[k] = oneOf(dice, any[k].filter(v => v !== who[k])); if (!list.some(m => same(m, other))) list.push(other); }
      const crowd = mixed(dice, list), skins = mixed(dice, range(6)); return {who: crowd.indexOf(who), crowd: crowd.map((m, i) => ({...m, skin: skins[i]}))};
    },
    play(stage, {who, crowd}) {
      stage.paint(full("#5b3f8f") + full("#6b4ca6", "M0 0h50v14H0zM50 14h50v14H50zM0 28h50v14H0zM50 42h50v14H50z") + full("#3d2a66", "M0 112h100v8H0z")); const m = crowd[who], paper = stage.put("", 50, 24, 70, {name: "poster"}); paper.append(make("b", "", T.wantedTitle), ...[T.clue.eyes(m.eyes), T.clue.top[m.top], T.clue.jaw[m.jaw]].map(t => make("span", "", t)));
      crowd.forEach((c, i) => { const e = stage.put(sym(monster(c), 100), 19 + i % 3 * 31, i < 3 ? 65 : 98, 28, {label: T.option(i + 1), tap: () => i === who ? stage.win(e) : stage.lose(e)}); stage.show(e, 60 + i * 50); });
    }
  };

  /* Zwanzig Badeenten, eine tanzt aus der Reihe */
  const TWIST = {flip: d => `<g transform="matrix(-1 0 0 1 100 0)">${d}</g>`, sleepy: d => d.replace(eye(68, 20, 6.500, {dx: .3}), eye(68, 19, 6.500, {shut: true})), beak: d => d.replace("#ff8a2b", "#3f8cff"), hatted: d => d + blob("M46 8h38q2 4-19 4T46 8z", INK) + blob("M54 7V-8h22V7z", INK)};
  GAMES.odd = {
    kind: "look", icon: () => thingArt("duck"),
    plan: dice => ({odd: dice(20), twist: oneOf(dice, Object.keys(TWIST)), flip: !!dice(2)}),
    play(stage, {odd, twist, flip}) {
      stage.paint(full("#7fdcff") + full("#5cc8f5", "M0 26q12-6 25 0t25 0 25 0 25 0v12q-12 6-25 0t-25 0-25 0-25 0zM0 74q12-6 25 0t25 0 25 0 25 0v12q-12 6-25 0t-25 0-25 0-25 0z") + [[12, 8, 4], [88, 112, 5], [50, 60, 3], [30, 114, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".6"/>`).join(""));
      range(20).forEach(i => { const e = stage.put(sym(i === odd ? TWIST[twist](STUFF.duck) : STUFF.duck, 100), 14 + i % 4 * 24, 13 + Math.floor(i / 4) * 23.500, 20, {name: `duckling${flip ? " flipped" : ""}`, label: T.option(i + 1), tap: () => i === odd ? stage.win(e) : stage.lose(e)}); e.firstChild.style.animationDelay = `${-i * .37 % 1.6}s`; });
    }
  };

  /* Nur der Schatten ist zu sehen, gedreht noch dazu */
  GAMES.shadow = {
    kind: "look", icon: () => `<span class="shade">${headArt("rabbit")}</span>`,
    plan(dice) { const offers = some(dice, KINDS, 6); return {offers, who: dice(6), turn: (dice(3) - 1) * 90 + (dice(2) ? 25 : -25)}; },
    play(stage, {offers, who, turn}) {
      stage.paint(full("#ffd98a") + full("#ffe9b8", "M50-6C82-6 98 18 98 40S80 78 50 78 2 62 2 40 18-6 50-6z") + full("#e8a24a", "M0 78h100v42H0z")); const s = stage.put(headArt(offers[who]), 50, 38, 52, {name: "shade", turn});
      offers.forEach((kind, i) => { const e = stage.put(headArt(kind), 19 + i % 3 * 31, i < 3 ? 85 : 106, 20, {name: "badge", label: T.option(i + 1), tap: () => { if (i === who) { s.classList.add("lit"); stage.beat(s, [{rotate: `${turn}deg`}, {rotate: "0deg"}], 420, {fill: "forwards"}); stage.win(e); } else stage.lose(e); }}); stage.show(e, i * 40); });
    }
  };

  /* Im Dunkeln leuchtet nur die Taschenlampe unter dem Finger */
  const ROOM = full("#8d6bd6") + full("#7a59c4", "M0 0h12v78H0zM24 0h12v78H24zM48 0h12v78H48zM72 0h12v78H72zM96 0h4v78h-4z") + full("#b8743f", "M0 78h100v42H0z") + full("#a8642f", "M0 90h100v2H0zM0 104h100v2H0z") + `<rect x="60" y="8" width="26" height="24" fill="#23356e" stroke="${INK}" stroke-width="2.400"/><path d="M73 8v24M60 20h26" stroke="${INK}" stroke-width="1.800"/>` + `<ellipse cx="46" cy="100" rx="34" ry="11" fill="#ff7fb2" stroke="${INK}" stroke-width="1.800"/>`;
  GAMES.cats = {
    kind: "hand", icon: () => headArt("cat"),
    plan(dice) { const spots = mixed(dice, range(12)).slice(0, 8), at = s => [15 + s % 3 * 34 + dice(5) - 2, 15 + Math.floor(s / 3) * 27 + dice(5) - 2]; return {cats: spots.slice(0, 3).map(at), clutter: spots.slice(3).map(at).map(([x, y], i) => [x, y, some(diceOf(dice(1e6)), ["cactus", "umbrella", "clock", "duck", "shoe", "soap", "brick"], 5)[i]])}; },
    play(stage, {cats, clutter}) {
      stage.paint(ROOM); for (const [x, y, kind] of clutter) stage.put(thingArt(kind), x, y, 19); const list = cats.map(([x, y]) => stage.put(headArt("cat"), x, y, 21, {name: "cat"})); let left = 3;
      const dark = stage.put("", 50, 60, 100, {name: "dark"}), shine = (x, y) => { dark.style.setProperty("--lx", `${x}cqw`); dark.style.setProperty("--ly", `${y}cqw`); }; shine(50, 112);
      const look = ({x, y}) => { y -= 7; shine(x, y); for (const [i, e] of list.entries()) if (!e.found && Math.hypot(cats[i][0] - x, cats[i][1] - y) < 10) { e.found = true; e.innerHTML = headArt("cat", {open: true}); e.style.zIndex = 5; e.classList.add("found"); stage.hop(e); stage.burst(...cats[i], ["#ffe45c", "#fffaf0"], 7, 13); sound.meow(); if (!--left) stage.win(e); } };
      stage.drag(dark, {down: look, move: look});
    }
  };

  /* Aus dem Bild fehlt ein Viertel. Zur Wahl stehen alle vier, die Spiegelbilder sehen sich ähnlich. */
  const PART = 30, corner = n => [20 + n % 2 * PART, 24 + (n >> 1) * PART], piece = (kind, n) => `<svg viewBox="${corner(n).join(" ")} ${PART} ${PART}" aria-hidden="true">${HEADS[kind]({})}</svg>`;
  GAMES.puzzle = {
    kind: "look", icon: () => sym(blob("M14 14h72v72H14z", "#7ed0ff") + blob("M50 14h36v36H72q4 12-6 12t-6-12H50V38q-12 4-12-6t12-6z", "#ffd21f"), 100),
    plan: dice => ({kind: oneOf(dice, KINDS), hole: dice(4), offers: mixed(dice, range(4))}),
    play(stage, {kind, hole, offers}) {
      stage.paint(full("#7be0c3") + full("#97ebd3", "M0 0h50v44H0zM50 44h50v44H50z") + full("#c98a50", "M0 88h100v32H0z") + full("#a8672f", "M0 88h100v3H0z")); stage.put("", 50, 44, 78, {name: "canvas"}); const W = 72, u = W / 100, [x, y] = corner(hole), spot = [50 - W / 2 + (x + PART / 2) * u, 45 - W / 2 + (y + PART / 2) * u], pic = stage.put(headArt(kind), 50, 45, W); stage.show(pic); const gap = stage.put("", ...spot, PART * u, {name: "gap", text: "?"}); stage.show(gap, 80);
      stage.choose(offers, hole, {face: n => piece(kind, n), w: 21, name: "piece", hit(e) { gap.textContent = ""; const e2 = stage.put(piece(kind, hole), e.at.x, e.at.y, PART * u, {name: "piece", z: 5}); stage.glide(e2, ...spot, 260); }});
    }
  };
}
