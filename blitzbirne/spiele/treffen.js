"use strict";
/* Minispiele, bei denen es auf den richtigen Moment ankommt */
{
  const full = (color, d = "M0 0h100v120H0z") => flat(d, color);

  /* Jedes Bild selbst setzen: Als Animation von translate verschwanden Mücken und Frosch auf manchen Handys zeitweise */
      const fly = (stage, e, x, y, ms, high) => new Promise(done => { const from = e.at; let past = 0; stage.every(dt => { if (e.hit) return false; past += dt; const k = Math.min(1, past / ms), s = (1 - Math.cos(Math.PI * k)) / 2; stage.place(e, from.x + (x - from.x) * s, from.y + (y - from.y) * s - high * 4 * s * (1 - s)); if (k < 1) return true; done(); return false; }); });

  /* Mücken klatschen, aber nicht den Marienkäfer */
  const bug = kind => sym(`<g class="wings">${tile("bugWings")}</g>` + tile(kind), 100);
  GAMES.flies = {
    kind: "time", icon: () => bug("gnat"),
    plan: dice => ({flies: 6 + dice(2), beetles: 2, seed: dice(1e6)}),
    play(stage, {flies, beetles, seed}) {
      const dice = diceOf(seed); stage.paint(full("#ffd1a3") + full("#ffc48a", "M0 0h50v40H0zM50 40h50v40H50z") + full("#fff", "M12 8h34v30H12z") + `<path d="M12 8h34v30H12zM29 8v30M12 23h34" fill="#bdeeff" stroke="${INK}" stroke-width="2"/>` + full("#7a4a86", "M0 98h100v22H0z") + full("#5b3568", "M0 98h100v3H0z")); let left = flies;
      const roam = async (e, slow) => { while (stage.on && !e.hit) { const x = 10 + dice() * 80, y = 12 + dice() * 88, far = Math.hypot(x - e.at.x, y - e.at.y); e.firstChild.style.transform = x < e.at.x ? "scaleX(-1)" : ""; await fly(stage, e, x, y, (260 + far * 17) * slow, dice() * 8 - 2); if (!dice(3)) await stage.wait(160); } };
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
      stage.paint(full("#7fdcff") + full("#fff", "M10 18q3-10 12-7 6-9 15-3 9 0 9 8 0 5-6 5H16q-7 0-6-3z") + full("#8bd450", "M0 66q50-14 100 0v54H0z") + full("#79c440", "M0 92q50-8 100 0v28H0z")); const X = [20, 50, 80], Y = [64, 52, 64], heads = who.map((kind, i) => stage.put(headArt(kind), X[i], Y[i], 34)); stage.put("", 50, 50, 92, {name: "finder"}); let now = null;
      const press = async e => { if (!now) return; const good = now.good; sound.click(); const flash = stage.put("", 50, 60, 110, {name: "flash"}); stage.beat(flash, [{opacity: 1}, {opacity: 0}], 420, {fill: "forwards"}); if (good) { heads.forEach((h, i) => { h.innerHTML = headArt(who[i], {open: true}); stage.hop(h); }); stage.win(e); } else stage.lose(e); };
      stage.put(CAMERA, 50, 107, 25, {name: "shutter", label: T.shutter, tap: press});
      while (stage.open) for (const s of steps) { now = s; heads.forEach((h, i) => { h.innerHTML = headArt(who[i], s.looks[i]); }); await stage.wait(s.ms); if (!stage.open) return; }
    }
  };

  /* Ballon aufpumpen, bis er in den gestrichelten Ring passt. Zu viel, und er platzt. */
  const eye = (x, r) => `<circle cx="${x}" cy="44" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.6"/>${dot(x, 44, +(r * .56).toFixed(1))}${dot(+(x + r * .2).toFixed(1), +(44 - r * .2).toFixed(1), +(r * .19).toFixed(1), "#fff")}`;
  GAMES.pump = {
    kind: "time", icon: () => tileArt("iconBalloon"),
    plan: dice => ({goal: 27 + dice(6), leak: 3.4 + dice(3) * .6, color: oneOf(dice, ["#ff5c9a", "#ffd21f", "#74d444", "#ff8a2b"])}),
    play(stage, {goal, leak, color}) {
      stage.paint(full("#5ec8f2") + full("#fff", "M62 20q3-9 11-6 5-8 13-3 8 0 8 7 0 5-5 5H67q-6 0-5-3z") + full("#8bd450", "M0 100q50-8 100 0v20H0z")); const bag = stage.paint("", "scenery balloon"), svg = bag.firstChild, fine = 2.4, pump = stage.put(sym(tile("pump") + `<g class="lever">${tile("pumpLever")}</g>`, 100), 82, 98, 28, {name: "pump"}); let size = 11, held = 0, last = 0;
      stage.put("", 50, 60, 100, {name: "pad-all", label: T.pumpIt, tap: () => { size += 1.75; sound.puff(size); const l = pump.querySelector(".lever"); l.animate([{transform: "none"}, {transform: "translateY(18px)"}, {transform: "none"}], 130); if (size > goal + fine + 2.6) { sound.bang(); svg.innerHTML = ""; stage.burst(46, 50, [color, "#fff"], 16, 30); stage.lose(pump); } }});
      stage.every(dt => { if (!stage.open) return stage.on && size < goal + fine + 2.6; size = Math.max(11, size - leak * dt / 1000); const fits = Math.abs(size - goal) <= fine; held = fits ? held + dt : Math.max(0, held - dt * 2); const worry = Math.max(0, Math.min(1, (size - goal + 6) / 8)), r = size, cy = 90 - r * 1.12 - 6;
        if (dt > 0) svg.innerHTML = `<circle cx="46" cy="${(90 - goal * 1.12 - 6).toFixed(1)}" r="${goal}" fill="none" stroke="${fits ? "#fff" : INK}" stroke-width="${(fine * 2).toFixed(1)}" opacity="${fits ? .75 : .2}"/><circle cx="46" cy="${(90 - goal * 1.12 - 6).toFixed(1)}" r="${goal}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="3.500 3"/>${`<path d="M46 ${cy + r}q2 6 14 ${90 - cy - r + 4}" fill="none" stroke="${INK}" stroke-width="2.200"/>`}<ellipse cx="46" cy="${cy.toFixed(2)}" rx="${(r * .96).toFixed(2)}" ry="${(r * 1.04).toFixed(2)}" fill="${color}" stroke="${INK}" stroke-width="2"/>${gleam(`M${46 - r * .62} ${cy - r * .1}q${r * .06}-${r * .4} ${r * .36}-${r * .54}`, r * .11, .8)}<g transform="translate(46 ${cy.toFixed(2)}) scale(${(r / 46).toFixed(3)}) translate(-50 -50)">${eye(36, 9 + worry * 3)}${eye(64, 9 + worry * 3)}${worry > .55 ? disc(50, 70, 7, "#8f1d3f", 9) : inked("M38 64q12 10 24 0")}</g><circle cx="46" cy="${(90 - goal * 1.12 - 6).toFixed(1)}" r="${goal + 5}" fill="none" stroke="#74d444" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="${(held / 900 * 2 * Math.PI * (goal + 5)).toFixed(1)} 999" transform="rotate(-90 46 ${(90 - goal * 1.12 - 6).toFixed(1)})"/>`;
        if (held > 900) { stage.win(pump); return false; } });
    }
  };

  /* Der Frosch will über die Straße, jeder Tipp ist ein Sprung */
  const CARS = {small: 25, van: 30, truck: 38}, FROG = tileArt("roadFrog"); // Fahrzeuge und ihre Breite
  GAMES.frog = {
    kind: "time", icon: () => FROG,
    plan(dice) { const left = dice(2); return {lanes: range(4).map(i => { const kind = oneOf(dice, Object.keys(CARS)), speed = 29 + dice(15), free = 2.3 + dice() * .8; /* Sekunden Lücke zwischen zwei Autos */ return {kind, speed, way: (i + left) % 2 ? 1 : -1, gap: +(CARS[kind] + 12 + speed * free).toFixed(1), from: +(dice() * 90).toFixed(1)}; })}; },
    play(stage, {lanes}) {
      const ROWS = [110, 93, 76, 59, 42, 25, 8], ROAD = [1, 2, 4, 5]; stage.paint(full("#8bd450") + full("#5b5676", "M0 67h100v35H0zM0 16h100v35H0z") + nib("M2 84.500h96M2 33.500h96", "#ffe98a", 1.6, ' stroke-dasharray="8 7"') + nib("M0 67h100M0 102h100M0 16h100M0 51h100", "#fff", 1.4) + [[10, 58], [88, 60], [24, 112], [80, 110], [14, 7], [86, 8]].map(([x, y]) => dot(x, y, 3.500, "#5fae33") + dot(x + 4, y + 1, 2.600, "#ff8fbf")).join(""));
      const cars = lanes.flatMap((l, i) => { const w = CARS[l.kind], n = Math.ceil((WIDE + w * 2) / l.gap) + 1; return range(n).map(k => { const e = stage.put(`<svg viewBox="-2 -3 98 44" aria-hidden="true">${tile(`${l.kind}Car`, -1, -29, 96)}</svg>`, 0, ROWS[ROAD[i]] - 1, w, {name: "car"}); if (l.way < 0) e.firstChild.style.transform = "scaleX(-1)"; return {e, l, w, row: ROAD[i], span: n * l.gap, x: l.from + k * l.gap}; }); });
      const frog = stage.put(FROG, 50, ROWS[0], 16, {name: "frog", z: 3}); let row = 0, busy = false; stage.put("", 50, 60, 100, {name: "pad-all", label: T.hop, tap: () => { if (busy || row >= 6) return; busy = true; row++; sound.hop(row); fly(stage, frog, 50, ROWS[row], 130, 2).then(() => { busy = false; if (row === 6) stage.win(frog); }); }});
      stage.every(dt => { if (!stage.open) return stage.on; for (const c of cars) { c.x = (c.x + c.l.speed * dt / 1000) % c.span; const x = c.l.way > 0 ? c.x - c.w : WIDE + c.w - c.x; c.e.style.translate = spotted(x, ROWS[c.row] - 1); if (c.row === row && Math.abs(x - 50) < c.w / 2 + 4) { sound.honk(); stage.beat(frog, [{transform: "none"}, {transform: "scale(1.5, .25)"}], 120, {fill: "forwards"}); stage.lose(); } } });
    }
  };

  /* Toasts mit dem Teller auffangen, Ziegel und Wecker lieber nicht */
  const PLATE = tileArt("plate");
  GAMES.toast = {
    kind: "time", icon: () => tileArt("toast"),
    plan(dice) { const drops = []; let x = 50; for (let i = 0; i < 60; i++) { let far = (dice(2) ? 1 : -1) * (16 + dice(22)); if (x + far < 12 || x + far > 88) far = -far; x += far; drops.push({x, kind: i > 1 && !dice(4) ? oneOf(dice, ["brick", "clock"]) : "toast"}); } return {drops, need: 5}; },
    async play(stage, {drops, need}) {
      stage.paint(full("#bfe8d4") + range(4).flatMap(r => range(5).map(c => (r + c) % 2 ? full("#a9dcc4", `M${c * 20} ${r * 20}h20v20h-20z`) : "")).join("") + full("#c98a50", "M0 104h100v16H0z") + full("#a8672f", "M0 104h100v3H0z")); let px = 50, got = 0; const plate = stage.put(PLATE, 50, 99, 30, {name: "plate", z: 3}), pile = [], pad = stage.put("", 50, 60, 100, {name: "pad-all"}), marks = range(need).map(i => stage.put("", 50 + (i - (need - 1) / 2) * 8, 6, 5, {name: "mark"}));
      const steer = ({x}) => { px = Math.max(13, Math.min(87, x)); stage.place(plate, px, 99); pile.forEach((e, i) => stage.place(e, px, 95 - i * 3.200)); }; stage.drag(pad, {down: steer, move: steer}); pad.style.zIndex = 9;
      for (const d of drops) {
        if (!stage.open) return; const e = stage.put(tileArt(d.kind), d.x, -10, 17, {name: "drop", z: 2}), spin = (d.x % 7 - 3) * 40; let y = -10, turn = spin;
        stage.every(dt => { y += 58 * dt / 1000; turn -= spin * dt / 1700; if (y > 90 - pile.length * 3 && y < (d.kind === "toast" ? 99 : 95) && Math.abs(d.x - px) < 15 && stage.open) { if (d.kind !== "toast") { sound.clang(); stage.lose(plate); return false; } sound.catch(got); e.style.rotate = ""; e.innerHTML = `<svg viewBox="0 0 100 30">${tile("toastSlice", 0, -35)}</svg>`; pile.push(e); steer({x: px}); marks[got].classList.add("on"); if (++got === need) stage.win(plate); return false; } if (y > 130) { e.remove(); return false; } stage.place(e, d.x, y); e.style.rotate = `${turn}deg`; });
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
      stage.paint(full("#ffd1a3") + full("#fff1dc", "M12 24q3-9 12-7 5-7 14-2 9 0 9 7 0 5-6 5H17q-6 0-5-3z") + full("#3f9bff", "M0 100q12-5 25 0t25 0 25 0 25 0v20H0z")); const rock = (x, w) => blob(`M${x} ${SHORE}h${w}v60h${-w}z`, "#b8743f") + blob(`M${x} ${SHORE}h${w}v7h${-w}z`, "#8bd450"), land = stage.paint(""), wood = stage.paint("", "scenery wood"), hen = stage.put(beastArt("hen"), EDGE - 9, SHORE - 7.500, 17, {name: "beast", z: 3}), pad = stage.put("", 50, 60, 100, {name: "pad-all", z: 5});
      let long = 0, ready = false, begun = false, held = false; const plank = turn => { const d = `M${EDGE - 1} ${SHORE - .5}l${(long * Math.sin(turn)).toFixed(2)} ${(-long * Math.cos(turn)).toFixed(2)}`; wood.firstChild.innerHTML = inked(d, 4.600) + nib(d, "#e0a566", 2.200); }, frames = work => new Promise(done => stage.every(dt => { if (!work(dt / 1000)) return true; done(); return false; }));
      stage.drag(pad, {down: () => { if (!ready) return false; ready = false; begun = held = true; }, up: () => { held = false; }});
      for (const [i, {far, wide}] of gaps.entries()) {
        land.firstChild.innerHTML = rock(-6, EDGE + 6) + rock(EDGE + far, wide); do { // Ein kurzer Tipp aus Versehen zählt nicht
          long = 0; begun = false; wood.firstChild.innerHTML = ""; ready = true; await frames(() => begun); let puff = 0;
          await frames(s => { long += GROW * s; if (long > puff) { puff += 6; sound.tick(puff / 6 % 6); } plank(0); return !held || long > 74; });
        } while (long < 8);
        held = false; let turn = 0; await frames(s => { turn = Math.min(1, turn + s / .28); plank(turn * turn * Math.PI / 2); return turn === 1; }); sound.tock();
        const good = long >= far && long <= far + wide, to = EDGE + (good ? far + wide / 2 : long); await stage.glide(hen, to, SHORE - 7.500, 160 + long * 9, {ease: "linear"}); if (!good) { sound.splash(); stage.glide(hen, to + 2, 134, 420, {ease: "ease-in"}); return stage.lose(); } if (i === gaps.length - 1) return stage.win(hen);
        sound.good(2); const move = far + wide; for (const e of [land, wood]) stage.beat(e, [{translate: "0 0"}, {translate: `${-move}% 0`}], 340, {easing: "ease-in-out"}); await stage.glide(hen, EDGE - wide / 2, SHORE - 7.500, 340);
      }
    }
  };

  /* Ein Pfannkuchen schwebt hin und her, ein Tipp lässt ihn auf den Stapel fallen */
  const PANCAKE = `<svg viewBox="0 0 100 30" aria-hidden="true">${tile("pancake", 0, -35)}</svg>`;
  GAMES.pancakes = {
    kind: "time", icon: () => tileArt("iconPancakes"),
    plan: dice => ({swings: range(5).map(i => ({speed: +(1.2 + i * .1 + dice() * .3).toFixed(2), from: +(1 + dice() * 4).toFixed(2)}))}),
    play(stage, {swings}) {
      stage.paint(full("#c9b8ff") + full("#d8ccff", "M0 0h25v96H0zM50 0h25v96H50z") + full("#c98a50", "M0 100h100v20H0z") + full("#a8672f", "M0 100h100v3H0z")); stage.put(PLATE, 50, 99, 44); let at = 0, last = 50, busy = false, time = swings[0].from; const next = () => stage.put(PANCAKE, 50 + 36 * Math.sin(time), 20, 34, {name: "pancake", z: 2}); let cake = next();
      stage.put("", 50, 60, 100, {name: "pad-all", z: 5, label: T.dropIt, tap: async () => {
        if (busy) return; busy = true; const e = cake, x = e.at.x, good = Math.abs(x - last) <= 11; sound.whoosh(); await stage.glide(e, x, good ? 95 - at * 6 : 112, 80 + 240 * (1 - at * .06), {ease: "ease-in"}); if (!good) { sound.splat(); return stage.lose(e); }
        sound.catch(at); stage.beat(e, [{transform: "none"}, {transform: "scale(1.1, .7)"}, {transform: "none"}], 200); last = x; if (++at === swings.length) return stage.win(e); time = swings[at].from; cake = next(); busy = false;
      }}); stage.every(dt => { if (!stage.open) return stage.on; if (busy) return; time += swings[at].speed * dt / 1000; stage.place(cake, 50 + 36 * Math.sin(time), 20); });
    }
  };
}
