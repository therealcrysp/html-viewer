"use strict";
/* Minispiele, bei denen es auf den richtigen Moment ankommt */
{
  const full = (color, d = "M0 0h100v120H0z") => flat(d, color);
  /* Eine Fläche mit sanftem Verlauf von oben nach unten. Der Name gilt in der ganzen Seite, deshalb je Verlauf ein eigener. */
  const sweep = (name, colors, d) => `<defs><linearGradient id="treffen-${name}" x1="0" y1="0" x2="0" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient></defs>` + full(`url(#treffen-${name})`, d);
  const pane = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r}-${r} ${r}h${2 * r - w}q-${r} 0-${r}-${r}v${2 * r - h}q0-${r} ${r}-${r}z`; // Rechteck mit runden Ecken
  const cloud = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${dot(0, 3, 13, "#cdeeff", 3)}${dot(-7, 0, 6, "#fff", 4.200)}${dot(1, -3, 7.500, "#fff", 6)}${dot(8, 0, 5.500, "#fff", 4)}${dot(0, 1.500, 11, "#fff", 2.800)}</g>`;
  const bloom = (x, y, color, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${turnsOf(5, a => dot(0, -1.700, 1.200, color, 1.500, ` transform="rotate(${a})"`))}${dot(0, 0, 1.100, "#ffe45c")}</g>`, tuft = (x, y, color) => nib(`M${x - 2} ${y - 2}q1.500 .5 2 2.500 0-3 .5-4 .8 1.500.5 4 1-2 2.500-2`, color, .9);

  /* Jedes Bild selbst setzen: Als Animation von translate verschwanden Mücken und Frosch auf manchen Handys zeitweise. high: Bogen, step: Höhe der Schritte beim Laufen, ease: Verlauf */
  const soft = k => (1 - Math.cos(Math.PI * k)) / 2, sink = k => k * k, even = k => k;
  const fly = (stage, e, x, y, ms, {high = 0, step = 0, ease = soft} = {}) => new Promise(done => { const from = e.at, far = Math.abs(x - from.x); let past = 0; stage.every(dt => { past += dt; const k = Math.min(1, past / ms), s = ease(k), foot = step && !calm.matches ? Math.abs(Math.sin(Math.PI * Math.max(1, Math.round(far / 5)) * s)) * step : 0; stage.place(e, from.x + (x - from.x) * s, from.y + (y - from.y) * s - high * 4 * s * (1 - s) - foot); if (k < 1) return true; done(); return false; }); });

  /* Mücken klatschen, aber nicht den Marienkäfer */
  const bug = kind => sym(`<g class="wings">${tile("bugWings")}</g>` + tile(kind), 100);
  GAMES.flies = {
    kind: "time", icon: () => bug("gnat"),
    plan: dice => ({flies: 6 + dice(2), beetles: 2, seed: dice(1e6)}),
    play(stage, {flies, beetles, seed}) {
      const dice = diceOf(seed); stage.paint(sweep("room", ["#ffe0b8", "#ffc793"]) + range(5).map(c => range(6).map(r => dot(10 + c * 20 + r % 2 * 10, 8 + r * 17, 1.800, "#ffb978", 1.800, ' opacity=".55"')).join("")).join("")
        + full("#e39a5c", pane(9, 7, 40, 36, 5)) + full("#fffaf0", pane(8, 5, 40, 36, 5)) + sweep("glass", ["#8fdcff", "#dff7ff"], pane(11, 8, 34, 30, 3)) + cloud(21, 18, .5) + cloud(37, 28, .4) + nib("M28 9v28M12 23h32", "#fffaf0", 2.200) + gleam("M14 17q.5-5 4-6", 1.400, .9) + full("#fffaf0", pane(5, 39, 46, 4.500, 2.200)) + full("#e8cfae", pane(7, 42, 42, 1.500, .7))
        + sweep("board", ["#9a63a8", "#6a3f78"], "M0 101q0-4 4-4h92q4 0 4 4v19H0z") + gleam("M5 99h90", 1.200, .3) + nib("M8 108q12-2 22 0M60 112q14 2 26 0", "#5b3568", 1.200, ' opacity=".5"')); let left = flies;
      /* Sie steuern in weichen Bögen von Ziel zu Ziel, ohne zwischendurch stehen zu bleiben, und drehen sich dabei um */
      const roam = (e, slow) => { const goal = {}, v = {x: 0, y: 0}, aim = () => { goal.x = 10 + dice() * 80; goal.y = 12 + dice() * 88; goal.speed = (34 + dice() * 20) / slow; goal.left = 1600; }; let face = 1, beat = dice() * 6; aim();
        stage.every(dt => { if (e.hit) return false; const dx = goal.x - e.at.x, dy = goal.y - e.at.y, far = Math.hypot(dx, dy) || 1, bend = Math.min(1, dt / 230), s = dt / 1000; if (far < 9 || (goal.left -= dt) < 0) aim(); v.x += (dx / far * goal.speed - v.x) * bend; v.y += (dy / far * goal.speed - v.y) * bend; beat += dt / 90;
          stage.place(e, Math.max(8, Math.min(92, e.at.x + v.x * s)), Math.max(8, Math.min(110, e.at.y + (v.y + (calm.matches ? 0 : Math.sin(beat) * 9)) * s))); face += ((v.x < 0 ? -1 : 1) - face) * Math.min(1, dt / 70); e.firstChild.style.transform = `scaleX(${face.toFixed(2)}) rotate(${(Math.abs(v.x) * .25).toFixed(1)}deg)`; }); };
      range(flies + beetles).forEach(i => { const bad = i >= flies, e = stage.put(bug(bad ? "beetle" : "gnat"), 15 + dice() * 70, 15 + dice() * 80, bad ? 18 : 17, {name: "bug", label: T.option(i + 1), tap: () => {
        e.hit = true; const b = e.getBoundingClientRect(), {x, y} = stage.at({clientX: b.left + b.width / 2, clientY: b.top + b.height / 2}); stage.place(e, x, y); sound.clap();
        if (bad) return stage.lose(e); e.classList.add("flat"); e.innerHTML = tileArt("splat"); stage.beat(e, [{transform: "scale(1.5)"}, {transform: "none"}], 160); if (!--left) stage.win(e);
      }}); roam(e, bad ? 1.25 : 1); });
    }
  };

  /* Foto! Erst abdrücken, wenn alle in die Kamera schauen */
  const AWAY = [{dx: -1}, {dx: 1}, {dy: -1}, {shut: true}, {dx: .8, dy: .8}, {dx: -.8, dy: .8}], CAMERA = tileArt("camera");
  GAMES.photo = {
    kind: "time", icon: () => CAMERA,
    plan(dice) {
      const who = some(dice, KINDS, 3), steps = []; let looks = [0, 1, 2].map(() => oneOf(dice, AWAY)), wait = 4 + dice(4);
      for (let i = 0; i < 60; i++) { if (i === wait) { steps.push({looks: [{}, {}, {}], ms: 950, good: true}); wait = i + 5 + dice(4); continue; } const all = steps.at(-1)?.good; looks = looks.map(l => all || dice(5) < 3 ? oneOf(dice, AWAY) : l); if (dice(3) && !all) looks[dice(3)] = {}; if (looks.every(l => !Object.keys(l).length)) looks[dice(3)] = oneOf(dice, AWAY); steps.push({looks, ms: 400 + dice(200)}); }
      return {who, steps};
    },
    async play(stage, {who, steps}) {
      stage.paint(sweep("sky", ["#5ecbff", "#c9f3ff"]) + dot(84, 15, 12, "#fff6c2", 12, ' opacity=".6"') + dot(84, 15, 8, "#ffe45c") + cloud(25, 17, 1.300) + cloud(62, 30, .8) + sweep("hill", ["#b4e67c", "#8bd450"], "M0 60C20 48 38 52 55 58 72 50 88 50 100 58v62H0z") + sweep("lawn", ["#93dc58", "#6dbb38"], "M0 74q50-14 100 0v46H0z") + [[9, 80], [91, 84], [34, 92], [70, 90]].map(([x, y]) => tuft(x, y, "#4f9c2a")).join("") + bloom(16, 90, "#fff") + bloom(86, 94, "#ff9ac8", 1.200) + bloom(7, 101, "#ff9ac8", 1.300) + bloom(75, 103, "#fff", 1.200)); const X = [20, 50, 80], Y = [64, 52, 64], heads = who.map((kind, i) => stage.put(headArt(kind), X[i], Y[i], 34)); stage.put("", 50, 50, 92, {name: "finder"}); let now = null;
      const press = async e => { if (!now) return; const good = now.good; sound.click(); const flash = stage.put("", 50, 60, 110, {name: "flash"}); stage.beat(flash, [{opacity: 1}, {opacity: 0}], 420, {fill: "forwards"}); if (good) { heads.forEach((h, i) => { h.innerHTML = headArt(who[i], {open: true}); stage.hop(h); }); stage.win(e); } else stage.lose(e); };
      stage.put(CAMERA, 50, 107, 25, {name: "shutter", label: T.shutter, tap: press});
      while (stage.open) for (const s of steps) { now = s; heads.forEach((h, i) => { const art = headArt(who[i], s.looks[i]), {dx = 0} = s.looks[i]; if (h.look === art) return; h.innerHTML = h.look = art; if (!calm.matches) stage.beat(h, [{transform: "none"}, {transform: `translateY(2%) rotate(${dx * 4}deg) scale(1.03, .97)`, offset: .4}, {transform: "none"}], 240, {easing: "ease-in-out"}); }); await stage.wait(s.ms); if (!stage.open) return; }
    }
  };

  /* Ballon aufpumpen, bis er in den gestrichelten Ring passt. Zu viel, und er platzt. */
  const eye = (x, r) => `<circle cx="${x}" cy="44" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.6"/>${dot(x, 44, +(r * .56).toFixed(1))}${dot(+(x + r * .2).toFixed(1), +(44 - r * .2).toFixed(1), +(r * .19).toFixed(1), "#fff")}`;
  GAMES.pump = {
    kind: "time", icon: () => tileArt("iconBalloon"),
    plan: dice => ({goal: 27 + dice(6), leak: 3.4 + dice(3) * .6, color: oneOf(dice, ["#ff5c9a", "#ffd21f", "#74d444", "#ff8a2b"])}),
    play(stage, {goal, leak, color}) {
      stage.paint(sweep("air", ["#45b9ee", "#b5ebff"]) + cloud(78, 17, 1.100) + cloud(12, 34, .8) + sweep("park", ["#b4e67c", "#93d95c"], "M0 96C22 86 40 90 58 95 76 88 90 89 100 94v26H0z") + sweep("meadow", ["#93dc58", "#6dbb38"], "M0 102q50-9 100 0v18H0z") + [[10, 108], [36, 114], [62, 107]].map(([x, y]) => tuft(x, y, "#4f9c2a")).join("") + bloom(22, 113, "#fff") + bloom(56, 113, "#ff9ac8")
        + '<defs><radialGradient id="treffen-shine" cx=".34" cy=".26" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".34" stop-color="#fff" stop-opacity=".08"/><stop offset=".62" stop-color="#2a1745" stop-opacity="0"/><stop offset="1" stop-color="#2a1745" stop-opacity=".3"/></radialGradient></defs>'); const bag = stage.paint("", "scenery balloon"), svg = bag.firstChild, fine = 2.4, pump = stage.put(sym(tile("pump") + `<g class="lever">${tile("pumpLever")}</g>`, 100), 82, 98, 28, {name: "pump"}); let size = 11, seen = 11, wave = 0, clock = 0, held = 0;
      stage.put("", 50, 60, 100, {name: "pad-all", label: T.pumpIt, tap: () => { size += 1.75; wave = 1; sound.puff(size); const l = pump.querySelector(".lever"); l.animate([{transform: "none"}, {transform: "translateY(18px)", offset: .4}, {transform: "none"}], {duration: 170, easing: "ease-out"}); if (size > goal + fine + 2.6) { sound.bang(); svg.innerHTML = ""; stage.burst(46, 50, [color, "#fff"], 16, 30); stage.lose(pump); } }});
      stage.every(dt => { if (!stage.open) return stage.on && size < goal + fine + 2.6; size = Math.max(11, size - leak * dt / 1000); const fits = Math.abs(size - goal) <= fine; held = fits ? held + dt : Math.max(0, held - dt * 2); const worry = Math.max(0, Math.min(1, (size - goal + 6) / 8)), r = seen += (size - seen) * Math.min(1, dt / 35), cy = 90 - r * 1.12 - 6; clock += dt; wave *= Math.exp(-dt / 160); const still = calm.matches, wob = still ? 0 : wave * Math.sin(clock / 28) * .035, shiver = still || worry < .55 ? 0 : Math.sin(clock / 22) * worry * .6; // Der Ballon wächst weich nach, wackelt nach jedem Stoß und zittert, bevor er platzt
        if (dt > 0) svg.innerHTML = `<circle cx="46" cy="${(90 - goal * 1.12 - 6).toFixed(1)}" r="${goal}" fill="none" stroke="${fits ? "#fff" : INK}" stroke-width="${(fine * 2).toFixed(1)}" opacity="${fits ? .75 : .2}"/><circle cx="46" cy="${(90 - goal * 1.12 - 6).toFixed(1)}" r="${goal}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="3.500 3"/>${[[INK, 3.400], ["#7fd0f5", 1.500]].map(([c, w]) => nib(`M46 ${(cy + r).toFixed(1)}C46 98 54 94 69 94.500`, c, w)).join("")}<g transform="translate(${shiver.toFixed(2)} 0)"><path d="M44.500 ${(cy + r).toFixed(1)}h3l1.800 3.600q-3.300 1.400-6.600 0z" fill="${color}" stroke="${INK}" stroke-width="1.800" stroke-linejoin="round"/>${[[color, ""], ["url(#treffen-shine)", ` stroke="${INK}" stroke-width="2"`]].map(([c, line]) => `<ellipse cx="46" cy="${cy.toFixed(2)}" rx="${(r * .96).toFixed(2)}" ry="${(r * (1.04 + wob)).toFixed(2)}" fill="${c}"${line}/>`).join("")}${gleam(`M${46 - r * .62} ${cy - r * .1}q${r * .06}-${r * .4} ${r * .36}-${r * .54}`, r * .11, .8)}<g transform="translate(46 ${cy.toFixed(2)}) scale(${(r / 46).toFixed(3)}) translate(-50 -50)">${eye(36, 9 + worry * 3)}${eye(64, 9 + worry * 3)}${worry > .55 ? disc(50, 70, 7, "#8f1d3f", 9) : inked("M38 64q12 10 24 0")}${dot(27, 60, 5, "#fff", 3.400, ' opacity=".35"')}${dot(73, 60, 5, "#fff", 3.400, ' opacity=".35"')}</g></g><circle cx="46" cy="${(90 - goal * 1.12 - 6).toFixed(1)}" r="${goal + 5}" fill="none" stroke="#74d444" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="${(held / 900 * 2 * Math.PI * (goal + 5)).toFixed(1)} 999" transform="rotate(-90 46 ${(90 - goal * 1.12 - 6).toFixed(1)})"/>`;
        if (held > 900) { stage.win(pump); return false; } });
    }
  };

  /* Der Frosch will über die Straße, jeder Tipp ist ein Sprung */
  const CARS = {small: 25, van: 30, truck: 38}, FROG = tileArt("roadFrog"); // Fahrzeuge und ihre Breite
  GAMES.frog = {
    kind: "time", icon: () => FROG,
    plan(dice) { const left = dice(2); return {lanes: range(4).map(i => { const kind = oneOf(dice, Object.keys(CARS)), speed = 29 + dice(15), free = 2.3 + dice() * .8; /* Sekunden Lücke zwischen zwei Autos */ return {kind, speed, way: (i + left) % 2 ? 1 : -1, gap: +(CARS[kind] + 12 + speed * free).toFixed(1), from: +(dice() * 90).toFixed(1)}; })}; },
    play(stage, {lanes}) {
      const ROWS = [110, 93, 76, 59, 42, 25, 8], ROAD = [1, 2, 4, 5]; const grass = [[-2, 18], [51, 16], [102, 20]], street = y => full("#e9e2f2", pane(-4, y - 1.800, 108, 38.600, 2)) + full("#b9afcb", pane(-4, y - .4, 108, 35.800, 1.500)) + full("url(#treffen-road)", pane(-4, y, 108, 35, 1)) + nib(`M4 ${y + 17.500}h96`, "#ffe98a", 1.700, ' stroke-dasharray="7 8"') + nib(`M-2 ${y + 2.600}h104M-2 ${y + 32.400}h104`, "#fff", .7, ' opacity=".35"') + [[18, 8], [62, 27], [83, 11], [37, 24]].map(([x, d]) => dot(x, y + d, 3, "#4b4664", 1, ' opacity=".5"')).join("");
      stage.paint(sweep("green", ["#a3e36a", "#7fcb45"]) + sweep("road", ["#6f698c", "#57516f"], "M0 0h0z") + grass.map(([y, h]) => [12, 47, 78].map((x, i) => dot(x + i * 4, y + h * .55, 13, "#b4ec7e", 3.200, ' opacity=".5"')).join("")).join("") + street(16) + street(67)
        + [[10, 59], [88, 60], [24, 113], [80, 111], [14, 7], [86, 8]].map(([x, y]) => dot(x, y + 2, 5, "#4f9c2a", 1.500, ' opacity=".4"') + dot(x - 2, y, 2.800, "#5fae33") + dot(x + 1.500, y - 1, 3.200, "#6fc23d") + dot(x + .8, y - 2, 1.200, "#a3e36a", .8) + bloom(x + 6, y + 1, "#ff8fbf")).join("") + [[33, 60], [66, 57], [40, 108], [62, 116], [30, 10], [70, 5]].map(([x, y]) => tuft(x, y, "#4f9c2a")).join("") + dot(50, 112, 9, "#5fae33", 2.200, ' opacity=".35"'));
      const cars = lanes.flatMap((l, i) => { const w = CARS[l.kind], n = Math.ceil((WIDE + w * 2) / l.gap) + 1; return range(n).map(k => { const e = stage.put(`<svg viewBox="-2 -3 98 44" aria-hidden="true">${dot(CARS[l.kind] * 1.180, 38.500, CARS[l.kind] * 1.200, INK, 2.600, ' opacity=".3"')}${tile(`${l.kind}Car`, -1, -29, 96)}</svg>`, 0, ROWS[ROAD[i]] - 1, w, {name: "car", z: 1}); if (l.way < 0) e.firstChild.style.transform = "scaleX(-1)"; return {e, l, w, row: ROAD[i], span: n * l.gap, x: l.from + k * l.gap}; }); });
      const frog = stage.put(FROG, 50, ROWS[0], 16, {name: "frog", z: 3}); let row = 0, busy = false; stage.put("", 50, 60, 100, {name: "pad-all", label: T.hop, tap: () => { if (busy || row >= 6) return; busy = true; row++; sound.hop(row); if (!calm.matches) stage.beat(frog, [{transform: "scale(1.1, .86)"}, {transform: "scale(.88, 1.2)", offset: .3}, {transform: "scale(.96, 1.06)", offset: .55}, {transform: "scale(1.14, .84)", offset: .75}, {transform: "none"}], 230); fly(stage, frog, 50, ROWS[row], 130, {high: 3}).then(() => { busy = false; if (row === 6) stage.win(frog); }); }});
      stage.every(dt => { for (const c of cars) { c.x = (c.x + c.l.speed * dt / 1000) % c.span; const x = c.l.way > 0 ? c.x - c.w : WIDE + c.w - c.x; c.e.style.translate = spotted(x, ROWS[c.row] - 1); if (stage.open && c.row === row && Math.abs(x - 50) < c.w / 2 + 4) { sound.honk(); busy = true; frog.style.zIndex = 0; stage.beat(frog, [{transform: "none"}, {transform: "scale(1.6, .18)", offset: .6}, {transform: "scale(1.5, .25)"}], 200, {fill: "forwards"}); stage.lose(); } } });
    }
  };

  /* Toasts mit dem Teller auffangen, Ziegel und Wecker lieber nicht */
  const PLATE = tileArt("plate");
  GAMES.toast = {
    kind: "time", icon: () => tileArt("toast"),
    plan(dice) { const drops = []; let x = 50; for (let i = 0; i < 60; i++) { let far = (dice(2) ? 1 : -1) * (16 + dice(22)); if (x + far < 12 || x + far > 88) far = -far; x += far; drops.push({x, kind: i > 1 && !dice(4) ? oneOf(dice, ["brick", "clock"]) : "toast"}); } return {drops, need: 5}; },
    async play(stage, {drops, need}) {
      stage.paint(sweep("wall", ["#d9f4e8", "#b4e3cd"]) + range(6).flatMap(r => range(5).map(c => full((r + c) % 2 ? "#a6dcc3" : "#c9eedd", pane(c * 20 + 1, r * 20 - 9, 18, 18, 4)) + nib(`M${c * 20 + 4} ${r * 20 - 3}q0-3 3-3h4`, "#fff", .9, ' opacity=".6"'))).join("")
        + sweep("counter", ["#dba566", "#b87a42"], "M0 107q0-4 4-4h92q4 0 4 4v13H0z") + gleam("M4 105h92", 1.200, .4) + nib("M6 111q16-2 30 0M48 114q20 2 40-1M14 117h20", "#a8672f", .9, ' opacity=".6"')); let px = 50, got = 0; const plate = stage.put(PLATE, 50, 99, 30, {name: "plate", z: 3}), pile = [], pad = stage.put("", 50, 60, 100, {name: "pad-all"}), marks = range(need).map(i => stage.put("", 50 + (i - (need - 1) / 2) * 8, 6, 5, {name: "mark"}));
      const steer = ({x}) => { px = Math.max(13, Math.min(87, x)); stage.place(plate, px, 99); }; stage.drag(pad, {down: steer, move: steer}); pad.style.zIndex = 9;
      stage.every(dt => { let x = px; pile.forEach((e, i) => { const lag = calm.matches ? 1 : Math.min(1, dt / (14 + i * 5)); x = e.at.x + (x - e.at.x) * lag; stage.place(e, x, e.at.y + (95 - i * 3.200 - e.at.y) * Math.min(1, dt / 40)); }); return stage.on; }); // Der Stapel schwingt dem Teller weich nach
      for (const d of drops) {
        if (!stage.open) return; const e = stage.put(tileArt(d.kind), d.x, -10, 17, {name: "drop", z: 2}), spin = (d.x % 7 - 3) * 40; let y = -10, turn = spin;
        stage.every(dt => { y += 58 * dt / 1000; turn -= spin * dt / 1700; if (y > 90 - pile.length * 3 && y < (d.kind === "toast" ? 99 : 95) && Math.abs(d.x - px) < 15 && stage.open) { if (d.kind !== "toast") { sound.clang(); stage.lose(plate); return false; } sound.catch(got); e.style.rotate = ""; e.innerHTML = `<svg viewBox="0 0 100 30">${tile("toastSlice", 0, -35)}</svg>`; pile.push(e); if (!calm.matches) stage.beat(e, [{transform: "scale(.86, 1.5)"}, {transform: "scale(1.08, .7)", offset: .5}, {transform: "none"}], 220); marks[got].classList.add("on"); if (++got === need) stage.win(plate); return false; } if (y > 130) { e.remove(); return false; } stage.place(e, d.x, y); e.style.rotate = `${turn}deg`; });
        await stage.wait(620);
      }
    }
  };

  /* Gedrückt halten, dann wächst das Brett. Beim Loslassen kippt es über die Lücke. */
  const EDGE = 26, SHORE = 82, GROW = 34;
  GAMES.bridge = {
    kind: "time", icon: () => sym(tile("iconBridge") + `<g transform="translate(30 6) scale(.46)">${beast("hen")}</g>`, 100),
    plan: dice => ({gaps: range(2).map(() => ({far: 20 + dice(25), wide: 15 + dice(5)}))}),
    async play(stage, {gaps}) {
      const sea = "q12-5 25 0t25 0 25 0 25 0v20H0z"; stage.paint(sweep("dusk", ["#ffb98a", "#ffe3bd"]) + dot(76, 30, 16, "#fff3cf", 16, ' opacity=".5"') + dot(76, 30, 10.500, "#fff3cf") + cloud(26, 22, 1.200) + cloud(58, 14, .7) + full("#f5b58c", "M0 78C14 62 26 66 38 74 54 58 70 62 82 72q9-6 18-3v51H0z", ' opacity=".6"') + sweep("sea", ["#6cc0ff", "#3f9bff"], "M0 96" + sea) + sweep("rock", ["#cf8c52", "#8f552c"], "M0 0h0z")); const grass = w => { const n = Math.max(3, Math.round(w / 5)); return `v3.500${range(n).map(() => `q${-w / n / 2} 4 ${-w / n} 0`).join("")}`; }, slab = (d, fill) => full(fill, d) + inked(d, 2.200), rock = (x, w) => slab(`M${x} ${SHORE + 3}h${w}v60h${-w}z`, "url(#treffen-rock)") + nib(`M${x + w * .3} ${SHORE + 13}q${w * .15} 2 ${w * .3} 0M${x + w * .55} ${SHORE + 20}q${w * .1} 2 ${w * .25} 0`, "#8f552c", 1.200) + slab(`M${x + 2.500} ${SHORE}h${w - 5}q2.500 0 2.500 2.500${grass(w)}v-3.500q0-2.500 2.500-2.500z`, "#8bd450") + gleam(`M${x + 4} ${SHORE + 2.800}h${w * .4}`, 1.200, .5), land = stage.paint(""), wood = stage.paint("", "scenery wood"), hen = stage.put(beastArt("hen"), EDGE - 9, SHORE - 7.500, 17, {name: "beast", z: 3}), pad = stage.put("", 50, 60, 100, {name: "pad-all", z: 5}); stage.paint(sweep("surf", ["#5ab4ff", "#2f83e6"], "M0 106" + sea) + gleam("M8 110q5-2 10 0M44 113q6-2 12 0M78 110q5-2 10 0", 1, .6)).style.zIndex = 4; // Vor Fels und Huhn, wer fällt, taucht ein
      let long = 0, ready = false, begun = false, held = false; const plank = turn => { const d = `M${EDGE - 1} ${SHORE - .5}l${(long * Math.sin(turn)).toFixed(2)} ${(-long * Math.cos(turn)).toFixed(2)}`; wood.firstChild.innerHTML = inked(d, 4.600) + nib(d, "#e0a566", 2.200) + nib(d, "#f6cd94", .8, ' stroke-dasharray="3 4"'); }, frames = work => new Promise(done => stage.every(dt => { if (!work(dt / 1000)) return true; done(); return false; }));
      stage.drag(pad, {down: () => { if (!ready) return false; ready = false; begun = held = true; }, up: () => { held = false; }});
      /* Die Welt läuft durch: Der erreichte Fels wird zum linken Ufer, was dahinter liegt, bleibt stehen. So springt beim Weiterschieben nichts um. */
      let home = [-6, EDGE + 6], behind = "";
      for (const [i, {far, wide}] of gaps.entries()) {
        wood.style.translate = ""; wood.firstChild.innerHTML = ""; land.firstChild.innerHTML = `<g>${behind}${rock(...home)}${rock(EDGE + far, wide)}<g></g></g>`; do { // Ein kurzer Tipp aus Versehen zählt nicht
          long = 0; begun = false; wood.firstChild.innerHTML = ""; ready = true; await frames(() => begun); let puff = 0;
          await frames(s => { long += GROW * s; if (long > puff) { puff += 6; sound.tick(puff / 6 % 6); } plank(0); return !held || long > 74; });
        } while (long < 8);
        held = false; let turn = 0; await frames(s => { turn = Math.min(1, turn + s / .28); plank(turn * turn * Math.PI / 2); return turn === 1; }); sound.tock();
        const good = long >= far && long <= far + wide, to = EDGE + (good ? far + wide / 2 : long); await fly(stage, hen, to, SHORE - 7.500, 160 + long * 9, {ease: even, step: 1.400}); if (!good) { sound.splash(); fly(stage, hen, to + 2, 134, 460, {ease: sink}); if (!calm.matches) stage.beat(hen, [{transform: "none"}, {transform: "rotate(65deg)"}], 460, {easing: "ease-in", fill: "forwards"}); if (long < far) { let drop = 0; stage.every(dt => { drop = Math.min(1, drop + dt / 380); plank((1 + drop * drop * .9) * Math.PI / 2); return drop < 1; }); } return stage.lose(); } if (i === gaps.length - 1) return stage.win(hen);
        sound.good(2); let past = 0; const from = hen.at.x, back = EDGE - wide / 2 - from, shift = far + wide, world = land.firstChild.firstChild, ahead = world.lastChild, coming = EDGE + gaps[i + 1].far + shift, extra = Math.max(0, WIDE + 2 - coming); // Der nächste Fels kommt von rechts außerhalb herein
        ahead.innerHTML = rock(coming, gaps[i + 1].wide); ahead.setAttribute("transform", `translate(${extra} 0)`);
        await frames(s => { past = Math.min(1, past + s / .6); const k = soft(past); world.setAttribute("transform", `translate(${(-shift * k).toFixed(3)} 0)`); ahead.setAttribute("transform", `translate(${(extra * (1 - k)).toFixed(3)} 0)`); wood.style.translate = `${(-shift * k).toFixed(3)}cqw 0`; stage.place(hen, from + back * k, SHORE - 7.500); return past === 1; });
        behind = `<g transform="translate(${-shift} 0)">${rock(...home)}${wood.firstChild.innerHTML}</g>`; home = [EDGE - wide, wide];
      }
    }
  };

  /* Ein Pfannkuchen schwebt hin und her, ein Tipp lässt ihn auf den Stapel fallen */
  const PANCAKE = `<svg viewBox="0 0 100 30" aria-hidden="true">${tile("pancake", 0, -35)}</svg>`;
  GAMES.pancakes = {
    kind: "time", icon: () => tileArt("iconPancakes"),
    plan: dice => ({swings: range(5).map(i => ({speed: +(1.2 + i * .1 + dice() * .3).toFixed(2), from: +(1 + dice() * 4).toFixed(2)}))}),
    play(stage, {swings}) {
      stage.paint(sweep("lilac", ["#ddd0ff", "#bca8fb"]) + range(4).map(c => nib(`M${c * 28 + 8} -4v110`, "#fff", 12, ' opacity=".2"')).join("") + range(4).flatMap(c => range(5).map(r => dot(c * 28 + 8 + r % 2 * 14 - 7, 12 + r * 20, 1.500, "#fff", 1.500, ' opacity=".55"'))).join("")
        + sweep("table", ["#dba566", "#b87a42"], "M0 103q0-4 4-4h92q4 0 4 4v17H0z") + gleam("M4 101h92", 1.200, .4) + nib("M4 109q18-2 34 0M54 114q18 2 36-1M12 117h22", "#a8672f", .9, ' opacity=".6"') + dot(50, 106, 25, INK, 2.600, ' opacity=".2"')); stage.put(PLATE, 50, 99, 44); let at = 0, last = 50, busy = false, time = swings[0].from; const next = () => stage.put(PANCAKE, 50 + 36 * Math.sin(time), 20, 34, {name: "pancake", z: 2}); let cake = next();
      stage.put("", 50, 60, 100, {name: "pad-all", z: 5, label: T.dropIt, tap: async () => {
        if (busy) return; busy = true; const e = cake, x = e.at.x, good = Math.abs(x - last) <= 11; sound.whoosh(); await fly(stage, e, x, good ? 95 - at * 6 : 112, 80 + 240 * (1 - at * .06), {ease: sink}); e.firstChild.style.rotate = ""; if (!good) { sound.splat(); return stage.lose(e); }
        sound.catch(at); stage.beat(e, [{transform: "none"}, {transform: "scale(1.12, .68)", offset: .3}, {transform: "scale(.97, 1.1)", offset: .65}, {transform: "none"}], 280); last = x; if (++at === swings.length) return stage.win(e); time = swings[at].from; cake = next(); stage.show(cake); busy = false;
      }}); stage.every(dt => { if (!stage.open) return stage.on; if (busy) return; time += swings[at].speed * dt / 1000; stage.place(cake, 50 + 36 * Math.sin(time), 20 - (calm.matches ? 0 : 1.500 * Math.sin(time * 2))); if (!calm.matches) cake.firstChild.style.rotate = `${(7 * Math.cos(time)).toFixed(1)}deg`; });
    }
  };
}
