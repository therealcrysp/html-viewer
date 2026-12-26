/* Spielt die Minispiele von Blitzbirne so, wie es ein Mensch täte: tippen, wischen, im richtigen Moment drücken. Die Lösung steht im Plan des Minispiels. */
const wait = ms => new Promise(done => setTimeout(done, ms));
/* Was gerade läuft */
const now = page => page.evaluate(() => run && {key: run.on && gameNow(), plan: run.on && run.score < run.goal ? planOf(gameNow(), run.seed, run.score, run.tries) : null, score: run.score, count: run.count, tries: run.tries, step: run.step, playing: !!stage?.open, goal: run.goal});
/* Mitte eines Dings auf der Bühne oder eine Stelle in Einheiten der Bühne als Pixel */
const center = (page, selector, i = 0) => page.evaluate(([s, i]) => { const e = document.querySelectorAll(`#scene ${s}`)[i], b = e?.getBoundingClientRect(); return b && [b.x + b.width / 2, b.y + b.height / 2]; }, [selector, i]);
const spots = (page, list) => page.evaluate(l => { const b = document.getElementById("board").getBoundingClientRect(); return l.map(([x, y]) => [b.x + x / WIDE * b.width, b.y + y / HIGH * b.height]); }, list);
const tapAt = (page, p) => page.touchscreen.tap(...p);
const tap = async (page, selector, i) => { const p = await center(page, selector, i); if (!p) throw new Error(`${selector} ${i} fehlt`); await tapAt(page, p); };
const ready = (page, selector) => page.waitForFunction(s => document.querySelector(`#scene ${s}`), selector, {timeout: 20000}).then(() => wait(60));
/* Nach dem Zuschauen ist man selbst dran, das sagt ein kurzer Zuruf. Wer erst später hinsieht, hat ihn verpasst: Dann zählt, dass sich auf der Bühne schon eine Weile nichts mehr bewegt. */
const turn = page => page.evaluate(() => { window.quiet = performance.now(); }).then(() => page.waitForFunction(() => { const s = document.getElementById("scene"); if (s.getAnimations({subtree: true}).length) window.quiet = performance.now(); return s.querySelector(".cue") || performance.now() - window.quiet > 1500; }, null, {timeout: 20000})).then(() => wait(60));
async function drag(page, list, steps = 6) { const p = await spots(page, list); await page.mouse.move(...p[0]); await page.mouse.down(); for (const q of p.slice(1)) await page.mouse.move(...q, {steps}); await page.mouse.up(); }
const WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]], BREWS = {orange: ["red", "yellow"], green: ["blue", "yellow"], violet: ["blue", "red"], pink: ["red", "white"], sky: ["blue", "white"]}, FOOD = ["apple", "banana", "cheese", "ice", "pizza", "donut", "berry", "egg", "toast", "cherry", "melon", "carrot"];
/* Welche Münzen ergeben den Preis? */
function pay(purse, price) { for (let m = 1; m < 1 << purse.length; m++) if (purse.reduce((a, n, i) => a + (m >> i & 1 ? n : 0), 0) === price) return purse.map((_, i) => i).filter(i => m >> i & 1); }
function mazeWay({W, open, start, goal}) { const from = new Map([[start, null]]), list = [start]; for (const c of list) WAYS.forEach(([dx, dy], d) => { const n = c + dx + dy * W; if (open[c] >> d & 1 && !from.has(n)) { from.set(n, c); list.push(n); } }); const way = []; for (let c = goal; c !== null; c = from.get(c)) way.unshift(c); return way; }

/* Sicherer Weg über die Straße: Wartezeiten in Zwanzigstelsekunden vor jedem Sprung. seen[i]: wie weit die Autos auf Spur i schon gefahren sind, row: Reihe, in der der Frosch sitzt. margin: so viel Luft muss zwischen Frosch und Auto bleiben */
const CARS = {small: 25, van: 30, truck: 38};
function frogWay(lanes, seen, row = 0, margin = 5.5, rest = 5) {
  const wide = CARS, ROAD = [1, 2, 4, 5], known = new Set();
  const free = (row, t) => { const i = ROAD.indexOf(row); if (i < 0) return true; const l = lanes[i], w = wide[l.kind], n = Math.ceil((100 + w * 2) / l.gap) + 1, span = n * l.gap; return seen[i].every(x => { const at = ((x + l.speed * t / 20) % span + span) % span, c = l.way > 0 ? at - w : 100 + w - at; return Math.abs(c - 50) >= w / 2 + margin; }); };
  const go = (row, t, since) => { if (row > 5) return []; if (t > 240 || known.has(`${row} ${t} ${Math.min(since, rest)}`)) return null; known.add(`${row} ${t} ${Math.min(since, rest)}`); if (!free(row, t)) return null; if (since >= rest && free(row + 1, t)) { const more = go(row + 1, t, 0); if (more) return [0, ...more]; } const later = go(row, t + 1, since + 1); if (!later) return null; later[0]++; return later; };
  return go(row, 0, rest);
}

/* Wie weit zurückziehen, damit die Karotte beim Hasen ankommt? Ergibt den Zug, der ihm am nächsten kommt, und den Abstand dabei. */
function slingAim([hx, hy]) {
  let best = {far: 99}; for (let a = 0; a < 90; a += 2) for (let r = 12; r <= 24; r++) { const dx = r * Math.cos(a * Math.PI / 180), dy = -r * Math.sin(a * Math.PI / 180); for (let t = 0; t < 2; t += .016) { const far = Math.hypot(22 + dx * 5.4 * t - hx, 86 + dy * 5.4 * t + 55 * t * t - hy); if (far < best.far) best = {far, pull: [dx, dy]}; } } return best;
}
/* Die nächste Karotte liegt bereit und der Hase sitzt an seinem Platz */
const loaded = (p, hare) => p.waitForFunction(([x, y]) => { const at = s => document.querySelector(`#scene ${s}`)?.at || {}; return !stage?.open || at(".shot").x === 22 && at(".shot").y === 86 && at(".hare").x === x && at(".hare").y === y && !stage.box.getAnimations({subtree: true}).length; }, hare, {timeout: 8000});
/* Drückt im richtigen Moment: test läuft in jedem Bild, bis es wahr ist, dann kommt type auf die Fläche */
const press = (p, type, test, value) => p.evaluate(([type, test, value]) => new Promise(done => { const ok = new Function("v", `return ${test}`), look = () => { if (!stage?.open) return done(); if (!ok(value)) return requestAnimationFrame(look); document.querySelector("#scene .pad-all").dispatchEvent(new PointerEvent(type, {bubbles: true, cancelable: true, pointerId: 7})); done(); }; look(); }), [type, test, value]);

const SOLVE = {
  async sheep(p, {offers, right}) { await ready(p, ".option"); await wait(320); await tap(p, ".option", offers.indexOf(right)); },
  async legs(p, {offers, right}) { await wait(330); await tap(p, ".option", offers.indexOf(right)); },
  async coins(p, {purse, price}) { await wait(400); for (const i of pay(purse, price)) await tap(p, ".coinage", i); },
  async socks(p, {pair}) { await wait(450); for (const i of pair) await tap(p, ".sock", i); },
  async wanted(p, {who}) { await wait(500); await tap(p, "button.thing", who); },
  async odd(p, {odd}) { await wait(100); await tap(p, ".duckling", odd); },
  async shadow(p, {who}) { await wait(450); await tap(p, ".badge", who); },
  async cats(p, {cats}) { await drag(p, [[50, 100], ...cats.map(([x, y]) => [x, y + 7])], 8); },
  async cups(p, {right}) { await turn(p); const [[x]] = await spots(p, [[[18, 50, 82][right], 74]]), i = await p.evaluate(x => { const all = [...document.querySelectorAll("#scene .cup")].map(e => { const b = e.getBoundingClientRect(); return Math.abs(b.x + b.width / 2 - x); }); return all.indexOf(Math.min(...all)); }, x); await tap(p, ".cup", i); },
  async gone(p, {offers, lost}) { await ready(p, ".option"); await wait(320); await tap(p, ".option", offers.indexOf(lost)); },
  async choir(p, {song}) { await turn(p); for (const i of song) { await tap(p, ".pad", i); await wait(110); } },
  async flies(p) { for (let n = 0; n < 60 && (await now(p)).playing; n++) { await p.evaluate(() => { const list = [...document.querySelectorAll("#scene .bug:not(.flat)")].slice(0); const e = list.find(e => !e.hit && !e.innerHTML.includes("#ff4747")); if (!e) return; const b = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true, cancelable: true, clientX: b.x + b.width / 2, clientY: b.y + b.height / 2})); }); await wait(90); } },
  async photo(p, {who}) { await p.waitForFunction(who => { const h = [...document.querySelectorAll("#scene .thing")].slice(0, 3); return h.length > 2 && h.every((e, i) => e.innerHTML === (window.plainHeads ??= {})[who[i]] || e.innerHTML === ((window.plainHeads[who[i]] = Object.assign(document.createElement("div"), {innerHTML: headArt(who[i])}).innerHTML))); }, who, {timeout: 20000, polling: 30}); await tap(p, ".shutter", 0); },
  async pump(p, {goal}) { await p.evaluate(goal => new Promise(done => { const pad = document.querySelector("#scene .pad-all"), t = setInterval(() => { if (!stage?.open) { clearInterval(t); return done(); } const size = +document.querySelector("#scene .balloon ellipse")?.getAttribute("rx") / .96 || 11; if (size < goal - .2) pad.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true, cancelable: true})); }, 90); }), goal); },
  /* Schaut auf die Autos, rechnet voraus und springt, sobald ein sicherer Weg nach drüben beginnt */
  async frog(p, {lanes}) {
    await p.evaluate(([lanes, code, wide]) => new Promise(done => {
      const frogWay = new Function("CARS", `return ${code}`)(wide), ROWS = [110, 93, 76, 59, 42, 25, 8], ROAD = [1, 2, 4, 5], pad = document.querySelector("#scene .pad-all"), board = document.getElementById("board").getBoundingClientRect(), all = [...document.querySelectorAll("#scene .car")]; let row = 0, last = 0;
      const look = () => lanes.map((l, i) => all.map(e => { const b = e.getBoundingClientRect(); return {x: (b.x + b.width / 2 - board.x) / board.width * 100, y: (b.y + b.height / 2 - board.y) / board.height * 120}; }).filter(c => Math.abs(c.y - ROWS[ROAD[i]]) < 6).map(c => l.way > 0 ? c.x + wide[l.kind] : 100 + wide[l.kind] - c.x));
      const t = setInterval(() => { if (!stage?.open) { clearInterval(t); return done(); } if (Date.now() - last < 240 || row > 5) return; const way = frogWay(lanes, look(), row); if (way && !way[0]) { row++; last = Date.now(); pad.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true, cancelable: true})); } }, 20);
    }), [lanes, frogWay.toString(), CARS]);
  },
  async toast(p) {
    const [[left, y], [right]] = await spots(p, [[0, 99], [100, 99]]); await p.mouse.move((left + right) / 2, y); await p.mouse.down();
    while ((await now(p)).playing) { const x = await p.evaluate(() => { const s = document.getElementById("board").getBoundingClientRect(), toast = Object.assign(document.createElement("div"), {innerHTML: thingArt("toast")}).innerHTML, list = [...document.querySelectorAll("#scene .thing")].filter(e => e.at && e.style.zIndex === "2" && e.at.y < 96 && !e.innerHTML.includes("0 0 100 30")).sort((a, b) => b.at.y - a.at.y); const low = list[0]; if (!low) return null; if (low.innerHTML === toast) return low.at.x; const next = list.find(e => e.innerHTML === toast), free = low.at.x > 50 ? low.at.x - 34 : low.at.x + 34; return next && Math.abs(next.at.x - low.at.x) > 22 ? next.at.x : free; }); if (x !== null) await p.mouse.move(left + (right - left) * x / 100, y); await wait(30); }
    await p.mouse.up();
  },
  async ink(p, {rounds, order}) { await wait(320); for (const r of rounds) { await tap(p, ".tint", order.indexOf(r.tint)); await wait(60); } },
  async scales(p, {offers, right}) { await wait(450); await tap(p, ".option", offers.indexOf(right)); },
  async potion(p, {wishes, shelf}) { await wait(250); for (const [i, w] of wishes.entries()) { if (i) await wait(560); for (const c of BREWS[w]) { await tap(p, ".bottle", shelf.indexOf(c)); await wait(80); } } },
  async balloons(p, {labels}) { await wait(150); const names = [...labels].sort((a, b) => a.value - b.value).map(l => l.text); for (const text of names) { const at = await p.evaluate(t => { const e = [...document.querySelectorAll("#scene .float")].find(e => e.textContent === t), b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height * .4]; }, text); await tapAt(p, at); await wait(40); } },
  async clock(p, {offers, right}) { await wait(400); await tap(p, ".dial", offers.indexOf(right)); },
  async train(p, {offers, right}) { await wait(700); await tap(p, ".option", offers.indexOf(right)); },
  async letters(p, {word}) { await wait(620); for (const l of word) { const at = await p.evaluate(l => { const e = [...document.querySelectorAll("#scene .letter")].find(e => !e.used && e.textContent === l), b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, l); await tapAt(p, at); await wait(40); } },
  async burger(p, {layers, shelf}) { await wait(300); for (const k of layers) { await tap(p, ".tray-item", shelf.indexOf(k)); await wait(60); } },
  async window(p) { const way = []; for (let y = 8; y < 118; y += 13) way.push(way.length % 4 ? [94, y] : [6, y], way.length % 4 ? [6, y] : [94, y]); await drag(p, way, 9); },
  async maze(p, plan) { const S = 15.2; await drag(p, mazeWay(plan).map(c => [50 + (c % plan.W - (plan.W - 1) / 2) * S, 61 + (Math.floor(c / plan.W) - (plan.H - 1) / 2) * S]), 3); },
  async pipes(p, {base, turns, need}) { const spin = (m, n) => (m << n | m >> 4 - n) & 15, PIECES = {line: 5, bend: 3, cross: 7}; for (const [c, m] of need.entries()) { if (!m) continue; for (let t = turns[c]; spin(PIECES[base[c]], t % 4) !== m; t++) { if (!(await now(p)).playing) return; await tap(p, ".pipe", c); await wait(30); } } },
  async cables(p, {right}) { await wait(400); await tap(p, ".plug", right); },
  async hungry(p, {list}) { for (const {kind} of list) { await wait(260); await tap(p, ".side", FOOD.includes(kind) ? 1 : 0); } },
  async bus(p, {offers, right}) { await ready(p, ".option"); await wait(320); await tap(p, ".option", offers.indexOf(right)); },
  async where(p, {asked}) { for (const i of asked) { await ready(p, ".wish"); await wait(200); await tap(p, ".flap", i); await wait(420); } },
  async puzzle(p, {offers, hole}) { await wait(330); await tap(p, ".option", offers.indexOf(hole)); },
  /* Hält, bis das Brett lang genug ist. Es steht als Linie in der Bühne. */
  async bridge(p, {gaps}) { for (const {far, wide} of gaps) { await wait(60); const long = "-(document.querySelector('#scene .wood path')?.getAttribute('d').match(/l\\S+ (\\S+)/)[1] || 0)"; await press(p, "pointerdown", `${long} === 0`); await press(p, "pointerup", `${long} >= v`, far + wide / 2 - 1); await p.waitForFunction(() => !stage?.open || !document.querySelector("#scene .wood path"), null, {timeout: 6000}); } },
  async pancakes(p, {swings}) { for (let i = 0; i < swings.length; i++) { await press(p, "pointerdown", "(l => l.length === v + 1 && Math.abs(l[v].at.x - 50) < 4)(document.querySelectorAll('#scene .pancake'))", i); await wait(40); } },
  async butterfly(p, {left, start}) { await wait(80); for (const [i, m] of left.entries()) for (let n = start[i]; n !== m; n = (n + 1) % 3) { await tap(p, ".spot", i); await wait(40); } },
  async arrows(p, {list}) { for (const {way, dizzy} of list) { const [dx, dy] = WAYS[dizzy ? (way + 2) % 4 : way]; await wait(120); await drag(p, [[50, 60], [50 + dx * 24, 60 + dy * 24]], 4); } },
  async sling(p, {spots: hares}) { for (const h of hares) { await loaded(p, h); const [x, y] = slingAim(h).pull; await drag(p, [[60, 60], [60 - x, 60 - y]], 5); await wait(60); } },
  async tickle(p) { const way = []; for (let i = 0; i < 26; i++) way.push([i % 2 ? 76 : 24, 50 + i % 5 * 6]); await drag(p, way, 5); }
};
/* Absichtlich falsch */
const SPOIL = {
  async sheep(p, {offers, right}) { await ready(p, ".option"); await wait(320); await tap(p, ".option", offers.indexOf(right) ? 0 : 1); }, async legs(p, {offers, right}) { await wait(330); await tap(p, ".option", offers.indexOf(right) ? 0 : 1); }, async socks(p, {pair}) { await wait(450); await tap(p, ".sock", pair[0]); await tap(p, ".sock", [0, 1, 2].find(i => !pair.includes(i))); },
  async arrows(p, {list: [{way}]}) { const [dx, dy] = WAYS[(way + 1) % 4]; await wait(120); await drag(p, [[50, 60], [50 + dx * 24, 60 + dy * 24]], 4); }, async where(p, {asked}) { await ready(p, ".wish"); await wait(200); await tap(p, ".flap", asked[0] ? 0 : 1); }, async puzzle(p, {offers, hole}) { await wait(330); await tap(p, ".option", offers.indexOf(hole) ? 0 : 1); },
  async bridge(p) { await press(p, "pointerdown", "true"); await wait(2600); }, async pancakes(p) { await press(p, "pointerdown", "Math.abs(document.querySelector('#scene .pancake').at.x - 50) > 15"); }, async sling(p, {spots: [h]}) { for (let i = 0; i < 5; i++) { await loaded(p, h); await drag(p, [[40, 40], [40, 60]], 4); await wait(60); } },
  async wanted(p, {who}) { await wait(500); await tap(p, "button.thing", who ? 0 : 1); }, async odd(p, {odd}) { await tap(p, ".duckling", odd ? 0 : 1); }, async ink(p, {rounds, order}) { await wait(320); await tap(p, ".tint", order.indexOf(rounds[0].word)); }, async cables(p, {right}) { await wait(400); await tap(p, ".plug", right ? 0 : 1); }
};
/* Sahne von der Bühne wischen */
async function wipe(page) { for (let i = 0; i < 12 && await page.evaluate(() => !!document.querySelector("#mess .cream")); i++) { const at = await page.evaluate(() => { const b = document.querySelector("#mess .cream").getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2, b.width]; }); await page.mouse.move(at[0], at[1]); await page.mouse.down(); for (let k = 0; k < 6; k++) await page.mouse.move(at[0] + (k % 2 ? .3 : -.3) * at[2], at[1], {steps: 3}); await page.mouse.up(); } }
/* Wartet auf das nächste Minispiel, tippt die Karte weg und löst es. Ergibt den Namen */
async function playNext(page, {wrong, skip = true, slow = 0} = {}) {
  await page.waitForFunction(() => run?.on && (!document.getElementById("card").hidden && !document.getElementById("card").classList.contains("gone") || stage?.open || run.score >= run.goal), null, {timeout: 30000, polling: 40}); const before = await now(page); if (!before.plan) return null;
  if (skip) { await wait(310); await page.evaluate(() => document.getElementById("card").click()); } await page.waitForFunction(() => stage?.open || run.score >= run.goal, null, {timeout: 6000, polling: 20}); await wait(slow);
  await wipe(page); const {key, plan, score, count} = before, shown = await page.evaluate(() => document.getElementById("card").dataset.key);
  if (shown !== key) throw new Error(`${key} sollte kommen, auf der Bühne ist ${shown}`); // Hat ein Test den Stand verstellt, fände der Löser seine Knöpfe nicht und liefe endlos
  await (wrong && SPOIL[key] || SOLVE[key])(page, plan); await page.waitForFunction(([s, c]) => run && (run.score > s || run.count > c), [score, count], {timeout: 15000, polling: 30}).catch(() => { throw new Error(`${key} endet nicht`); });
  const after = await now(page); return {key, solved: after.score > score, plan};
}
module.exports = {playNext, now, SOLVE, SPOIL, wait, mazeWay, pay, frogWay, slingAim, wipe, CARS, BREWS};
