"use strict";
/* Minispiele zum Anfassen: ziehen, wischen, bauen */
{
  const full = (color, d = "M0 0h100v120H0z") => flat(d, color);

  /* Den Burger genau so stapeln wie auf dem Bestellzettel */
  const STACK = {
    patty: blob("M8 8q42-8 84 0 6 6 0 13-42 7-84 0-6-7 0-13z", "#8a4b2a"), cheese: blob("M4 7h92L84 16l-9-3-11 9-12-9H40l-9 7-9-7z", "#ffc933"), salad: blob("M4 10q6-8 14-3 8-7 16 0 8-6 16 0 8-6 16 0 8-6 16 0 9-4 14 4-4 10-12 6-8 7-17 1-9 7-18 0-9 6-17 0-9 5-15-1-9 2-13-7z", "#6ccf3f"), tomato: blob("M8 8h84q5 7 0 13H8q-5-6 0-13z", "#ff4f4f") + nib("M18 14.500h12M40 14.500h16M66 14.500h14", "#ffb0a0", 3), onion: blob("M10 9h80q5 5 0 10H10q-5-5 0-10z", "#f0d9ff") + nib("M20 14h18M48 14h12M70 14h10", "#b98bff", 2.600), egg: blob("M5 13q4-8 16-5 12-7 24-3 14-5 24 1 20-3 26 6-2 9-20 7-18 5-34 1-32 4-36-7z", "#fffaf0") + disc(52, 11, 15, "#ffc21f", 6)
  }, layer = (kind, box = "0 0 100 28") => `<svg viewBox="${box}" aria-hidden="true">${STACK[kind]}</svg>`, LID = blob("M6 32Q8 3 50 3t44 29q0 4-5 4H11q-5 0-5-4z", "#e9a85c") + nib("M30 15l3-2M48 9l4 0M66 14l3 2M42 21l3-1M58 21l3 1", "#fff3cf", 3.400), BASE = blob("M6 4h88q4 0 3 5-2 12-14 12H17Q5 21 3 9 2 4 6 4z", "#e9a85c");
  GAMES.burger = {
    kind: "order", icon: () => `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(0 10)">${LID}</g><g transform="translate(0 40)">${STACK.salad}</g><g transform="translate(0 48)">${STACK.patty}</g><g transform="translate(0 70)">${BASE}</g></svg>`,
    plan(dice) { const kinds = Object.keys(STACK), layers = []; while (layers.length < 5) { const k = oneOf(dice, kinds); if (k !== layers.at(-1) && layers.filter(x => x === k).length < 2) layers.push(k); } return {layers, shelf: mixed(dice, kinds)}; }, // layers: von unten nach oben
    play(stage, {layers, shelf}) {
      stage.paint(full("#ff8f6b") + full("#ffa283", "M0 0h20v80H0zM40 0h20v80H40zM80 0h20v80H80z") + full("#fffaf0", "M0 78h100v42H0z") + full("#e3d3ff", "M0 78h100v3H0z")); const X = 71, note = stage.put(`<svg viewBox="0 0 100 150">${blob("M4 4h92v138l-11.500-7-11.500 7-11.500-7-11.500 7-11.500-7-11.500 7-11.500-7L4 142z", "#fffaf0")}<g transform="translate(13 ${104}) scale(.74)">${BASE}</g>${layers.map((k, i) => `<g transform="translate(13 ${90 - i * 14}) scale(.74)">${STACK[k]}</g>`).join("")}<g transform="translate(13 ${90 - 5 * 14 - 10}) scale(.74)">${LID}</g></svg>`, 24, 40, 40, {name: "order", turn: -3}); let at = 0;
      const drop = (svg, y, w = 48) => { const e = stage.put(svg, X, y - 40, w, {z: 2 + at}); return stage.glide(e, X, y, 170, {ease: "ease-in"}).then(() => { sound.tock(); stage.beat(e, [{transform: "none"}, {transform: "scale(1.08, .8)"}, {transform: "none"}], 170); return e; }); }; stage.put(`<svg viewBox="0 0 100 25">${BASE}</svg>`, X, 71, 48); stage.show(note);
      shelf.forEach((k, i) => { const e = stage.put(layer(k, "-4 -8 108 44"), 19 + i % 3 * 31, i < 3 ? 91 : 109, 29, {name: "tray-item", label: T.option(i + 1), tap: async () => { if (at >= layers.length) return; if (k !== layers[at]) return stage.lose(e); const n = at++; stage.beat(e, [{transform: "none"}, {transform: "scale(.88)"}, {transform: "none"}], 140); drop(layer(k), 64.500 - n * 7); if (at === layers.length) { const lid = await drop(`<svg viewBox="0 0 100 38">${LID}</svg>`, 64.500 - 5 * 7 - 1.500); stage.win(lid); } }}); });
    }
  };

  /* Das beschlagene Fenster freiwischen: Wer schaut da herein? */
  GAMES.window = {
    kind: "hand", icon: () => sym(blob("M8 8h84v84H8z", "#bdeeff") + inked("M50 8v84M8 50h84") + blob("M58 62l26-10 8 22-26 12q-10-14-8-24z", "#ffd21f") + gleam("M18 40l18-20M20 78l14-16", 4, .8), 100),
    plan: dice => ({guest: oneOf(dice, KINDS), sky: oneOf(dice, ["#8fdcff", "#ffc27a", "#b7a5ff"])}),
    play(stage, {guest, sky}) {
      stage.paint(full(sky) + full("#fff", "M12 22q3-11 13-8 6-10 16-3 10 0 10 9 0 6-7 6H18q-7 0-6-4z") + full("#8bd450", "M0 92q50-12 100 0v28H0z")); stage.put(headArt(guest, {open: true}), 50, 66, 66); const c = make("canvas", "fog"), W = 200, H = 240, pen = c.getContext("2d"), done = new Set(), all = 10 * 12; c.width = W; c.height = H; stage.box.append(c);
      pen.fillStyle = "#dbe9f5"; pen.fillRect(0, 0, W, H); pen.fillStyle = "#c3d8ea"; for (let i = 0; i < 26; i++) { pen.beginPath(); pen.arc(i * 53 % W, i * 91 % H, 9 + i * 7 % 17, 0, 7); pen.fill(); } pen.fillStyle = "#a8b98a"; for (let i = 0; i < 9; i++) { pen.beginPath(); pen.ellipse(i * 71 % W, (i * 47 + 20) % H, 16, 9, i, 0, 7); pen.fill(); }
      const frame = stage.paint(`<path d="M2.500 2.500h95v115h-95z" fill="none" stroke="${INK}" stroke-width="7"/><path d="M2.500 2.500h95v115h-95z" fill="none" stroke="#ff8a2b" stroke-width="3.600"/>`, "scenery front"), rag = stage.put(sym(blob("M12 30q8-14 26-10 16-10 30 0 18-4 22 14 6 16-2 30-4 18-22 14-16 10-32 0-18 2-22-16-8-18 0-32z", "#ffd21f") + nib("M28 40q22 10 44 0M26 60q22 10 48 0", "#e0a800", 3.400), 100), 50, 104, 25, {z: 6}); frame.style.zIndex = 5; pen.globalCompositeOperation = "destination-out"; pen.lineCap = "round"; pen.lineWidth = 2 * 12 * W / WIDE; let last = null, swish = 0;
      const wipe = p => { last ||= p; pen.beginPath(); pen.moveTo(last.x * W / WIDE, last.y * W / WIDE); pen.lineTo(p.x * W / WIDE, p.y * W / WIDE + .01); pen.stroke(); const n = Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / 5) || 1; for (let i = 0; i <= n; i++) { const x = last.x + (p.x - last.x) * i / n, y = last.y + (p.y - last.y) * i / n; for (let a = 0; a < 12; a++) for (let b = 0; b < 10; b++) if (Math.hypot(b * 10 + 5 - x, a * 10 + 5 - y) < 10.500) done.add(a * 10 + b); } swish += Math.hypot(p.x - last.x, p.y - last.y); if (swish > 60) { swish = 0; sound.wipe(); } last = p; stage.place(rag, p.x, p.y); if (done.size >= all * .93) { stage.beat(c, [{opacity: 1}, {opacity: 0}], 250, {fill: "forwards"}); stage.win(rag); } };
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
      stage.paint(full("#6fbf4b") + full("#e6f5b8", `M${50 - W * S / 2} ${61 - H * S / 2}h${W * S}v${H * S}h${-W * S}z`)); const crumbs = stage.paint(`<path d="" fill="none" stroke="#ffb0c5" stroke-width="4.400" stroke-linecap="round" stroke-linejoin="round"/>`), trail = crumbs.querySelector("path"); stage.paint(`<path d="${walls}" stroke="${INK}" stroke-width="4.200" stroke-linecap="round" fill="none"/><path d="${walls}" stroke="#3f9a3a" stroke-width="2" stroke-linecap="round" fill="none"/>`); const cheese = stage.put(thingArt("cheese"), X(goal), Y(goal), 12), mouse = stage.put(headArt("mouse"), X(start), Y(start), 13, {z: 3}); let at = start; const steps = [start], pad = stage.put("", 50, 60, 100, {name: "pad-all", z: 5});
      const go = p => { for (let n = 0; n < 60; n++) { const dx = p.x - X(at), dy = p.y - Y(at), wish = Math.abs(dx) > Math.abs(dy) ? [[dx > 0 ? 1 : 3, Math.abs(dx)], [dy > 0 ? 2 : 0, Math.abs(dy)]] : [[dy > 0 ? 2 : 0, Math.abs(dy)], [dx > 0 ? 1 : 3, Math.abs(dx)]], way = wish.find(([d, far]) => far > S * .55 && open[at] >> d & 1); if (!way) return; const [mx, my] = WAYS[way[0]]; at += mx + my * W; if (steps.at(-2) === at) steps.pop(); else steps.push(at); trail.setAttribute("d", steps.map((c, i) => `${i ? "L" : "M"}${X(c)} ${Y(c)}`).join("")); stage.glide(mouse, X(at), Y(at), 70, {ease: "linear"}); sound.tick(steps.length % 6); if (at === goal) { cheese.remove(); return stage.win(mouse); } } };
      stage.drag(pad, {down: go, move: go});
    }
  };

  /* Rohre drehen, bis das Wasser in der Wanne ankommt */
  const PIECES = {line: 5, bend: 3, cross: 7}, spin = (mask, n) => (mask << n | mask >> 4 - n) & 15, tube = mask => { const arms = [[1, "V-2"], [2, "H102"], [4, "V102"], [8, "H-2"]].filter(([b]) => mask & b).map(([, d]) => `M50 50${d}`).join(""); return sym(`<rect x="3" y="3" width="94" height="94" rx="14" fill="#d9f7f8" stroke="${INK}" stroke-width="3" opacity=".5"/><path d="${arms}" stroke="${INK}" stroke-width="42" stroke-linejoin="round" fill="none"/><path d="${arms}" stroke="#ffb454" stroke-width="32" fill="none" stroke-linejoin="round"/><path class="flow" d="${arms}" stroke="#3f9bff" stroke-width="17" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`, 100); };
  const TAP = `<g transform="translate(6 -4) scale(.72)">${blob("M26 40h44q14 0 14 14v44H62V60H26z", "#c3cade")}${blob("M38 20h12v20H38zM26 12h36v10H26z", "#ff4f6d")}</g>`;
  GAMES.pipes = {
    kind: "think", icon: () => sym(TAP + blob("M50 66q14 17 14 23a14 11 0 0 1-28 0q0-6 14-23z", "#3f9bff"), 100),
    plan(dice) {
      const W = 3, H = 3; let path; do { path = [0]; const seen = new Set(path); while (path.at(-1) !== 8) { const c = path.at(-1), next = WAYS.map(([dx, dy]) => [c % W + dx, Math.floor(c / W) + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < H).map(([x, y]) => y * W + x).filter(n => !seen.has(n)); if (!next.length) break; const n = oneOf(dice, next); path.push(n); seen.add(n); } } while (path.at(-1) !== 8 || path.length < 5);
      const need = range(9).map(() => 0); path.forEach((c, i) => { const to = path[i + 1], from = path[i - 1], dir = (a, b) => 1 << WAYS.findIndex(([dx, dy]) => a % W + dx === b % W && Math.floor(a / W) + dy === Math.floor(b / W)); need[c] = (from === undefined ? 1 : dir(c, from)) | (to === undefined ? 4 : dir(c, to)); }); // Das Wasser kommt oben links herein und geht unten rechts hinaus
      const base = need.map(m => m ? [PIECES.line, spin(PIECES.line, 1)].includes(m) ? "line" : "bend" : oneOf(dice, ["line", "bend", "cross"])); let turns; do turns = base.map(() => dice(4)); while (flows(base, turns)); return {base, turns, need};
    },
    play(stage, {base, turns}) {
      stage.paint(full("#5bc0c9") + range(6).flatMap(r => range(5).map(c => (r + c) % 2 ? full("#6ccdd6", `M${c * 20} ${r * 20}h20v20h-20z`) : "")).join("") + full("#c9f0f2", "M0 108h100v12H0z")); const S = 25, X = c => 50 + (c % 3 - 1) * S, Y = c => 56 + (Math.floor(c / 3) - 1) * S, now = [...turns], tiles = [];
      stage.put(sym(blob("M26 40h44q14 0 14 14v44H62V60H26z", "#c3cade") + blob("M38 20h12v20H38zM26 12h36v10H26z", "#ff4f6d"), 100), X(0) - 5.700, 11, 17, {z: 2}); const tub = stage.put(`<svg viewBox="0 0 160 70" aria-hidden="true">${blob("M8 22h144q0 40-34 40H42Q8 62 8 22z", "#fffaf0")}${inked("M40 62l-6 6M120 62l6 6", 5)}<g transform="translate(48 -30) scale(.6)">${STUFF.duck}</g>${blob("M2 16h156v10H2z", "#ffb0c9")}</svg>`, 62, 107, 44);
      const refresh = () => { const wet = soaked(base, now); tiles.forEach((e, c) => e.classList.toggle("wet", wet.has(c))); return flows(base, now); }; base.forEach((kind, c) => { const e = stage.put(tube(PIECES[kind]), X(c), Y(c), S, {name: "pipe", label: T.option(c + 1), tap: () => { now[c]++; sound.creak(); e.firstChild.style.rotate = `${now[c] * 90}deg`; if (refresh()) { sound.splash(); stage.hop(tub); stage.win(tub); } }}); e.firstChild.style.rotate = `${now[c] * 90}deg`; tiles.push(e); }); refresh();
    }
  };
  /* Bis wohin das Wasser kommt, von oben links aus */
  function soaked(base, turns) { const mask = c => spin(PIECES[base[c]], turns[c] % 4), wet = new Set(), open = mask(0) & 1 ? [0] : []; while (open.length) { const c = open.pop(); if (wet.has(c)) continue; wet.add(c); WAYS.forEach(([dx, dy], d) => { const x = c % 3 + dx, y = Math.floor(c / 3) + dy, n = y * 3 + x; if (mask(c) >> d & 1 && x >= 0 && y >= 0 && x < 3 && y < 3 && mask(n) >> (d + 2) % 4 & 1) open.push(n); }); } return wet; }
  function flows(base, turns) { return soaked(base, turns).has(8) && !!(spin(PIECES[base[8]], turns[8] % 4) & 4); }

  /* Kabelsalat: Welcher Stecker gehört zur Lampe? */
  const DEVICES = {bulb: STUFF.bulb, clock: STUFF.clock, tv: inked("M50 24L34 6M50 24L68 8") + blob("M8 24h84q5 0 5 5v50q0 5-5 5H8q-5 0-5-5V29q0-5 5-5z", "#9a5cff") + blob("M14 34h54v40H14z", "#bdeeff") + dot(82, 44, 4, "#ffd21f") + dot(82, 60, 4, "#ffd21f") + eye(32, 50, 6) + eye(50, 50, 6) + inked("M34 63q7 5 14 0", 3), radio: inked("M24 34L70 8", 4) + blob("M8 34h84q5 0 5 5v42q0 5-5 5H8q-5 0-5-5V39q0-5 5-5z", "#ff8a2b") + disc(30, 60, 16, "#fffaf0") + dot(30, 60, 6) + blob("M56 46h32v11H56z", "#fffaf0") + dot(63, 71, 4.500) + dot(80, 71, 4.500)}, PLUG = sym(blob("M32 60v24M68 60v24", "none") + inked("M34 62v26M66 62v26", 8) + blob("M18 26q0-12 12-12h40q12 0 12 12v22q0 16-16 16H34q-16 0-16-16z", "#ff5c9a") + gleam("M28 26h22", 4, .7), 100);
  GAMES.cables = {
    kind: "hand", icon: () => PLUG,
    plan(dice) { const rows = [range(4)]; while (rows.length < 5) { const next = mixed(dice, range(4)); if (next.every((v, i) => v !== rows.at(-1)[i]) || rows.length === 4) rows.push(next); } const ends = rows.at(-1), lamp = dice(4); return {rows, ends, devices: (rest => range(4).map(i => i === lamp ? "bulb" : rest.pop()))(mixed(dice, ["clock", "tv", "radio"])), lamp, right: ends[lamp], over: range(4).map(() => mixed(dice, range(4)))}; }, // rows[r][i]: Spalte von Kabel i auf Höhe r
    play(stage, {rows, devices, right, lamp, over}) {
      stage.paint(full("#ffe08a") + full("#ffeab3", "M0 0h100v30H0z")); const X = c => 14 + c * 24, Y = r => 28 + r * 16, seg = (i, r) => `M${X(rows[r][i])} ${Y(r)}C${X(rows[r][i])} ${Y(r) + 9} ${X(rows[r + 1][i])} ${Y(r) + 7} ${X(rows[r + 1][i])} ${Y(r + 1)}`, wire = (d, color, name = "") => `<path d="${d}" stroke="${INK}" stroke-width="5.800" fill="none"/><path class="${name}" d="${d}" stroke="${color}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      stage.paint(range(4).map(r => over[r].map(i => wire(seg(i, r), "#5fb7ff", `w${i}`)).join("")).join("")); const things = devices.map((k, i) => stage.put(sym(DEVICES[k], 100), X(i), 17, 20, {name: "device"}));
      range(4).forEach(c => { const i = rows.at(-1).indexOf(c), e = stage.put(PLUG, X(c), 104, 21, {name: "plug", label: T.option(c + 1), tap: () => { for (const w of stage.box.querySelectorAll(`.w${i}`)) w.setAttribute("stroke", c === right ? "#74d444" : "#ff4747"); if (c === right) { things[lamp].classList.add("lit"); sound.zap(); stage.hop(things[lamp]); stage.win(e); } else { stage.shake(things[i]); sound.zap(true); stage.lose(e); } }}); stage.show(e, c * 50); });
    }
  };

  /* Nur Essbares ins Maul, alles andere in die Tonne */
  const BIN = sym(blob("M20 28h60l-6 64H26z", "#8f9bb8") + inked("M38 42l3 38M50 42v38M62 42l-3 38", 3.400) + blob("M12 18h76v11H12z", "#aab5cf") + blob("M40 10h20v8H40z", "#aab5cf"), 100), GULP = open => sym(blob("M8 92V50C8 24 26 10 50 10s42 14 42 40v42l-12-7-10 7-10-7-10 7-10-7-10 7-10-7z", "#9a5cff") + eye(35, 32, 10, {dx: -.6}) + eye(65, 32, 10, {dx: -.6}) + (open ? blob("M20 52q30-10 60 0 2 30-30 30T20 52z", "#8f1d3f") + flat("M34 74q16-12 32 0-14 8-32 0z", "#ff7d9c") + blob("M26 51l10-2-4 10zM74 51l-10-2 4 10z", "#fff") : inked("M26 60q24 16 48 0")), 100);
  GAMES.hungry = {
    kind: "hand", icon: () => GULP(true),
    plan(dice) { const list = []; while (list.length < 7) { const food = dice(9) < 5, kind = oneOf(dice, Object.keys(food ? FOOD : STUFF)); if (!list.some(x => x.kind === kind) && list.slice(-3).filter(x => x.food === food).length < 3) list.push({kind, food}); } return {list}; },
    play(stage, {list}) {
      stage.paint(full("#ffb0c9") + full("#ffc4d8", "M0 0h50v120H0z") + full("#c98a50", "M0 92h100v28H0z") + full("#a8672f", "M0 92h100v3H0z")); let at = 0, item = null; const marks = list.map((_, i) => stage.put("", 50 + (i - 3) * 8, 7, 5, {name: "mark"})), bring = () => { item = stage.put(thingArt(list[at].kind), 50, 36, 32, {z: 3}); stage.show(item); };
      const bin = stage.put(BIN, 24, 82, 34, {name: "side", label: T.binIt, tap: () => give(false)}), maw = stage.put(GULP(true), 76, 80, 42, {name: "side", label: T.eatIt, tap: () => give(true)});
      const give = eat => { if (!item) return; const e = item, right = list[at].food === eat, to = eat ? maw : bin; item = null; e.animate([{scale: 1}, {scale: .35}], {duration: 200, fill: "forwards"}); stage.glide(e, to.at.x, to.at.y - (eat ? 0 : 10), 200, {high: 5}).then(() => e.remove()); if (!right) { if (eat) sound.clang(); return stage.lose(to); } marks[at].classList.add("on"); if (eat) { sound.munch(); maw.innerHTML = GULP(false); setTimeout(() => { if (stage.on) maw.innerHTML = GULP(true); }, 190); } else sound.tock(); stage.hop(to); if (++at === list.length) return stage.win(to); stage.wait(130).then(bring); };
      let from = null; const pad = stage.put("", 50, 36, 100, {name: "pad-top", z: 4}); stage.drag(pad, {down: p => { from = p; }, move: p => { if (from && item) stage.place(item, 50 + (p.x - from.x) * .8, 36); }, up: p => { const far = p.x - from.x; from = null; if (Math.abs(far) > 12) give(far > 0); else if (item) stage.glide(item, 50, 36, 120); }}); bring();
    }
  };

  /* Kitzeln, bis das Monster vor Lachen umfällt */
  const JOLLY = (mood, skin) => sym(blob("M50 8c30 0 44 20 44 46 0 28-18 42-44 42S6 82 6 54C6 28 20 8 50 8z", skin) + dot(50, 68, 26, "#fff", 21, ' opacity=".35"') + both(blob("M20 20Q10 4 20 0q8 8 14 12z", "#fffaf0")) + (mood > .66 ? inked("M26 38l12 5-12 5M74 38l-12 5 12 5", 4) : eye(34, 40, 9, {dy: -mood}) + eye(66, 40, 9, {dy: -mood})) + (mood > .15 ? mouth(56, 7 + mood * 9, true) : inked("M40 60h20")) + both(dot(17, 56, 6, "#ff7ea3", 4.500, ' opacity=".7"')), 100);
  GAMES.tickle = {
    kind: "hand", icon: () => JOLLY(1, "#ff8a2b"),
    plan: dice => ({skin: oneOf(dice, ["#ff8a2b", "#2fd1c0", "#ff7fb2", "#a78bff"])}),
    play(stage, {skin}) {
      stage.paint(full("#ffe45c") + turnsOf(12, a => `<path d="M50 62L30-60h40z" fill="#ffd21f" transform="rotate(${a} 50 62)"/>`) + full("#ff8fb0", "M0 100q50-8 100 0v20H0z")); const body = stage.put(JOLLY(0, skin), 50, 64, 74, {name: "jelly"}), feather = stage.put(sym(blob("M14 90Q22 40 60 18 84 4 92 8 98 36 74 56 50 74 22 78z", "#4fb3ff") + inked("M12 94L70 34", 3.400), 100), 80, 26, 27, {z: 5}), bar = stage.put('<i></i>', 50, 8, 80, {name: "gauge"}); let fun = 0, last = null, shown = 0, laugh = 0;
      const rub = p => { const far = last ? Math.min(14, Math.hypot(p.x - last.x, p.y - last.y)) : 0; last = p; stage.place(feather, p.x + 8, p.y - 8); if (Math.hypot(p.x - 50, p.y - 64) > 38 || !stage.open) return; fun = Math.min(1, fun + far / 620); laugh += far; if (laugh > 70) { laugh = 0; sound.giggle(fun); } bar.firstChild.style.width = `${fun * 100}%`; body.style.setProperty("--fun", fun.toFixed(2)); const mood = Math.floor(fun * 6) / 6; if (mood !== shown) { shown = mood; body.innerHTML = JOLLY(mood, skin); } if (fun >= 1) { stage.beat(body, [{rotate: "0deg"}, {rotate: "94deg"}], 420, {fill: "forwards", easing: "ease-in"}); stage.win(feather); } };
      const pad = stage.put("", 50, 60, 100, {name: "pad-all", z: 7}); stage.drag(pad, {down: p => { last = null; rub(p); }, move: rub});
    }
  };

  /* Karotte zurückziehen und loslassen. Die Punkte zeigen den Anfang der Flugbahn. */
  const REST = [22, 86], PULL = 24, POWER = 5.4, FALL = 110, SHOTS = 5, flight = ([dx, dy], t) => [REST[0] + dx * POWER * t, REST[1] + dy * POWER * t + FALL * t * t / 2];
  GAMES.sling = {
    kind: "hand", icon: () => sym(inked("M50 96V62M50 64Q24 58 24 26M50 64q26-6 26-38", 13) + nib("M50 96V62M50 64Q24 58 24 26M50 64q26-6 26-38", "#c98a50", 6) + `<g transform="translate(24 2) scale(.52)">${FOOD.carrot}</g>`, 100),
    plan(dice) { const high = dice(2); return {spots: range(2).map(i => [58 + dice(29), ((i + high) % 2 ? 26 : 62) + dice(16)])}; },
    play(stage, {spots}) {
      stage.paint(full("#8fe0ff") + full("#fff", "M8 36q3-9 12-7 5-7 14-2 9 0 9 7 0 5-6 5H13q-6 0-5-3z") + full("#8bd450", "M0 98q50-10 100 0v22H0z")); stage.put(sym(inked("M50 98V54M50 56Q26 50 26 20M50 56q24-6 24-36", 12) + nib("M50 98V54M50 56Q26 50 26 20M50 56q24-6 24-36", "#c98a50", 6), 100), REST[0], 94, 24);
      const dots = range(7).map(i => stage.put("", ...REST, 2.6 - i * .2, {name: "track"})), hare = stage.put(headArt("rabbit"), ...spots[0], 25, {name: "hare"}), marks = range(SHOTS).map(i => stage.put(thingArt("carrot"), 8 + i * 8, 7, 8)), carrot = stage.put(thingArt("carrot"), ...REST, 16, {name: "shot", z: 3}), pad = stage.put("", 50, 60, 100, {name: "pad-all", z: 5}); let hits = 0, shots = 0, from = null, pull = [0, 0], flying = false; const aim = on => dots.forEach((e, i) => { e.hidden = !on; stage.place(e, ...flight(pull, (i + 1) * .065)); }); aim(false); stage.show(hare);
      const reload = () => { flying = false; stage.place(carrot, ...REST); carrot.style.rotate = ""; stage.show(carrot); };
      stage.drag(pad, {down: p => { if (flying) return false; from = p; pull = [0, 0]; }, move: p => { const x = from.x - p.x, y = from.y - p.y, k = Math.min(1, PULL / (Math.hypot(x, y) || 1)); pull = [x * k, y * k]; stage.place(carrot, REST[0] - pull[0], REST[1] - pull[1]); aim(Math.hypot(...pull) >= 5); }, up: () => {
        aim(false); if (Math.hypot(...pull) < 5) return stage.place(carrot, ...REST); flying = true; marks[shots++].remove(); sound.toss(); let t = 0;
        stage.every(dt => {
          if (!stage.open) return false; t += dt / 1000; const [x, y] = flight(pull, t), [hx, hy] = spots[hits]; stage.place(carrot, x, y); carrot.style.rotate = `${t * 500}deg`;
          if (Math.hypot(x - hx, y - hy) < 12) { sound.munch(); hare.innerHTML = headArt("rabbit", {open: true}); if (++hits === spots.length) { carrot.remove(); stage.win(hare); return false; } } else if (y < 132 && x > -12 && x < 112) return true;
          if (shots === SHOTS) stage.lose(hare); else { if (hare.at.x !== spots[hits][0] || hare.at.y !== spots[hits][1]) { stage.hop(hare); stage.wait(260).then(() => { hare.innerHTML = headArt("rabbit"); return stage.glide(hare, ...spots[hits], 320, {high: 6}); }).then(reload); } else reload(); } return false;
        });
      }});
    }
  };
}
