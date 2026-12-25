"use strict";
/* ---------- Die Sternkarte ----------
   Zeichnet die Zeilen für karte.js und flug.js: auf dem Boden Entfernungsringe und die Lichter am Weg, darüber schweben die Planeten und was es im Sektor sonst gibt. Der Himmel (#vista) bleibt beim Blättern stehen und wechselt mit dem Sektor.
   Unter der Karte liegt die Tafel mit dem nächsten Level. */
const STOPS = [28, 71, 32, 74, 27, 67, 25, 72, 34, 69];
GAME.spot = s => STOPS[(s % 10 + 10) % 10];
const ROMAN = ["", "", " II", " III", " IV", " V", " VI", " VII", " VIII", " IX", " X"];
/* Der Name eines Planeten. Nach allen Sektoren beginnt es von vorn, dann mit einer Zahl dahinter. */
const nameOf = stage => { const round = Math.floor((stage - 1) / (SECTORS.length * SECTOR)); return T.planets[sectorOf(stage).key][spotIn(stage)] + (ROMAN[round + 1] ?? ` ${round + 1}`); };
/* Die Lichter am Weg vom Halt s zum nächsten, alle im gleichen Abstand und gemessen ab der linken oberen Ecke der Zeile s */
function lightsOf(s) {
  const {h} = chart, list = [[0, wayAt(s), h / 2]]; for (let t = .02; t < 1.001; t += .02) { const [far, x, y] = list.at(-1), u = wayAt(s + Math.min(t, .9999)), v = h / 2 - t * h; list.push([far + Math.hypot(u - x, v - y), u, v]); }
  const all = list.at(-1)[0], n = Math.round(all / 12); return Array.from({length: n - 1}, (_, i) => { const d = (i + 1) / n * all, k = list.findIndex(p => p[0] >= d), [a, x, y] = list[k - 1], [b, u, v] = list[k], q = (d - a) / (b - a); return [x + (u - x) * q, y + (v - y) * q]; });
}
/* Der Teil eines Kreises um cx, cy, der in einer Zeile der Höhe h liegt */
function arcIn(cx, cy, r, h) {
  const at = y => Math.sqrt(Math.max(0, r * r - (y - cy) ** 2)), top = Math.max(0, cy - r), end = Math.min(h, cy + r); if (top >= end) return ""; const a = at(top), b = at(end), turn = `A${short(r)} ${short(r)} 0 0`;
  return top > 0 ? `M${short(cx - b)} ${short(end)}${turn} 1 ${short(cx)} ${short(top)}${turn} 1 ${short(cx + b)} ${short(end)}` : `M${short(cx - b)} ${short(end)}${turn} 1 ${short(cx - a)} 0M${short(cx + a)} 0${turn} 1 ${short(cx + b)} ${short(end)}`;
}
/* Was in jedem Sektor lose herumliegt. r: Maße der Zeile, at: würfelt zwischen zwei Zahlen, cloud: weiche Schwade */
const DRIFTS = {
  home: () => "",
  belt: r => row(15, i => { const x = r.at(4, r.W - 4), d = blob(r.dice, 0, 0, r.at(1.8, 5), .3, .8, 6), y = r.at(4, r.h - 4), [a, b] = [SOILS.clay, SOILS.moon][i % 2]; return group(x, y, 1, shape(d, b) + group(-.4, -.7, .84, shape(d, a))); }),
  ice: r => row(26, () => { const a = r.at(1.2, 1.94) * Math.PI, far = r.far + r.at(-15, 15); return oval(r.cx + Math.cos(a) * far, r.cy + Math.sin(a) * far, r.at(.8, 2.6), r.at(.7, 1.6), "#d5ecf7", `opacity="${short(r.at(.35, .8))}"`); }),
  mist: r => r.cloud(r.F, r.h * .5, 120, 74) + r.cloud(r.at(0, r.W), r.h * .12, 90, 42),
  comet: r => row(4, () => { const x = r.at(-10, r.W * .9), y = r.at(16, r.h - 6), far = r.at(24, 60); return line(`M${short(x)} ${short(y)}l${short(far)} ${short(-far * .52)}`, r.glow, 1.2, 'opacity=".3"') + ball(x, y, 1.7, r.glow, 'opacity=".9"'); }),
  crystal: r => row(8, i => { const s = r.at(2.4, 5.4), [a, b, c] = GLASS[i % 3]; return group(r.at(6, r.W - 6), r.at(6, r.h - 6), 1, shape(`M0 ${short(-s * 1.5)}L${short(s * .7)} 0 0 ${short(s * 1.5)}z`, b) + shape(`M0 ${short(-s * 1.5)}L${short(-s * .7)} 0 0 ${short(s * 1.5)}z`, c), r.at(-40, 40)); }),
  twin: r => r.cloud(r.F, r.h * .46, 130, 60) + row(9, () => ball(r.at(0, r.W), r.at(0, r.h), r.at(.8, 2), "#ffd9a8", 'opacity=".75"')),
  yard: r => row(3, i => { const x = r.F + (i - 1) * 40, y = r.h * .84; return line(`M${short(x - 9)} ${short(y + 5)}l9-9 9 9`, r.glow, 2.2, 'opacity=".28"'); }) + [.06, .94].map(k => [.25, .75].map(v => lamp(r.W * k, r.h * v, "#ffcf8a", 1.5)).join("")).join(""),
  cradle: r => r.cloud(r.F, r.h * .52, 124, 70) + r.cloud(r.planet, r.h * .1, 90, 40) + row(4, () => shape(twinkle(short(r.at(8, r.W - 8)), short(r.at(8, r.h - 8)), short(r.at(2, 3.6))), "#fff3d9", 'opacity=".9"')),
  hole: r => row(3, i => `<path d="${arcIn(r.cx, r.cy, r.far + (i - 1) * 21, r.h)}" fill="none" stroke="${i % 2 ? r.glow : r.mist}" stroke-width="${i % 2 ? 3 : 8}" opacity="${i % 2 ? .16 : .3}"/>`)
};
/* Das Sprungtor zum nächsten Sektor, der Weg führt mitten hindurch */
const gate = c => group(0, -36, .92, ball(0, 0, 33, c, 'opacity=".16"') + ball(0, 0, 24, c, 'opacity=".12"') + `<circle r="36" fill="none" stroke="${METAL[3]}" stroke-width="9.500"/><circle r="36.800" fill="none" stroke="${METAL[0]}" stroke-width="6"/><circle r="37.800" fill="none" stroke="${METAL[2]}" stroke-width="1.800"/><circle r="31.500" fill="none" stroke="${c}" stroke-width="2.400" opacity=".9"/>` + [45, 135, 225, 315].map(a => group(36.5 * Math.cos(a * Math.PI / 180), 36.5 * Math.sin(a * Math.PI / 180), 1, box(-5, -6.5, 10, 13, 3, METAL[1]) + ball(0, 0, 2, "#ffe2a0"), a)).join(""));
/* Die Fahne auf jedem geschafften Planeten */
const FLAG = `<g transform="rotate(16)">${line("M0-37V-64", "#eef2f8", 2.2)}${shape("M1-63.500q7-4 13 0t12-1v14q-6 4.500-12 1t-13 0z", "#ff7f9e")}${shape("M1-56.500q7-4 13 0t12-1v7q-6 4.500-12 1t-13 0z", "#e8627f")}${ball(0, -64.5, 2, "#ffffff")}</g>`;

/* ---------- Eine Zeile der Karte ----------
   aloft: für den Flug, dann mit fernen Sternen und Brocken links und rechts und den Schildern als Zeichnung. Was die Angaben bedeuten, steht in flug.js. */
function plotOf(s, aloft = false) {
  const {W, h} = chart, sky = skyOf(s), {key} = sectorOf(s), n = spotIn(s), dice = diceOf(way.base, s, 815), at = (a, b) => between(dice, a, b), planet = W * GAME.spot(s) / 100, mid = h / 2, side = planet < W / 2 ? 1 : -1, F = W * (side > 0 ? .765 : .235), small = Math.max(.7, Math.min(1.16, h / 188)), last = s > 0 && n === SECTOR - 1, size = small * (last ? 1.2 : 1.04), out = wayAt(s + .5), open = s < way.stage;
  /* Gemessen wird ab der Erde oder ab dem Tor, durch das man in den Sektor gekommen ist. Jeder Planet liegt auf seinem Ring. */
  const later = s > SECTOR, first = s > 0 ? s - n : 1, cx = later ? wayAt(first - .5) : W * GAME.spot(0) / 100, cy = later ? h * (n + 1) : mid + s * h, ringOf = k => Math.hypot(W * GAME.spot(first + k) / 100 - cx, h * (k + (later ? .5 : 1))), ring = (d, c) => d && `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.200" opacity=".17"/>`;
  const r = {W, h, F, planet, dice, at, glow: sky.glow, mist: sky.mist, cx, cy, far: s > 0 ? ringOf(n) : 0, cloud: (x, y, a, b) => oval(x, y, a, b, `url(#cloud-${key})`)}, up = [], put = (x, y, w, tall, art, more) => up.push({x, y, w, tall, art, ...more}), both = (dry, fresh) => (aloft ? s === way.stage - 1 : s && s === chart.bud) ? `<g class="dry">${dry}</g><g class="fresh">${fresh}</g>` : open ? fresh : dry;
  const bud = !aloft && s > 0 && s === chart.bud, over = W * GAME.spot(s + 1) / 100; // Gleich gehen von hier bis zum nächsten Planeten alle Lichter auf einmal an, deshalb liegen sie so lange alle in dieser Zeile
  const lights = (list, lit) => list.filter(([x, y]) => (bud || y >= 0 && y < h) && Math.hypot(x - planet, y - mid) > 40 * size + 7 && Math.hypot(x - over, y - mid + h) > 48 * small + 7).map(([x, y]) => ball(x, y, lit ? 2.5 : 1.7, lit && lookNow() !== "bonbon" ? "#ffffff" : sky.glow, `opacity="${lit ? .92 : .5}"`)).join(""), ahead = s >= 0 ? lightsOf(s) : [], behind = s > 0 ? lightsOf(s - 1).map(([x, y]) => [x, y + h]) : [];
  let floor = ring(Array.from({length: SECTOR}, (_, k) => arcIn(cx, cy, ringOf(k), h)).join(""), sky.glow) + (last ? ring(arcIn(out, 0, Math.hypot(W * GAME.spot(s + 1) / 100 - out, mid), h), skyOf(s + 1).glow) : "") + (s > 0 ? DRIFTS[key](r) : "") + row(9, () => ball(at(0, W), at(0, h), at(.5, 1.3), sky.glow, `opacity="${short(at(.25, .8))}"`)) + shape(twinkle(short(at(8, W - 8)), short(at(8, h - 8)), short(at(2, 3.4))), sky.glow, 'opacity=".6"');
  floor += (!aloft && chart.bud && s === chart.bud + 1 ? "" : lights(behind, s <= way.stage)) + both(lights(ahead, false), lights(ahead, true));
  if (last) put(out, 6, 92, 84, gate(skyOf(s + 1).glow));
  if (s > 0) { const [w, tall, art] = THINGS[key][last ? 3 : n % 3](diceOf(way.base, s, 58)), m = small * (last ? 1 : .94); put(F, h * (last ? .72 : .66), w * m, tall * m, group(0, 0, m, side < 0 && !last ? `<g transform="scale(-1 1)">${art}</g>` : art), {kind: "thing"}); }
  if (s >= 0) { const wide = 150 * size, tall = 118 * size, round = art => group(0, -52 * size, size, art); put(planet, mid + 52 * size, wide, tall, round(!s ? HOME(dice) : bud ? globe(s) + `<g class="fresh">${FLAG}</g>` : both(globe(s, s <= way.stage), globe(s) + FLAG)), {kind: "world", base: mid}); }
  if (aloft) {
    for (let i = 0; i < 18; i++) { const k = i % 4, high = at(-190, 300); put(W * (i % 3 ? at(-1.1, 2.1) : at(-2.4, 3.4)), h * at(0, 1), 14, 14, group(0, -7, 1, k > 2 ? shape(twinkle(0, 0, 6.5), "#ffffff") : ball(0, 0, 5.6 - k, sky.glow, 'opacity=".2"') + ball(0, 0, 2.6 - k * .6, k ? sky.glow : "#ffffff")), {only: true, lift: high, key: `star ${sky.glow} ${k}`}); }
    [-.42, 1.46, -1.05, 2.1].forEach((x, i) => { const k = (s + i + 12) % 3, [w, tall, art] = THINGS[key][k](diceOf(way.base, k, 59)); if (at(0, 1) < .72) put(W * (x + at(-.16, .16)), h * at(.1, .9), w, tall, art, {only: true, coarse: 1.5, lift: at(-40, 70), key: `${key} ${k}`}); });
    if (s > 0) signArt(s, planet, mid + 40 * size - 9, (...u) => put(...u, {base: mid})); if (last) boardArt(T.sectors[sectorOf(s + 1).key], out, skyOf(s + 1).glow, put);
  }
  return {land: key, open, floor: dyed(floor), up: up.map(u => ({...u, art: dyed(u.art)})), bands: [], faint: true, at: {planet, mid, out, foot: mid + 40 * size - 9}};
}
/* Dieselbe Zeile als Elemente der Karte: der Boden und alles, was darüber schwebt */
function yardOf(s) {
  const {W, h} = chart, {floor, up, at: {planet, out, foot}} = plotOf(s), [ground, e] = ["flat", "tall"].map(kind => { const e = make("div", `yard ${kind}`); e.dataset.yard = s; return e; });
  ground.innerHTML = `<svg class="floor" style="height:${h}px" viewBox="0 0 ${W} ${h}">${floor}</svg>`; e.innerHTML = up.map(standing).join(""); if (s > 0) e.append(signOf(s, planet, foot));
  if (s > 0 && spotIn(s) === SECTOR - 1) { const name = make("b", "up board", T.sectors[sectorOf(s + 1).key]); name.style.cssText = `left:${short(out)}px;top:-98px;--c:${skyOf(s + 1).glow}`; e.append(name); } return [ground, e];
}
GAME.yard = yardOf; GAME.plot = s => plotOf(s, true);

/* ---------- Schilder ----------
   Am Planeten steht die Stufe. Gesperrte tragen ein Schloss, schwere sind orange, sehr schwere rot. Im Flug werden sie gezeichnet. */
const signKind = s => s === way.stage ? "now" : s < way.stage ? "" : ["shut", "shut hard1", "shut hard2"][hardOf(s)];
function signOf(s, x, y) { const e = make("b", `up sign ${signKind(s)}`); e.style.cssText = `left:${short(x)}px;top:${short(y)}px`; if (s > way.stage) e.innerHTML = LOCK; e.append(num(s)); return e; }
const PLATES = {"": ["#10162eee", "#ffffff66", "#ffffff"], shut: ["#10162ecc", "#ffffff40", "#c9d2ea"], "shut hard1": ["#6b3c12f2", "#ffb765b0", "#ffe3c4"], "shut hard2": ["#74202cf2", "#ff9a90b0", "#ffd9d5"]};
function signArt(s, x, y, put) {
  const kind = signKind(s), now = kind === "now", shut = s > way.stage, tall = now ? 34 : 26, size = now ? 20 : 15, text = textWidth(num(s), size), w = Math.max(now ? 46 : 34, text + (shut ? 37 : 24)), style = getComputedStyle(document.documentElement), [back, rim, ink] = now ? [`fade ${-tall} 0 ${style.getPropertyValue("--go1").trim()} ${style.getPropertyValue("--go2").trim()}`, "#ffffff", "#2b0a3f"] : PLATES[kind];
  const pill = (m, color) => `<rect x="${short(-w / 2 + m)}" y="${-tall + m}" width="${short(w - 2 * m)}" height="${tall - 2 * m}" rx="${tall / 2 - m}" fill="${color}"/>`, left = -w / 2 + 9;
  put(x, y + tall, w + 12, tall + 6, pill(0, back) + `<rect x="${short(-w / 2 + .75)}" y="${-tall + .75}" width="${short(w - 1.5)}" height="${tall - 1.5}" rx="${tall / 2 - .75}" fill="none" stroke="${rim}" stroke-width="1.500"/>` + (shut ? `<g transform="translate(${short(left)} ${-tall / 2 - 7}) scale(.5417)"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3" fill="none" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/></g>` : "") + `<text x="${short(shut ? left + 17 + text / 2 : 0)}" y="${short(-tall / 2 + size * .36)}" font-size="${size}" fill="${ink}">${num(s)}</text>`);
}
function boardArt(text, x, c, put) { const w = textWidth(text, 14) + 26; put(x, 6, w + 8, 122, `<rect x="${short(-w / 2)}" y="-104" width="${short(w)}" height="27" rx="13.500" fill="#10162eee"/><rect x="${short(-w / 2 + .75)}" y="-103.250" width="${short(w - 1.5)}" height="25.500" rx="12.750" fill="none" stroke="${c}" stroke-width="1.500"/><text x="0" y="-85.600" font-size="14" fill="#ffffff">${text}</text>`); }

/* ---------- Der Himmel ----------
   Verlauf, Nebelschwaden und ferne Sterne, für jeden Sektor eigene. Wechselt der Sektor, blendet der neue über den alten. */
function skyArt(stage) {
  const {top, bottom, glow} = skyOf(stage), {key} = sectorOf(stage), dice = diceOf(way.base, Math.floor((Math.max(1, stage) - 1) / SECTOR), 77), at = (a, b) => between(dice, a, b), e = make("div", "space"); e.style.background = `linear-gradient(${top},${bottom})`; e.style.setProperty("--c", glow); e.dataset.sector = key;
  e.innerHTML = `<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">${row(4, i => `<g transform="translate(${short(at(30, 360))} ${short(120 + i * 205 + at(-60, 60))}) rotate(${short(at(-34, -8))})">${oval(0, 0, at(150, 250), at(60, 110), `url(#cloud-${key})`, 'opacity=".62"')}</g>`)}${row(74, i => ball(at(0, 390), at(0, 844), i % 9 ? at(.4, 1) : at(1.1, 1.7), i % 4 ? "#ffffff" : glow, `opacity="${short(at(.25, .85))}"`))}${row(4, () => shape(twinkle(short(at(20, 370)), short(at(60, 780)), short(at(3, 5))), "#ffffff", 'opacity=".6"'))}</svg>`; return e;
}
function drawVista(stage = way.stage, fade = false) {
  const box = $("vista"), old = box.lastElementChild; if (fade && old?.dataset.sector === sectorOf(stage).key) return; const e = skyArt(stage); if (!fade || !old || calm.matches) return box.replaceChildren(e);
  box.append(e); e.animate({opacity: [0, 1]}, {duration: 700, easing: "ease-in-out"}).onfinish = () => { while (e.previousElementSibling) e.previousElementSibling.remove(); };
}
/* Beim Zurückblättern gehört der Himmel zum Planeten in der Mitte der Karte */
$("road").addEventListener("scroll", () => { if (!chart.flight && !$("path").hidden) drawVista(Math.max(1, Math.round(chart.stage - $("road").scrollTop / chart.h + .4)), true); }, {passive: true});

/* ---------- Die Tafel unter der Karte: der nächste Planet ---------- */
function drawPlan() {
  const s = way.stage, box = $("plan"), rank = hardOf(s), plan = plans.has(s) && planNow(), running = way.game, still = running ? running.still : plan?.still, goals = running ? running.goals : plan ? plan.goals : [], fuel = running ? running.fuel : plan?.fuel, tag = rank ? T.hard[rank] : still ? T.riddle : ""; box.className = rank ? `hard${rank}` : "";
  $("rank").querySelector("b").textContent = num(s); $("rank").querySelector("small").textContent = T.sectors[sectorOf(s).key]; $("rank").querySelector("i").replaceChildren(...Array.from({length: SECTOR}, (_, i) => make("u", i < spotIn(s) ? "done" : i === spotIn(s) ? "here" : "")));
  const about = make("div", "about"), what = make("p"), chips = make("div", "chips"), go = button(running ? T.next : T.go, "", meet); about.append(make("h2", "", nameOf(s)), what); if (tag) what.append(make("em", "", tag)); if (fuel) what.append(make("span", "", still ? T.moves(fuel) : T.fuelN(fuel)));
  box.innerHTML = running || plan ? mini(running ? {...running, size: Math.sqrt(running.cells.length)} : plan) : '<svg class="mini" viewBox="0 0 8 8"></svg>'; chips.innerHTML = goals.map(g => { const left = Math.max(0, g.need - (running ? g.have : 0)); return `<span>${goalArt(g, running ? Math.min(g.have, g.need - 1) : 0)}${g.type === "slime" ? "" : left ? num(left) : "✓"}</span>`; }).join(""); if (goals.length) chips.setAttribute("aria-label", sentence(goals)); box.append(about, chips);
  if (!running && !plan) { what.append("\u00a0"); chips.append(make("small", "", T.building)); } go.id = "level-go"; go.disabled = !running && !plan; box.append(go);
  const name = about.firstChild, room = name.clientWidth / name.scrollWidth; if (room < 1) name.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(name).fontSize) * room * 10) / 10}px`; // Lange Namen schrumpfen, bis sie neben den Knopf passen
}

/* ---------- Den Weg zeigen ---------- */
let walking = 0; // Zählt mit, damit nur der letzte Aufbau weiterläuft
function drawPath() { mixClouds(); drawVista(); drawPlan(); drawMap(); }
function drawMap() {
  drawChart(way.stage); const rover = $("rover"), size = Math.max(.7, Math.min(1.16, chart.h / 188)) * (spotIn(way.stage) === SECTOR - 1 ? 1.2 : 1.04); if (rover.dataset.pet !== pet) { rover.dataset.pet = pet; rover.lastChild?.remove(); rover.append(racer(0)); }
  rover.style.cssText = `left:${GAME.spot(way.stage)}%;top:${chart.foot}px;--off:${short(40 * size + 45)}px`; $("onward").lastChild.data = T.stageN(way.stage);
}
/* Ist das Level fertig gebaut, steht mehr auf der Tafel. Wird sie dadurch höher, rückt die Karte nach. */
function fitMap() { if (chart.flight || $("path").hidden) return; const {foot, h} = chart; chartSize(); if (chart.foot === foot && chart.h === h) return; drawMap(); if (!calm.matches) $("hill").animate({translate: [`0 ${foot - chart.foot}px`, "0 0"]}, {duration: 240, easing: "ease-out"}); }
/* Baut fehlende Level nacheinander in kleinen Stücken, damit die Karte dabei flüssig bleibt. Das aktuelle wird auch fertig, wenn man schon spielt. */
async function buildPlans(own) {
  for (let k = 0; k <= VIEWED; k++) {
    const stage = way.stage + k; if (plans.has(stage)) continue; await new Promise(done => setTimeout(done, k < VIEWED ? 30 : 500)); const going = () => own === walking && (!k || !$("path").hidden); if (!going() || !await buildPlan(stage, going)) return;
    for (const n of plans.keys()) if (n < way.stage - 1) plans.delete(n); if (!k && !$("path").hidden) { drawPlan(); fitMap(); }
  }
}
async function showPath(won, how) {
  const own = ++walking, gone = () => own !== walking || $("path").hidden, lively = won && !calm.matches, whole = lively && spotIn(won) === SECTOR - 1; storeWay(); view("path", won ? true : how); chart.bud = lively && !whole ? won : 0; drawPath(); if (!lively) { await pause(360); return buildPlans(own); }
  /* Geschafft: Der Planet bekommt seine Fahne, und es geht einen Schritt weiter. Erst nach dem zehnten eines Sektors führt ein Flug über alle zehn. */
  const feast = at => { if (!gone()) return arrive(at, won, whole); }, from = won - SECTOR + .45; if (whole) { drawVista(Math.ceil(from)); await fly({from, bud: won, pass: ringing(), stops: [{at: won, ms: 500 + 330 * (won - from), stay: 460, act: feast}]}); } else await stride(feast); if (gone()) return;
  $("rank").animate([{transform: "none"}, {transform: "scale(1.1)"}, {transform: "none"}], {duration: 420, easing: "ease-out"}); fitMap(); return buildPlans(own);
}
/* An jedem Planeten, über den es geht, ein Ton und ein paar Funken */
const ringing = () => { let n = 0; return s => { sound.pass(n++); if (chart.flight) { drawVista(s, true); glitz(chart.flight.seat(s), 6, 0); } }; };
/* Ankunft: Der Lichtkegel tastet den Planeten ab, dann leuchtet er auf und trägt die Fahne. */
async function arrive(at, stage, whole) {
  const rover = $("rover"); rover.classList.add("beam"); await pause(whole ? 420 : 520); at.open(); sound.goal(); glitz(at.seat(stage), 26); if (whole) { banner(T.sectorDone(T.sectors[sectorOf(stage).key]), T.sectorNext(T.sectors[sectorOf(stage + 1).key]), stage); sound.win(); } await pause(whole ? 2900 : 620); rover.classList.remove("beam"); drawVista(way.stage, true);
}
/* Ansage im Flug, darüber alle zehn Planeten des Sektors */
function banner(title, note, last, n = SECTOR) {
  $("path").querySelector(".banner")?.remove(); const e = make("div", "banner"); e.setAttribute("role", "status"); e.innerHTML = `<svg viewBox="0 0 ${n * 24} 26" style="width:${n * 24}px" aria-hidden="true">${row(n, i => group(12 + i * 24, 13, .235, globe(last - n + 1 + i)))}</svg>`; e.append(make("b", "", title), make("small", "", note)); $("path").append(e);
  e.animate([{opacity: 0, transform: "translateY(-16px) scale(.9)"}, {opacity: 1, transform: "none", offset: .1}, {opacity: 1, transform: "none", offset: .88}, {opacity: 0, transform: "translateY(-8px)"}], {duration: 3600, easing: "ease-out"}).onfinish = () => e.remove();
}
/* Ein Tipp auf einen Planeten sagt, wie er heißt */
$("road").addEventListener("click", e => {
  if (chart.flight || performance.now() - chart.landed < 400) return; const s = Math.round(chart.stage + (chart.foot - e.clientY + $("hill").getBoundingClientRect().top) / chart.h), yard = yards.get(s)?.[1]; if (!yard || s < 0) return;
  document.querySelector(".nameplate")?.remove(); const name = make("div", "nameplate", s ? nameOf(s) : T.earth); name.style.cssText = `left:${GAME.spot(s)}%;top:${Math.round(chart.h / 2 - 84)}px`; yard.append(name); name.animate([{opacity: 0, transform: "translateY(8px) scale(.8)"}, {opacity: 1, transform: "none", offset: .08}, {opacity: 1, transform: "none", offset: .85}, {opacity: 0}], {duration: 2200, easing: "ease-out"}).onfinish = () => name.remove();
  sound.pick(); if (s >= way.stage || calm.matches) return; const world = yard.querySelector(".world"); glitz(world, 10, 0); world.animate([1, 1.09, .97, 1.02, 1].map(k => ({transform: `scale(${k})`})), {duration: 520, easing: "ease-out"});
});
/* Funken auf der Karte, gemessen in Einheiten von 42 Punkten ab ihrer linken oberen Ecke */
function glitz(at, n, glow = 2.2) { const a = $("hill").getBoundingClientRect(), b = at.getBoundingClientRect?.() || at, x = (b.left + b.width / 2 - a.left) / 42, y = (b.top + b.height / 2 - a.top) / 42; if (glow) bit("glow", x, y, "#ffe2a0", {size: glow, life: 600}); spray(x, y, n, ["#ffffff", "#ffe2a0", "#ff9fc0", "#9fe3ff"], {speed: 5, size: .09, life: 1000, kinds: ["dot", "twinkle", "twinkle"]}); }
$("path-back").onclick = () => { walking++; chart.flight?.skip(); clearBits(); $("error").hidden = true; step = null; showHome(); scrollTo(0, 0); };
