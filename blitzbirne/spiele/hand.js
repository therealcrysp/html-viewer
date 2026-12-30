"use strict";
/* Minispiele zum Anfassen: ziehen, wischen, bauen */
{
  const ALL = "M0 0h100v120H0z", full = (color, d = ALL) => flat(d, color);
  /* Eine Fläche mit weichem Verlauf von oben nach unten. key macht den Namen eindeutig. */
  const fade = (key, top, low, d = ALL, more = "") => `<defs><linearGradient id="hand-${key}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>${flat(d, `url(#hand-${key})`, more)}`;
  /* Ein heller Schein, der nach außen ausläuft */
  const glow = (key, x, y, r, color = "#fff", opacity = .6) => `<defs><radialGradient id="hand-${key}"><stop stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>${dot(x, y, r, `url(#hand-${key})`)}`;
  const cloud = (x, y, k = 1, opacity = .95) => `<g transform="translate(${x} ${y}) scale(${k})" opacity="${opacity}">${flat("M-14 6a6 6 0 0 1 0-12 9 9 0 0 1 16-4 7 7 0 0 1 11 5 5.500 5.500 0 0 1 1 11z", "#fff")}</g>`;
  const tuft = (x, y, color) => nib(`M${x - 1.1} ${y}q0-1.700-1.300-2.400M${x} ${y}q-.3-2 .3-3.600M${x + 1.1} ${y}q0-1.700 1.300-2.400`, color, .9);

  /* Den Burger genau so stapeln wie auf dem Bestellzettel */
  const STACK = ["patty", "cheese", "salad", "tomato", "onion", "egg"], slice = kind => tile(`${kind}Layer`, 0, -36), LID = tile("bunTop", 0, -32), BASE = tile("bunBase", 0, -38), layer = (kind, box = "0 0 100 28") => `<svg viewBox="${box}" aria-hidden="true">${slice(kind)}</svg>`;
  GAMES.burger = {
    kind: "order", icon: () => `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(0 10)">${LID}</g><g transform="translate(0 40)">${slice("salad")}</g><g transform="translate(0 48)">${slice("patty")}</g><g transform="translate(0 70)">${BASE}</g></svg>`,
    plan(dice) { const kinds = STACK, layers = []; while (layers.length < 5) { const k = oneOf(dice, kinds); if (k !== layers.at(-1) && layers.filter(x => x === k).length < 2) layers.push(k); } return {layers, shelf: mixed(dice, kinds)}; }, // layers: von unten nach oben
    play(stage, {layers, shelf}) {
      stage.paint(fade("grill", "#ffa283", "#ff8560") + range(5).map(i => `<rect x="${i * 22 + .5}" y="-8" width="11" height="80" rx="5.500" fill="#fff" opacity=".13"/>`).join("") + glow("grillGlow", 71, 50, 38, "#fff1d6") + fade("counter", "#fffaf0", "#ffe3c6", "M0 78h100v42H0z") + nib("M-2 79h104", "#e8d3f5", 2)); const X = 71, note = stage.put(`<svg viewBox="0 0 100 150">${blob(`M14 4h72q10 0 10 10v124${"a9.200 6 0 0 1-18.400 0".repeat(5)}V14Q4 4 14 4z`, "#fffaf0")}<g transform="translate(13 ${104}) scale(.74)">${BASE}</g>${layers.map((k, i) => `<g transform="translate(13 ${90 - i * 14}) scale(.74)">${slice(k)}</g>`).join("")}<g transform="translate(13 ${90 - 5 * 14 - 10}) scale(.74)">${LID}</g></svg>`, 24, 40, 40, {name: "order", turn: -3}); let at = 0;
      const drop = (svg, y, w = 48) => { const e = stage.put(svg, X, y - 40, w, {z: 2 + at}); pile.push(e); stage.beat(e, [{opacity: 0}, {opacity: 1}], 70); return stage.glide(e, X, y, 170, {ease: "cubic-bezier(.5, 0, .9, .6)"}).then(() => { sound.tock(); const unit = stage.box.clientWidth / 100; // Der ganze Stapel federt nach, oben am stärksten
        pile.forEach((part, i) => { const deep = 1.1 * unit * (i + 1) / pile.length; stage.beat(part, [{transform: "none"}, {transform: `translateY(${deep}px) scale(1.06, .84)`, offset: .3}, {transform: `translateY(${-deep * .5}px) scale(.98, 1.06)`, offset: .62}, {transform: "none"}], 260, {easing: "ease-in-out"}); }); return e; }); }; const pile = [stage.put(`<svg viewBox="0 0 100 25">${BASE}</svg>`, X, 71, 48)]; stage.show(note);
      shelf.forEach((k, i) => { const e = stage.put(layer(k, "-4 -8 108 44"), 19 + i % 3 * 31, i < 3 ? 91 : 109, 29, {name: "tray-item", label: T.option(i + 1), tap: async () => { if (at >= layers.length) return; if (k !== layers[at]) return stage.lose(e); const n = at++; stage.beat(e, [{transform: "none"}, {transform: "scale(.88)"}, {transform: "none"}], 140); drop(layer(k), 64.500 - n * 7); if (at === layers.length) { const lid = await drop(`<svg viewBox="0 0 100 38">${LID}</svg>`, 64.500 - 5 * 7 - 1.500); stage.win(lid); } }}); });
    }
  };

  /* Das beschlagene Fenster freiwischen: Wer schaut da herein? */
  GAMES.window = {
    kind: "hand", icon: () => tileArt("iconWindow"),
    plan: dice => ({guest: oneOf(dice, KINDS), sky: oneOf(dice, ["#8fdcff", "#ffc27a", "#b7a5ff"])}),
    play(stage, {guest, sky}) {
      stage.paint(full(sky) + glow("sun", 74, 26, 44, "#fff", .7) + cloud(30, 21, 1.1) + cloud(80, 37, .7, .75) + full("#a6df6a", "M0 90q24-13 52-4 26-9 48 2v32H0z") + fade("lawn", "#8bd450", "#5fb53c", "M0 96q50-13 100 0v24H0z")); const face = stage.put(headArt(guest, {open: true}), 50, 66, 66); const c = make("canvas", "fog"), W = 200, H = 240, pen = c.getContext("2d"), done = new Set(), all = 10 * 12; c.width = W; c.height = H; stage.box.append(c);
      const mist = pen.createLinearGradient(0, 0, 0, H); mist.addColorStop(0, "#e9f3fb"); mist.addColorStop(1, "#c6dbec"); pen.fillStyle = mist; pen.fillRect(0, 0, W, H);
      const puff = (x, y, r, color) => { const g = pen.createRadialGradient(x, y, 0, x, y, r); [.75, .5, 0].forEach((a, i) => g.addColorStop(i / 2, `rgba(${color}, ${a})`)); pen.fillStyle = g; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill(); }; // Weiche Flecken statt harter Kreise
      for (let i = 0; i < 26; i++) puff(i * 53 % W, i * 91 % H, 16 + i * 7 % 20, i % 3 ? "176, 204, 226" : "255, 255, 255"); for (let i = 0; i < 9; i++) puff(i * 71 % W, (i * 47 + 20) % H, 20, "158, 176, 124");
      for (let i = 0; i < 20; i++) { const x = (i * 61 + i * i * 13) % W, y = (i * 83 + 14) % H, r = 2.2 + i % 4 * .7; for (const [color, dx, dy, k] of [["#93b9d6", 0, 0, 1], ["#fff", .3, .4, .38]]) { pen.fillStyle = color; pen.beginPath(); pen.ellipse(x - r * dx, y - r * dy, r * k, r * k * 1.25, 0, 0, 7); pen.fill(); } } // Tropfen
      const frame = stage.paint(fade("frame", "#ffad5c", "#f07a1c", `${ALL}M14 5Q5 5 5 14v92q0 9 9 9h72q9 0 9-9V14q0-9-9-9z`, ' fill-rule="evenodd"') + `<rect x="5" y="5" width="90" height="110" rx="9" fill="none" stroke="${INK}" stroke-width="1.800"/>` + gleam("M2.600 40V15Q2.600 2.600 15 2.600h30", 1.1, .7), "scenery front"), rag = stage.put(tileArt("rag"), 50, 104, 25, {z: 6}); frame.style.zIndex = 5; pen.globalCompositeOperation = "destination-out"; pen.lineCap = "round"; pen.lineWidth = 2 * 12 * W / WIDE; let last = null, swish = 0, tilt = 0;
      const wipe = p => { last ||= p; pen.beginPath(); pen.moveTo(last.x * W / WIDE, last.y * W / WIDE); pen.lineTo(p.x * W / WIDE, p.y * W / WIDE + .01); pen.stroke(); const n = Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / 5) || 1; for (let i = 0; i <= n; i++) { const x = last.x + (p.x - last.x) * i / n, y = last.y + (p.y - last.y) * i / n; for (let a = 0; a < 12; a++) for (let b = 0; b < 10; b++) if (Math.hypot(b * 10 + 5 - x, a * 10 + 5 - y) < 10.500) done.add(a * 10 + b); } swish += Math.hypot(p.x - last.x, p.y - last.y); if (swish > 60) { swish = 0; sound.wipe(); } tilt += (Math.max(-22, Math.min(22, (p.x - last.x) * 7)) - tilt) * .25; rag.style.rotate = `${tilt.toFixed(1)}deg`; last = p; stage.place(rag, p.x, p.y); if (done.size >= all * .93) { stage.beat(c, [{opacity: 1}, {opacity: 0}], 250, {fill: "forwards"}); if (stage.open) stage.hop(face); stage.win(rag); } };
      const pad = stage.put("", 50, 60, 100, {name: "pad-all", z: 7}); stage.drag(pad, {down: p => { last = null; wipe(p); }, move: wipe});
    }
  };

  /* Ein kleines Labyrinth. Die Maus folgt dem Finger, aber nicht durch Wände. */
  const WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  GAMES.maze = {
    kind: "hand", icon: () => headArt("mouse"),
    plan(dice) { const W = 6, H = 7, open = range(W * H).map(() => 0), seen = new Set([(H - 1) * W]), path = [(H - 1) * W], start = path[0]; while (path.length) { const c = path.at(-1), x = c % W, y = Math.floor(c / W), next = WAYS.map(([dx, dy], d) => [x + dx, y + dy, d]).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H && !seen.has(b * W + a)); if (!next.length) { path.pop(); continue; } const [a, b, d] = oneOf(dice, next), n = b * W + a; open[c] |= 1 << d; open[n] |= 1 << (d + 2) % 4; seen.add(n); path.push(n); } return {W, H, open, start, goal: W - 1}; },
    play(stage, {W, H, open, start, goal}) {
      const S = 15.200, X = c => 50 + (c % W - (W - 1) / 2) * S, Y = c => 61 + (Math.floor(c / W) - (H - 1) / 2) * S, walls = range(W * H).map(c => { const x = X(c) - S / 2, y = Y(c) - S / 2; return [open[c] & 1 ? "" : `M${x} ${y}h${S}`, open[c] & 2 ? "" : `M${x + S} ${y}v${S}`, open[c] & 4 ? "" : `M${x} ${y + S}h${S}`, open[c] & 8 ? "" : `M${x} ${y}v${S}`].join(""); }).join("");
      stage.paint(fade("hedge", "#86d158", "#55a83c") + [[8, 5], [30, 4.500], [55, 5], [83, 4.500], [22, 119], [64, 119]].map(([x, y]) => tuft(x, y, "#3f8f33")).join("") + full("#e6f5b8", `M${50 - W * S / 2} ${61 - H * S / 2}h${W * S}v${H * S}h${-W * S}z`) + glow("clearing", 50, 61, 58, "#fffbe0", .8) + range(W * H).filter(c => c % 5 === 2).map(c => tuft(X(c) + 3, Y(c) + 4, "#bcd98a")).join("")); const crumbs = stage.paint(`<path d="" fill="none" stroke="#ffb0c5" stroke-width="4.400" stroke-linecap="round" stroke-linejoin="round"/>`), trail = crumbs.querySelector("path"); stage.paint(`<path d="${walls}" stroke="${INK}" stroke-width="4.200" stroke-linecap="round" fill="none"/><path d="${walls}" stroke="#3f9a3a" stroke-width="2.400" stroke-linecap="round" fill="none"/><path d="${walls}" stroke="#8fdc6a" stroke-width=".8" stroke-linecap="round" fill="none" transform="translate(-.3 -.4)"/>`); const cheese = stage.put(tileArt("cheese"), X(goal), Y(goal), 12), mouse = stage.put(headArt("mouse"), X(start), Y(start), 13, {z: 3}); let at = start; const steps = [start], pad = stage.put("", 50, 60, 100, {name: "pad-all", z: 5});
      /* Die Maus läuft jeden Schritt des Wegs nach, umso schneller, je weiter sie zurückliegt. So huscht sie nie durch eine Wand. */
      const route = []; let lean = 0; stage.every(dt => {
        let {x, y} = mouse.at, far = dt * S * (.016 + route.length * .006); const was = x; if (!route.length && Math.abs(lean) < .1) return;
        while (far > 0 && route.length) { const dx = X(route[0]) - x, dy = Y(route[0]) - y, d = Math.hypot(dx, dy), k = d > far ? far / d : 1; x += dx * k; y += dy * k; far -= d; if (k === 1 && route.shift() === goal) { cheese.remove(); stage.hop(mouse); } }
        lean += (Math.max(-14, Math.min(14, (x - was) * 6)) - lean) * .3; mouse.style.rotate = `${lean.toFixed(1)}deg`; stage.place(mouse, x, y);
      });
      const go = p => { for (let n = 0; n < 60; n++) { const dx = p.x - X(at), dy = p.y - Y(at), wish = Math.abs(dx) > Math.abs(dy) ? [[dx > 0 ? 1 : 3, Math.abs(dx)], [dy > 0 ? 2 : 0, Math.abs(dy)]] : [[dy > 0 ? 2 : 0, Math.abs(dy)], [dx > 0 ? 1 : 3, Math.abs(dx)]], way = wish.find(([d, far]) => far > S * .55 && open[at] >> d & 1); if (!way) return; const [mx, my] = WAYS[way[0]]; at += mx + my * W; if (steps.at(-2) === at) steps.pop(); else steps.push(at); trail.setAttribute("d", steps.map((c, i) => `${i ? "L" : "M"}${X(c)} ${Y(c)}`).join("")); route.push(at); sound.tick(steps.length % 6); if (at === goal) return stage.win(cheese); } };
      stage.drag(pad, {down: go, move: go});
    }
  };

  /* Rohre drehen, bis das Wasser in der Wanne ankommt */
  const PIECES = {line: 5, bend: 3, cross: 7}, spin = (mask, n) => (mask << n | mask >> 4 - n) & 15, tube = kind => sym(tile(`${kind}Pipe`) + `<g class="flow">${tile(`${kind}Water`, -12, -12, 124)}</g>`, 100);
  GAMES.pipes = {
    kind: "think", icon: () => sym(tile("tap", 6, -4, 72) + tile("iconDrop"), 100),
    plan(dice) {
      const W = 3, H = 3; let path; do { path = [0]; const seen = new Set(path); while (path.at(-1) !== 8) { const c = path.at(-1), next = WAYS.map(([dx, dy]) => [c % W + dx, Math.floor(c / W) + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < H).map(([x, y]) => y * W + x).filter(n => !seen.has(n)); if (!next.length) break; const n = oneOf(dice, next); path.push(n); seen.add(n); } } while (path.at(-1) !== 8 || path.length < 5);
      const need = range(9).map(() => 0); path.forEach((c, i) => { const to = path[i + 1], from = path[i - 1], dir = (a, b) => 1 << WAYS.findIndex(([dx, dy]) => a % W + dx === b % W && Math.floor(a / W) + dy === Math.floor(b / W)); need[c] = (from === undefined ? 1 : dir(c, from)) | (to === undefined ? 4 : dir(c, to)); }); // Das Wasser kommt oben links herein und geht unten rechts hinaus
      const base = need.map(m => m ? [PIECES.line, spin(PIECES.line, 1)].includes(m) ? "line" : "bend" : oneOf(dice, ["line", "bend", "cross"])); let turns; do turns = base.map(() => dice(4)); while (flows(base, turns)); return {base, turns, need};
    },
    play(stage, {base, turns}) {
      stage.paint(fade("bath", "#6fd0d8", "#48aebb") + range(6).flatMap(r => range(5).map(c => `<rect x="${c * 20 + .9}" y="${r * 20 - 5.1}" width="18.200" height="18.200" rx="4.500" fill="#fff" opacity="${(r + c) % 2 ? .2 : .11}"/>` + gleam(`M${c * 20 + 4} ${r * 20 + 1}q0-3 3-3`, .9, .4))).join("") + fade("floor", "#dcf7f8", "#a9dfe4", "M0 108h100v12H0z") + nib("M-2 108.600h104", "#fff", 1.200)); const S = 25, X = c => 50 + (c % 3 - 1) * S, Y = c => 56 + (Math.floor(c / 3) - 1) * S, now = [...turns], tiles = [];
      stage.put(tileArt("tap"), X(0) - 5.700, 11, 17, {z: 2}); const tub = stage.put(`<svg viewBox="0 0 160 70" aria-hidden="true">${tile("tub", 0, -45, 160)}<g transform="translate(48 -30) scale(.6)">${tile("duck")}</g>${tile("tubRim", 0, -45, 160)}</svg>`, 62, 107, 44);
      const refresh = () => { const wet = soaked(base, now), order = [...wet]; tiles.forEach((e, c) => { e.style.setProperty("--late", `${Math.max(0, order.indexOf(c)) * 45}ms`); e.classList.toggle("wet", wet.has(c)); }); return flows(base, now); }; base.forEach((kind, c) => { const e = stage.put(tube(kind), X(c), Y(c), S, {name: "pipe", label: T.option(c + 1), tap: () => { now[c]++; sound.creak(); e.firstChild.style.rotate = `${now[c] * 90}deg`; if (refresh()) { sound.splash(); stage.hop(tub); stage.win(tub); } }}); e.firstChild.style.rotate = `${now[c] * 90}deg`; tiles.push(e); }); refresh();
    }
  };
  /* Bis wohin das Wasser kommt, von oben links aus */
  function soaked(base, turns) { const mask = c => spin(PIECES[base[c]], turns[c] % 4), wet = new Set(), open = mask(0) & 1 ? [0] : []; while (open.length) { const c = open.pop(); if (wet.has(c)) continue; wet.add(c); WAYS.forEach(([dx, dy], d) => { const x = c % 3 + dx, y = Math.floor(c / 3) + dy, n = y * 3 + x; if (mask(c) >> d & 1 && x >= 0 && y >= 0 && x < 3 && y < 3 && mask(n) >> (d + 2) % 4 & 1) open.push(n); }); } return wet; }
  function flows(base, turns) { return soaked(base, turns).has(8) && !!(spin(PIECES[base[8]], turns[8] % 4) & 4); }

  /* Kabelsalat: Welcher Stecker gehört zur Lampe? */
  const PLUG = tileArt("plug");
  GAMES.cables = {
    kind: "hand", icon: () => PLUG,
    plan(dice) { const rows = [range(4)]; while (rows.length < 5) { const next = mixed(dice, range(4)); if (next.every((v, i) => v !== rows.at(-1)[i]) || rows.length === 4) rows.push(next); } const ends = rows.at(-1), lamp = dice(4); return {rows, ends, devices: (rest => range(4).map(i => i === lamp ? "bulb" : rest.pop()))(mixed(dice, ["clock", "tv", "radio"])), lamp, right: ends[lamp], over: range(4).map(() => mixed(dice, range(4)))}; }, // rows[r][i]: Spalte von Kabel i auf Höhe r
    play(stage, {rows, devices, right, lamp, over}) {
      stage.paint(fade("wall", "#ffe59a", "#ffcf66") + range(5).flatMap(r => range(6).map(c => dot(c * 20 + r % 2 * 10, 40 + r * 18, 1.7, "#fff", 1.7, ' opacity=".35"'))).join("") + fade("shelf", "#fff6d8", "#ffeab3", "M0 0h100v24q0 6-6 6H6q-6 0-6-6z") + nib("M6 31h88", "#e8ab3c", 1.2, ' opacity=".5"')); const X = c => 14 + c * 24, Y = r => 28 + r * 16, seg = (i, r) => `M${X(rows[r][i])} ${Y(r) - (r ? 0 : 5)}V${Y(r)}C${X(rows[r][i])} ${Y(r) + 9} ${X(rows[r + 1][i])} ${Y(r) + 7} ${X(rows[r + 1][i])} ${Y(r + 1)}${r === 3 ? "v5" : ""}`, wire = (d, color, name = "") => `<path d="${d}" stroke="${INK}" stroke-width="5.800" fill="none"/><path class="${name}" d="${d}" stroke="${color}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#fff" stroke-width=".8" fill="none" opacity=".5" transform="translate(-.6 0)"/>`;
      stage.paint(range(4).map(r => over[r].map(i => wire(seg(i, r), "#5fb7ff", `w${i}`)).join("")).join("")); const things = devices.map((k, i) => stage.put(tileArt(k), X(i), 17, 20, {name: "device"}));
      range(4).forEach(c => { const i = rows.at(-1).indexOf(c), e = stage.put(PLUG, X(c), 104, 21, {name: "plug", label: T.option(c + 1), tap: () => { for (const w of stage.box.querySelectorAll(`.w${i}`)) w.setAttribute("stroke", c === right ? "#74d444" : "#ff4747"); if (c === right) { things[lamp].classList.add("lit"); sound.zap(); stage.hop(things[lamp]); stage.win(e); } else { stage.shake(things[i]); sound.zap(true); stage.lose(e); } }}); stage.show(e, c * 50); });
    }
  };

  /* Nur Essbares ins Maul, alles andere in die Tonne */
  const BIN = tileArt("bin"), GULP = open => tileArt(open ? "gulpOpen" : "gulpShut");
  GAMES.hungry = {
    kind: "hand", icon: () => GULP(true),
    plan(dice) { const list = []; while (list.length < 7) { const food = dice(9) < 5, kind = oneOf(dice, food ? FOOD : STUFF); if (!list.some(x => x.kind === kind) && list.slice(-3).filter(x => x.food === food).length < 3) list.push({kind, food}); } return {list}; },
    play(stage, {list}) {
      stage.paint(fade("kitchen", "#ffcbdc", "#ff9dbd") + flat("M0 0h54q-9 24-3 48t-1 48H0z", "#fff", ' opacity=".22"') + glow("treat", 50, 36, 32, "#fff", .75) + fade("table", "#dca066", "#b8743f", "M0 92h100v28H0z") + nib("M-2 93h104", "#f2c48f", 1.8) + nib("M8 103h26M44 104h34M22 112h40M74 113h18", "#99602e", 1.1, ' opacity=".45"')); let at = 0, item = null; const marks = list.map((_, i) => stage.put("", 50 + (i - 3) * 8, 7, 5, {name: "mark"})), bring = () => { item = stage.put(tileArt(list[at].kind), 50, 36, 32, {z: 3}); stage.show(item); };
      const bin = stage.put(BIN, 24, 82, 34, {name: "side", label: T.binIt, tap: () => give(false)}), maw = stage.put(GULP(true), 76, 80, 42, {name: "side", label: T.eatIt, tap: () => give(true)});
      /* Maul und Tonne federn nur auf der Stelle: Hüpften sie hoch, lägen sie kurz unter der Wischfläche und der nächste Tipper ginge verloren */
      const give = eat => { if (!item) return; const e = item, right = list[at].food === eat, to = eat ? maw : bin; item = null; e.animate([{scale: 1, rotate: e.style.rotate || "0deg"}, {scale: .95, offset: .4}, {scale: .25, rotate: `${eat ? 50 : -50}deg`}], {duration: 210, fill: "forwards"}); stage.glide(e, to.at.x, to.at.y - (eat ? 0 : 10), 210, {high: 7, ease: "cubic-bezier(.35, 0, .75, .8)"}).then(() => e.remove()); if (!right) { if (eat) sound.clang(); return stage.lose(to); } marks[at].classList.add("on"); if (eat) { sound.munch(); maw.innerHTML = GULP(false); setTimeout(() => { if (stage.on) maw.innerHTML = GULP(true); }, 190); } else sound.tock(); stage.beat(to, [{transform: "none"}, {transform: "scale(1.1, .9)", offset: .3}, {transform: "scale(.96, 1.05)", offset: .65}, {transform: "none"}], 260, {delay: 90, easing: "ease-in-out"}); if (++at === list.length) return stage.win(to); stage.wait(130).then(bring); };
      let from = null; const pad = stage.put("", 50, 36, 100, {name: "pad-top", z: 4}); stage.drag(pad, {down: p => { from = p; item?.getAnimations().forEach(a => a.finish()); }, move: p => { if (from && item) { stage.place(item, 50 + (p.x - from.x) * .8, 36); item.style.rotate = `${((p.x - from.x) * .6).toFixed(1)}deg`; } }, up: p => { const far = p.x - from.x; from = null; if (Math.abs(far) > 12) give(far > 0); else if (item) { stage.beat(item, [{rotate: item.style.rotate || "0deg"}, {rotate: "0deg"}], 180); item.style.rotate = ""; stage.glide(item, 50, 36, 180, {ease: "cubic-bezier(.3, 1.4, .5, 1)"}); } }}); bring();
    }
  };

  /* Kitzeln, bis das Monster vor Lachen umfällt */
  const SKINS = ["#ff8a2b", "#2fd1c0", "#ff7fb2", "#a78bff"], JOLLY = (mood, skin) => sym(tile(`jelly${SKINS.indexOf(skin)}`) + tile(`jellyFace${Math.round(mood * 6)}`), 100);
  GAMES.tickle = {
    kind: "hand", icon: () => JOLLY(1, SKINS[0]),
    plan: dice => ({skin: oneOf(dice, SKINS)}),
    play(stage, {skin}) {
      stage.paint(full("#ffdf4a") + turnsOf(12, a => flat("M50 62Q41 10 34-50h32Q59 10 50 62z", "#ffc91a", ` opacity=".6" transform="rotate(${a} 50 62)"`)) + glow("fun", 50, 62, 58, "#fffbe0", .95) + full("#ffb0c9", "M0 98q26-10 54-3 24-6 46 2v23H0z") + fade("rug", "#ff9ab8", "#f26a96", "M0 103q50-9 100 0v17H0z") + dot(50, 98, 32, "#8f2455", 4, ' opacity=".2"')); const body = stage.put(JOLLY(0, skin), 50, 64, 74, {name: "jelly"}), feather = stage.put(tileArt("feather"), 80, 26, 27, {z: 5}), bar = stage.put('<i></i>', 50, 8, 80, {name: "gauge"}); let fun = 0, last = null, shown = 0, laugh = 0, sway = 0, giggle = 0;
      /* Solange gekitzelt wird, bebt der Bauch, und klingt danach sanft aus */
      if (!calm.matches) stage.every((dt, now) => { if (!stage.open) return false; if (giggle < .01) return; giggle *= .994 ** dt; const k = giggle * (.35 + fun * .65), wave = Math.sin(now / 38); body.style.rotate = `${(Math.sin(now / 61) * 3.5 * k).toFixed(2)}deg`; body.style.scale = `${(1 + wave * .03 * k).toFixed(3)} ${(1 - wave * .03 * k).toFixed(3)}`; });
      const rub = p => { const far = last ? Math.min(14, Math.hypot(p.x - last.x, p.y - last.y)) : 0; if (last) sway += (Math.max(-26, Math.min(26, (p.x - last.x) * 6)) - sway) * .25; feather.style.rotate = `${sway.toFixed(1)}deg`; last = p; stage.place(feather, p.x + 8, p.y - 8); if (Math.hypot(p.x - 50, p.y - 64) > 38 || !stage.open) return; fun = Math.min(1, fun + far / 620); laugh += far; giggle = Math.min(1, giggle + far / 40); if (laugh > 70) { laugh = 0; sound.giggle(fun); } bar.firstChild.style.width = `${fun * 100}%`; body.style.setProperty("--fun", fun.toFixed(2)); const mood = Math.floor(fun * 6) / 6; if (mood !== shown) { shown = mood; body.innerHTML = JOLLY(mood, skin); } if (fun >= 1) { stage.beat(body, [{rotate: "0deg", easing: "ease-out"}, {rotate: "-8deg", offset: .22, easing: "ease-in"}, {rotate: "94deg", offset: .72, easing: "ease-out"}, {rotate: "87deg", offset: .86, easing: "ease-in"}, {rotate: "94deg"}], 560, {fill: "forwards", easing: "linear"}); stage.win(feather); } };
      const pad = stage.put("", 50, 60, 100, {name: "pad-all", z: 7}); stage.drag(pad, {down: p => { last = null; rub(p); }, move: rub});
    }
  };

  /* Karotte zurückziehen und loslassen. Die Punkte zeigen den Anfang der Flugbahn. */
  const REST = [22, 86], PULL = 24, POWER = 5.4, FALL = 110, SHOTS = 5, flight = ([dx, dy], t) => [REST[0] + dx * POWER * t, REST[1] + dy * POWER * t + FALL * t * t / 2];
  GAMES.sling = {
    kind: "hand", icon: () => sym(tile("iconSling") + `<g transform="translate(24 2) scale(.52)">${tile("carrot")}</g>`, 100),
    plan(dice) { const high = dice(2); return {spots: range(2).map(i => [58 + dice(29), ((i + high) % 2 ? 26 : 62) + dice(16)])}; },
    play(stage, {spots}) {
      stage.paint(fade("sky", "#79d3ff", "#d3f3ff") + glow("sunny", 88, 10, 34, "#fff6c2", .95) + cloud(25, 32, 1.1) + cloud(66, 18, .75, .8) + full("#b5e57d", "M0 92q22-13 48-4 28-12 52 1v31H0z") + fade("meadow", "#93da58", "#5fb53c", "M0 98q50-10 100 0v22H0z") + [[10, 114], [36, 113], [52, 104], [70, 111], [90, 105]].map(([x, y]) => tuft(x, y, "#4a9a34")).join("")); const fork = stage.put(tileArt("slingshot"), REST[0], 94, 24);
      /* Das Gummi hängt an beiden Enden der Gabel und folgt der Karotte. Nach dem Schuss schwingt es aus. */
      const bands = [...stage.paint(nib("", INK, 2.6) + nib("", "#ff4f6d", 1.3)).querySelectorAll("path")], band = (x, y) => bands.forEach(e => e.setAttribute("d", `M16.200 87.400L${x.toFixed(2)} ${y.toFixed(2)} 27.800 87.400`)), slack = () => band(REST[0], REST[1] + 3); slack();
      const twang = ([dx, dy]) => { let t = 0; stage.every(dt => { t += dt; if (t > 380 || calm.matches) { slack(); return false; } if (!flying) return false; const k = Math.exp(-t / 90) * Math.cos(t / 26); band(REST[0] - dx * k * .6, REST[1] + 3 - dy * k * .6); }); stage.beat(fork, [0, -7, 5, -3, 1, 0].map(a => ({transform: `rotate(${a}deg)`})), 340); };
      const dots = range(7).map(i => stage.put("", ...REST, 2.6 - i * .2, {name: "track"})), hare = stage.put(headArt("rabbit"), ...spots[0], 25, {name: "hare"}), marks = range(SHOTS).map(i => stage.put(tileArt("carrot"), 8 + i * 8, 7, 8)), carrot = stage.put(tileArt("carrot"), ...REST, 16, {name: "shot", z: 3}), pad = stage.put("", 50, 60, 100, {name: "pad-all", z: 5}); let hits = 0, shots = 0, from = null, pull = [0, 0], flying = false; const aim = on => dots.forEach((e, i) => { e.hidden = !on; stage.place(e, ...flight(pull, (i + 1) * .065)); }); aim(false); stage.show(hare);
      const reload = () => { flying = false; slack(); stage.place(carrot, ...REST); carrot.style.rotate = ""; stage.show(carrot); };
      stage.drag(pad, {down: p => { if (flying) return false; from = p; pull = [0, 0]; }, move: p => { const x = from.x - p.x, y = from.y - p.y, k = Math.min(1, PULL / (Math.hypot(x, y) || 1)); pull = [x * k, y * k]; stage.place(carrot, REST[0] - pull[0], REST[1] - pull[1]); band(carrot.at.x, carrot.at.y + 1); aim(Math.hypot(...pull) >= 5); }, up: () => {
        aim(false); if (Math.hypot(...pull) < 5) { slack(); return stage.place(carrot, ...REST); } flying = true; twang(pull); marks[shots++].remove(); sound.toss(); let t = 0;
        stage.every(dt => {
          if (!stage.open) return false; t += dt / 1000; const [x, y] = flight(pull, t), [hx, hy] = spots[hits]; { const k = Math.min(1, t / .07), lag = 1 - k; stage.place(carrot, x - pull[0] * lag, y - pull[1] * lag); } carrot.style.rotate = `${t * 500}deg`;
          if (Math.hypot(x - hx, y - hy) < 12) { sound.munch(); hare.innerHTML = headArt("rabbit", {open: true}); if (++hits === spots.length) { carrot.remove(); stage.win(hare); return false; } } else if (y < 132 && x > -12 && x < 112) return true;
          if (shots === SHOTS) stage.lose(hare); else { if (hare.at.x !== spots[hits][0] || hare.at.y !== spots[hits][1]) { stage.hop(hare); stage.wait(260).then(() => { hare.innerHTML = headArt("rabbit"); return stage.glide(hare, ...spots[hits], 320, {high: 6}); }).then(reload); } else reload(); } return false;
        });
      }});
    }
  };
}
