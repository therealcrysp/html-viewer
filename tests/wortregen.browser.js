/* Wortregen im echten Browser prüfen: node tests/wortregen.browser.js [Ordner für Bilder] [frei|weg|zusammen]
   Ohne den zweiten Wert läuft alles nacheinander.
   Braucht Playwright mit Chromium. Der Vermittlungsserver wird nachgebaut, die Verbindung zwischen den Geräten ist echt. */
const {chromium} = require("playwright"), assert = require("node:assert/strict"), fs = require("node:fs"), http = require("node:http"), path = require("node:path"), zlib = require("node:zlib");
const root = path.join(__dirname, ".."), shots = process.argv[2], part = process.argv[3], html = fs.readFileSync(path.join(root, "Wortregen.html"), "utf8"), box = id => html.match(new RegExp(`id="${id}">([^<]*)<`))[1].trim();
const {createRules, makeStage, softer, rulesFor} = new Function(`"use strict"; ${html.slice(html.indexOf("const LEVELS = {"), html.indexOf("/* ---------- Anzeige ---------- */"))}; return {createRules, makeStage, softer, rulesFor}`)();
const list = []; { let last = ""; for (const [, n, rest] of zlib.inflateRawSync(Buffer.from(box("words"), "base64")).toString().matchAll(/([A-P])([^A-P]*)/g)) list.push(last = last.slice(0, n.charCodeAt(0) - 65) + rest); }
const words = createRules(8, "mittel").lexicon(list, ...["common", "hard", "easy"].map(id => box(id).split(" "))), lexOf = level => ({...words, tips: words.deal[level].tips});
const wait = ms => new Promise(done => setTimeout(done, ms));
async function until(test, what, ms = 15000) { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) { const v = await test(); if (v) return v; } throw new Error(`Zeit abgelaufen: ${what}`); }

(async () => {
  const server = http.createServer((q, a) => { const f = path.join(root, path.basename(new URL(q.url, "http://x").pathname) || "index.html"); if (!fs.existsSync(f)) { a.statusCode = 404; return a.end(); } a.setHeader("content-type", f.endsWith(".js") ? "text/javascript" : "text/html; charset=utf-8"); a.end(fs.readFileSync(f)); }).listen(0); await wait(100);
  const url = `http://localhost:${server.address().port}/`, app = `${url}Wortregen.html`, browser = await chromium.launch({args: ["--disable-features=WebRtcHideLocalIpsWithMdns"]}), problems = [], clients = new Map(); let reachable = true;
  async function device(more = {}, name = "") {
    const context = await browser.newContext({viewport: {width: 390, height: 745}, hasTouch: true, ...more}), page = await context.newPage(); await page.addInitScript(() => { try { localStorage.getItem("wortregen-eingerichtet") ?? localStorage.setItem("wortregen-eingerichtet", "1"); } catch (e) {} });
    page.on("pageerror", e => problems.push(`${name} ${e.stack}`)); page.on("console", m => { if (m.type() === "error" && !/favicon|WebSocket|Blocked autofocusing/.test(m.text())) problems.push(`${name} ${m.text()}`); });
    await context.routeWebSocket(/peerjs/, ws => { // Verhält sich wie der PeerJS-Server
      const id = new URL(ws.url()).searchParams.get("id"), send = m => ws.send(JSON.stringify(m)); if (!reachable) return ws.close();
      if (clients.has(id)) return send({type: "ID-TAKEN"});
      clients.set(id, send); ws.onClose(() => clients.delete(id)); setTimeout(() => send({type: "OPEN"}), 20);
      ws.onMessage(t => { const m = JSON.parse(t); if (m.type === "HEARTBEAT") return; const to = clients.get(m.dst); if (to) to({...m, src: id}); else send({type: "EXPIRE", src: m.dst}); });
    });
    return page;
  }
  const shot = async (page, name) => { if (shots) await page.screenshot({path: path.join(shots, `${name}.png`)}); };
  const read = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key), store = (page, key, value) => page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [key, value]);
  const solo = page => read(page, "wortregen"), way = page => read(page, "wortregen-weg"), level = async page => (await way(page)).game, field = async page => (await read(page, "wortrennen-feld"))?.state;
  /* Liest das Feld, das man sieht: Buchstabe oder Bild, geprüft an der Stelle, an der der Stein wirklich liegt */
  const seen = page => page.evaluate(() => {
    const s = +getComputedStyle(document.querySelector("#board")).getPropertyValue("--s"), out = Array(s * s).fill(" "), f = document.querySelector("#field").getBoundingClientRect();
    for (const t of document.querySelectorAll("#field>.tile:not([aria-hidden])")) {
      if (t.getAnimations().length || t.firstChild.getAnimations().length) return null; const b = t.getBoundingClientRect(), c = Math.round((b.left - f.left) / b.width), r = Math.round((b.top - f.top) / b.height), text = t.firstChild.firstChild?.data;
      if (r < 0 || out[r * s + c] !== " " || text !== undefined && text !== t.kind || text === undefined && !t.querySelector("svg")) return null; out[r * s + c] = t.kind;
    }
    return out;
  });
  const calm = async (page, get) => until(async () => { const [a, b] = [await seen(page), await get(page)]; if (!a || !b || a.join() !== b.cells.join()) return false; await wait(130); const [c, d] = [await seen(page), await get(page)]; return c && c.join() === d.cells.join() && c.join() === a.join() && d; }, "Feld kommt zur Ruhe");
  const spot = async (page, cell, size) => { const b = await page.locator("#field").boundingBox(); return [b.x + (cell % size + .5) * b.width / size, b.y + (Math.floor(cell / size) + .5) * b.height / size]; };
  const pull = async (page, cells, size, up = true) => { await page.mouse.move(...await spot(page, cells[0], size)); await page.mouse.down(); for (const c of cells.slice(1)) await page.mouse.move(...await spot(page, c, size), {steps: 3}); if (up) await page.mouse.up(); };
  const rulesOf = s => rulesFor(Math.sqrt(s.cells.length), s.level), choices = s => rulesOf(s).readable(lexOf(s.level).tips, s.cells).filter(p => p.length >= rulesOf(s).MIN_LENGTH);
  /* Ein Zug: ein Extra zünden, sonst das beste lesbare Wort ziehen */
  async function move(page, get, rate = p => p.length) {
    const s = await calm(page, get), R = rulesOf(s), extra = s.cells.findIndex(R.isExtra); if (extra >= 0) { await page.mouse.click(...await spot(page, extra, R.SIZE)); await until(async () => { const n = await get(page); return !n || n.cells[extra] !== s.cells[extra] || n.score !== s.score; }, "Extra zündet"); return s; }
    const all = choices(s); if (!all.length) { await page.click("#shuffle"); await wait(500); return s; }
    await pull(page, all.reduce((a, b) => rate(b, s) > rate(a, s) ? b : a), R.SIZE); await until(async () => { const n = await get(page); return !n || n.count > s.count; }, "Wort zählt"); return s;
  }
  const free = async page => { if (!await page.locator("#path").isVisible()) { await until(() => page.locator("#solo-go").isEnabled(), "Wörter geladen"); await page.click("#solo-go"); await wait(450); } await page.click("#free-go"); };
  const step = async (name, run) => { const t = Date.now(); await run(); assert.deepEqual(problems, [], name); console.log(`ok  ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };
  const paints = page => page.evaluate(() => { const c = document.querySelector("#glitter"), d = c.width ? c.getContext("2d").getImageData(0, 0, c.width, c.height).data : [], found = new Set(); for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) found.add(`${d[i] >> 6},${d[i + 1] >> 6},${d[i + 2] >> 6}`); return found.size; });
  const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector("#board").getBoundingClientRect().bottom <= innerHeight + 1);

  try {
    if (!part || part === "frei") {
      const page = await device({}, "frei"); page.on("dialog", d => d.accept());
      await step("Startseite und freies Spiel", async () => { await page.goto(app); await wait(700); await shot(page, "start"); await free(page); const s = await calm(page, solo); assert.equal(s.count, 0); assert.equal(s.goals, undefined); assert.ok(await fits(page)); await shot(page, "frei"); assert.ok(!await page.locator("#tank").isVisible() && await page.locator("#score").isVisible()); });
      await step("Ziehen: Regenbogenfarben, zurück, gültig, ungültig", async () => {
        const s = await calm(page, solo), p = choices(s).reduce((a, b) => b.length > a.length ? b : a), hues = () => page.evaluate(() => [...document.querySelectorAll(".tile.on")].map(t => t.style.getPropertyValue("--hue"))), word = p.map(c => s.cells[c]).join("");
        await pull(page, p, 8, false); assert.equal(new Set(await hues()).size, Math.min(7, p.length)); assert.equal(await page.textContent("#word"), word); assert.match(await page.getAttribute("#say", "class"), /good/); assert.equal(await page.locator("#line path").count(), p.length - 1); assert.equal(await page.locator("#field.fits").count(), 1); await shot(page, "ziehen");
        await page.mouse.move(...await spot(page, p[p.length - 2], 8), {steps: 3}); assert.equal((await hues()).length, p.length - 1); await page.mouse.move(...await spot(page, p[p.length - 1], 8), {steps: 3}); await page.mouse.up(); await wait(260); await shot(page, "platzen");
        const n = await calm(page, solo); assert.equal(n.count, 1); assert.ok(n.score > 0); await until(async () => await page.textContent("#score") === n.score.toLocaleString("de-DE"), "Punkte zählen hoch"); assert.equal(await page.locator(".tile.on").count(), 0); assert.equal(await page.locator("#line path").count(), 0);
        const R = rulesOf(n), bad = [...n.cells.keys()].flatMap(c => [c + 1, c + 8].filter(d => R.near(c, d)).map(d => [c, d])).find(([a, b]) => R.canStart(list, [n.cells[a], n.cells[b]]) && !R.isExtra(n.cells[a]) && !R.isExtra(n.cells[b])); await pull(page, bad, 8); await wait(150); assert.match(await page.getAttribute("#say", "class"), /bad/); assert.deepEqual((await calm(page, solo)).cells, n.cells);
      });
      await step("Weiterspielen, während Steine fallen", async () => {
        const s = await calm(page, solo), all = choices(s), a = all.find(p => p.length < 5 && all.some(q => q.every(c => p.every(d => d % 8 !== c % 8)))), b = a && all.find(q => q.length < 5 && q.every(c => a.every(d => d % 8 !== c % 8))); if (!b) return console.log("    kein passendes Feld, übersprungen");
        await pull(page, a, 8); await pull(page, b, 8); await until(async () => (await solo(page)).count === s.count + 2, "beide Wörter zählen"); await calm(page, solo);
      });
      await step("Alle Extras zünden, auch als Kette", async () => {
        for (const [x, y] of [["%"], ["*"], ["^"], ["!"], ["*", "^"], ["^", "!"]]) {
          await page.click("#menu"); await wait(450); const s = await solo(page); s.cells = [..."TESNRETAEINSTRUNRTAENSITSENRATEUATSINERTNERTASIEURSTENAEINTRESTE"]; s.cells[27] = x; if (y) s.cells[28] = y; Object.assign(s, {score: 0, goal: 5000, star: -1}); await store(page, "wortregen", s); await free(page); await calm(page, solo);
          await page.mouse.click(...await spot(page, 27, 8)); await until(async () => (await solo(page)).score > 0, `${x} zündet`); await wait(330); await shot(page, `extra-${{"%": "klein", "*": "bombe", "^": "rakete", "!": "gewitter"}[x]}${y ? "-kette" : ""}`); if (y) assert.match(await page.textContent("#info"), /Kettenreaktion mit 2 Extras/); const n = await calm(page, solo); assert.ok(rulesOf(n).valid({...n, hay: []})); await until(async () => await page.locator("#field .effect").count() === 0, "Effekte sind aufgeräumt");
        }
      });
      await step("Lob und Regenbogen für lange Wörter", async () => {
        const lay = async word => { await page.click("#menu"); await wait(450); const s = await solo(page); s.cells.splice(0, word.length, ...word); s.cells[word.length] = "X"; Object.assign(s, {score: 0, goal: 5000, last: [], hay: [], star: -1}); await store(page, "wortregen", s); await free(page); await calm(page, solo); await pull(page, [...word].map((_, i) => i), 8); };
        await lay("REGEN"); await until(async () => (await page.locator(".cheer").textContent().catch(() => "")).startsWith("Stark!"), "Lob"); assert.equal(await page.locator(".arch").count(), 0); await calm(page, solo);
        await lay("TROPFEN"); await until(() => page.locator(".arch").count(), "Regenbogen"); assert.match(await page.locator(".cheer").textContent(), /^Regenbogen!/); await wait(420); await shot(page, "regenbogen"); await until(async () => !await page.locator(".arch,.cheer,.plus").count(), "aufgeräumt"); await calm(page, solo);
      });
      await step("Ziel erreicht, Feier und neues Spiel", async () => {
        await page.click("#menu"); await wait(450); const s = await solo(page); Object.assign(s, {goal: 500, score: 499, count: 20}); await store(page, "wortregen", s); await free(page); await move(page, solo); await wait(900); await shot(page, "ziel"); await until(() => page.locator("#over").isVisible(), "Schlussbild"); assert.match(await page.textContent("#over-text"), /Geschafft!\s+5\d\d Punkte mit 2[01] Wörtern/);
        await page.click("#solo-again"); assert.equal((await calm(page, solo)).count, 0);
      });
      await step("Spielstand der früheren Fassung geht weiter", async () => { const s = await solo(page); for (const k of ["solo", "hay", "star"]) delete s[k]; await store(page, "wortregen", {...s, score: 123, count: 7}); await page.reload(); await free(page); const n = await calm(page, solo); assert.equal(n.score, 123); assert.deepEqual(n.cells, s.cells); });
      await step("Einstellungen, Darstellungen, Themen, Töne", async () => {
        const pick = (name, value) => page.locator(`[name="${name}"][value="${value}"]`).evaluate(i => i.click()); await page.click("#settings-open"); await wait(400); await shot(page, "einstellungen"); await pick("solo-size", 6); await pick("solo-level", "schwer"); await page.click("#restart"); const s = await until(async () => { const x = await solo(page); return x.cells.length === 36 && x; }, "neues Feld"); assert.equal(s.level, "schwer"); await calm(page, solo);
        await page.click("#settings-open"); await wait(400); await page.click("#settings [data-looks]"); await wait(400); await shot(page, "darstellung"); await pick("sounds", "aus"); assert.equal(await page.evaluate(() => localStorage.getItem("wortregen-toene")), "aus"); for (const look of ["classic", "mono", "normal"]) for (const season of ["fruehling", "sommer", "halloween", "weihnachten"]) { await pick("look", look); await pick("season", season); } await page.click("#looks [data-close]"); await wait(350); await page.click("#settings [data-close]"); await wait(350);
        await page.click("#help"); await wait(400); assert.equal(await page.locator("#gifts .gift").count(), 4); assert.equal(await page.locator("#hurdles .gift").count(), 3); await shot(page, "regeln"); await page.click("#rules [data-close]"); await wait(350); await page.reload(); assert.equal(await page.locator('[name="sounds"][value="aus"]').isChecked(), true);
      });
      await step("Töne klingen, ausgeschaltet bleiben sie still", async () => {
        for (const [on, wanted] of [["an", true], ["aus", false]]) { const p = await device({}, "Ton"); await p.addInitScript(on => { localStorage.setItem("wortregen-toene", on); window.played = 0; const Real = AudioContext; window.AudioContext = class extends Real { createOscillator() { window.played++; return super.createOscillator(); } }; }, on); await p.goto(app); await free(p); await move(p, solo); await calm(p, solo); assert.equal(await p.evaluate(() => window.played > 3), wanted, on); await p.context().close(); }
      });
      await step("Teilchen: bunt, räumen sich auf, bei reduzierter Bewegung keine", async () => {
        await free(page); const s = await calm(page, solo); if (!choices(s).length) return; await move(page, solo); await until(async () => await paints(page) >= 5, "bunte Teilchen", 1500); await calm(page, solo); await until(async () => await paints(page) === 0, "leere Zeichenfläche", 5000);
        const still = await device({reducedMotion: "reduce"}, "ruhig"); await still.goto(app); await free(still); for (let i = 0; i < 3; i++) await move(still, solo); assert.equal(await paints(still), 0); assert.equal(await still.locator(".cheer,.arch,.flying,.plus").count(), 0); await calm(still, solo); await still.context().close();
      });
      await step("Hüpfende Hilfe", async () => { const p = await device({}, "Hilfe"); await p.goto(app); await p.evaluate(() => localStorage.setItem("wortregen-einstellungen", JSON.stringify({wait: 15}))); await p.reload(); await free(p); await calm(p, solo); await until(() => p.evaluate(() => [...document.querySelectorAll("#field .tile i")].filter(i => i.getAnimations().length).length >= 3), "Tipp", 20000); await p.context().close(); });
      await page.context().close();
    }
    if (!part || part === "weg") {
      const start = async (page, stage, more = {}) => { await page.goto(app); await store(page, "wortregen-weg", {stage, base: 777, tries: 0, game: null, ...more}); await page.reload(); await until(() => page.locator("#solo-go").isEnabled(), "Wörter geladen"); await page.click("#solo-go"); await page.click("#level-go", {timeout: 40000}); };
      const run = async (name, work, more = {}) => { const page = await device(more, name); page.on("dialog", d => d.accept()); await work(page); await page.context().close(); };
      const help = (p, s) => rulesOf(s).promise(s, p) + p.length * .01, shown = page => page.evaluate(() => [...document.querySelectorAll("#goals li")].map(li => li.lastChild.textContent || (li.classList.contains("done") ? "✓" : `${li.querySelectorAll(".got").length}`)));
      const open = s => s.goals.map(g => g.have >= g.need ? "✓" : String(/start|ladder/.test(g.type) ? g.have : g.need - g.have));
      /* Ein Zug im Level. Vorher muss alles stimmen, was man sieht. */
      async function turn(page) {
        const s = await until(async () => await level(page) ? calm(page, level) : "aus", "Level kommt zur Ruhe"); if (s === "aus") return false; const R = rulesOf(s); assert.ok(R.valid(s));
        await until(async () => await page.textContent("#fuel") === String(s.fuel) && (await shown(page)).join() === open(s).join(), `Anzeige: ${s.fuel} ${open(s)}`, 4000); await move(page, level, help); return true;
      }
      await step("Der Weg: drei Gärten, spielen, aufblühen, weiterziehen", () => run("Weg", async page => {
        await page.goto(app); await until(() => page.locator("#solo-go").isEnabled(), "Wörter geladen"); await page.click("#solo-go"); await until(async () => await page.locator(".stop .tell .mini").count() === 4, "Level sind gebaut", 40000); await wait(300); await shot(page, "weg");
        const view = () => page.evaluate(() => { const r = document.querySelector("#road").getBoundingClientRect(); return [...document.querySelectorAll(".stop .plot")].filter(p => { const b = p.getBoundingClientRect(); return b.top > r.top - 40 && b.bottom < r.bottom + 2; }).map(p => p.querySelector("b").textContent); });
        assert.deepEqual((await view()).sort(), ["1", "2", "3"]); const first = await way(page); assert.equal(first.stage, 1); assert.ok(Number.isInteger(first.base));
        for (let tries = 0; ; tries++) { assert.ok(tries < 4, "Stufe 1 ist zu schaffen"); await page.click(tries ? "#solo-again" : "#level-go"); while (await turn(page)); if ((await way(page)).stage === 2) break; await until(() => page.locator("#solo-again").isVisible(), "Schlussbild"); }
        await wait(700); await shot(page, "level-feier"); await until(() => page.locator("#over").isVisible(), "Schlussbild"); await wait(400); await shot(page, "level-geschafft"); assert.match(await page.textContent("#over-text"), /Stufe 1 geschafft!/); assert.deepEqual(await way(page), {stage: 2, base: first.base, tries: 0, game: null}); assert.equal(await page.textContent("#solo-again"), "Weiter");
        await page.click("#solo-again"); await until(() => page.locator(".isle.bloom").count(), "Garten blüht"); await wait(900); await shot(page, "weg-bluete"); await until(async () => (await view()).sort().join() === "2,3,4", "Der Weg rückt weiter"); assert.equal(await page.textContent("#rank b"), "2"); await until(() => page.locator("#level-go").isVisible(), "nächstes Level", 40000); await wait(300); await shot(page, "weg-danach");
        assert.ok(JSON.stringify(await way(page)).length < 80, "Geschaffte Level brauchen keinen Speicher");
      }));
      await step("Neu laden im Level, Tropfen leer, neuer Versuch", () => run("Versuch", async page => {
        await start(page, 5); await turn(page); const s = await calm(page, level); assert.equal(s.count + (s.score > 0), s.count + 1); await page.reload(); await until(() => page.locator("#solo-go").isEnabled(), "Wörter geladen"); assert.match(await page.textContent("#solo-note"), /Stufe 5/); await page.click("#solo-go"); await page.click("#level-go", {timeout: 40000}); assert.deepEqual((await calm(page, level)).cells, s.cells);
        const edit = async change => { await page.click("#menu"); await wait(450); const w = await way(page); change(w.game, w); await store(page, "wortregen-weg", w); await page.reload(); await until(() => page.locator("#solo-go").isEnabled(), "Wörter geladen"); await page.click("#solo-go"); await page.click("#level-go", {timeout: 40000}); return calm(page, level); };
        /* Keine Tropfen mehr, aber noch ein Extra: Ziehen geht nicht, Zünden schon. Danach ist Schluss. */
        const last = await edit(g => { g.fuel = 0; g.hay = []; g.cells = g.cells.map(l => /[*^!%]/.test(l) ? "E" : l); g.cells[g.cells.findIndex(l => /[A-ZÄÖÜ]/.test(l))] = "*"; g.goals = [{type: "boom", need: 90, have: 0}]; }), size = Math.sqrt(last.cells.length); assert.match(await page.textContent("#info"), /Zünde noch dein Extra/);
        const w = choices(last)[0]; await pull(page, w, size); await wait(200); assert.equal((await level(page)).count, last.count); await page.mouse.click(...await spot(page, last.cells.indexOf("*"), size)); await until(() => page.locator("#over").isVisible(), "Schlussbild"); await wait(400); await shot(page, "level-verloren");
        const t = await page.textContent("#over-text"); assert.match(t, /Keine Tropfen mehr\s+Es fehlt noch: 89 Extras/); assert.doesNotMatch(t, /leichter|einfacher|Versuch/); assert.deepEqual([(await way(page)).tries, (await way(page)).stage], [1, 5]); assert.equal(await page.textContent("#solo-again"), "Noch einmal");
        const asPlanned = (g, tries) => { const p = softer(makeStage(words, 777, g.stage), tries), R = rulesOf(g); assert.deepEqual(g.goals.map(({type, what, need}) => ({type, what, need})), p.goals.map(({type, what, need}) => ({type, what, need}))); assert.equal(g.fuel, p.fuel); assert.ok(g.cells.filter(R.isExtra).length >= (p.gifts || 0)); };
        await page.click("#solo-again"); asPlanned(await calm(page, level), 1); for (const [stage, tries] of [[5, 0], [5, 3], [6, 3], [10, 0], [10, 6]]) { await start(page, stage, {tries}); asPlanned(await calm(page, level), tries); }
        /* Aufgeben zählt ab der Hälfte der Tropfen als verloren, vorher nicht */
        for (const [count, tries] of [[2, 6], [8, 7]]) { await edit(g => { g.count = count; }); await page.click("#new"); await until(async () => (await level(page)).count === 0, "neu begonnen"); assert.equal((await way(page)).tries, tries); }
      }));
      await step("Schwere Level auf dem Weg, nichts verrät die Hilfe, alles passt auf kleine Bildschirme", () => run("Schwer", async page => {
        for (const [stage, tries, w, h] of [[4, 0, 390, 745], [8, 2, 375, 667], [10, 4, 320, 568], [22, 0, 430, 932], [30, 3, 320, 568]]) {
          await page.setViewportSize({width: w, height: h}); await page.goto(app); await store(page, "wortregen-weg", {stage, base: 777, tries, game: null}); await page.reload(); await until(() => page.locator("#solo-go").isEnabled(), "Wörter geladen"); await page.click("#solo-go"); await until(async () => await page.locator(".stop .tell .mini").count() === 4, "Level sind gebaut", 60000); await wait(350); await shot(page, `weg-${stage}-${w}`);
          const cards = await page.evaluate(() => { const r = document.querySelector("#road").getBoundingClientRect(); return [...document.querySelectorAll(".stop")].slice(0, 3).map(e => { const b = e.querySelector(".tell").getBoundingClientRect(), k = e.querySelector(".tell strong"); return [+e.dataset.stage, k.className, e.querySelectorAll(".storm").length, e.querySelector(".tell").textContent, b.left >= 0 && b.right <= innerWidth && b.top >= r.top - 6 && b.bottom <= r.bottom + 6, [...e.querySelectorAll(".chips>span")].every(c => c.getBoundingClientRect().right <= innerWidth)]; }); });
          for (const [s, kind, storms, text, inside, chips] of cards) { assert.equal(kind, s % 10 === 0 ? "hard2" : s % 5 === 0 ? "hard1" : ""); assert.equal(storms, s % 10 === 0 ? 2 : s % 5 === 0 ? 1 : 0); assert.doesNotMatch(text, /Versuch|leichter|einfacher|Extra|Hilfe/); assert.ok(inside && chips, `Karte ${s} passt auf ${w}×${h}`); }
          await page.click("#level-go"); await calm(page, level); assert.ok(await fits(page), `Feld passt auf ${w}×${h}`); await shot(page, `level-${stage}-${w}`);
          const over = await page.evaluate(() => { const b = document.querySelector("#board").getBoundingClientRect(), i = document.querySelector("#info").getBoundingClientRect(), g = document.querySelector("#goals").getBoundingClientRect(); return [i.bottom - b.top, g.bottom - i.top]; }); assert.ok(over[0] <= 2 && over[1] <= 6, `Text überdeckt nichts auf ${w}×${h}: ${over}`);
        }
      }));
      await step("Reduzierte Bewegung: Level gewinnen und weiterziehen", () => run("ruhig", async page => {
        await start(page, 1); for (let i = 0; i < 40 && await turn(page); i++) assert.equal(await page.locator(".cheer,.arch,.flying,.plus").count(), 0); if ((await way(page)).stage === 1) return console.log("    verloren, Weiterziehen übersprungen");
        await until(() => page.locator("#over").isVisible(), "Schlussbild"); await page.click("#solo-again"); await until(() => page.locator("#level-go").isVisible(), "nächstes Level", 40000); assert.equal(await page.textContent("#rank b"), "2"); assert.equal(await paints(page), 0);
      }, {reducedMotion: "reduce"}));
      await step("Alle Aufgaben und Hindernisse im Spiel", async () => {
        const work = [2, 3, 4, 5, 6, 7, 8, 9, 15, 12, 18, 25, 30, 37], met = new Set(), deadline = Date.now() + 200000;
        await Promise.all([1, 2, 3].map(n => run(`Level ${n}`, async page => { for (let stage; (stage = work.shift());) { await start(page, stage); const s = await calm(page, level); s.goals.forEach(g => met.add(g.type)); s.cells.forEach(l => met.add(l)); await shot(page, `level-${stage}`); for (let i = 0; i < 9 && Date.now() < deadline; i++) { if (i === 1) { const g = await calm(page, level).catch(() => null); if (!g) break; } if (!await level(page) || !await turn(page)) break; } if (Date.now() > deadline) break; } }, n === 2 ? {colorScheme: "dark"} : {})));
        for (const type of ["letter", "block", "start", "seed", "boom", "long", "ladder", "weed", "&", "#", "1", " "]) assert.ok(met.has(type), `${type} kam nicht vor`);
      });
    }
    if (!part || part === "zusammen") {
      const names = ["Anna", "Ben", "Cleo"], [host, ben, cleo] = await Promise.all(names.map((n, i) => device(i === 1 ? {colorScheme: "dark"} : i === 2 ? {viewport: {width: 320, height: 568}} : {}, n))), all = [host, ben, cleo];
      await step("Lobby: eröffnen, beitreten, zulassen", async () => {
        for (const [i, p] of all.entries()) { await p.goto(app); await p.click("#multi-go"); await wait(400); if (!i) await shot(p, "rolle"); await p.click(i ? "#be-guest" : "#be-host"); await wait(400); await p.fill("#name", names[i]); await p.locator("#join .pets input").nth(i).evaluate(e => e.click()); }
        await until(() => host.locator("#create").isEnabled(), "Wörter geladen"); await host.click("#create"); await until(async () => (await host.textContent("#lobby-title")) === "Dein Rennen", "Lobby offen"); const code = (await host.textContent("#lobby-code")).trim(); assert.match(code, /^\d{4}$/);
        for (const p of [ben, cleo]) { await p.fill("#code", code); await p.click("#enter"); await host.locator("#requests button", {hasText: "Zulassen"}).click({timeout: 15000}); await until(async () => (await p.textContent("#lobby-title")) === "Du bist dabei!", "zugelassen"); }
        await host.locator('#options [name="goal"][value="200"]').evaluate(i => i.click()); await until(async () => /bis 200 Punkte/.test(await ben.textContent("#summary")), "Einstellungen kommen an"); await shot(host, "lobby"); await shot(cleo, "lobby-klein");
      });
      await step("Rennen: gleiches Startfeld, Punkte bei allen", async () => {
        await host.click("#start-race"); await wait(1500); await shot(host, "countdown"); const start = await Promise.all(all.map(p => calm(p, field))); assert.deepEqual(start[0].cells, start[1].cells); assert.deepEqual(start[0].cells, start[2].cells); assert.equal(start[0].goals, undefined);
        await move(ben, field, p => -p.length); const s = await calm(ben, field); for (const p of all) await until(async () => (await p.textContent('.lane[data-id="1"] b')) === String(Math.floor(s.score)), "Punkte von Ben"); for (const [p, n] of [[host, "rennen"], [ben, "rennen-dunkel"], [cleo, "rennen-klein"]]) { await shot(p, n); assert.ok(await fits(p), `${n}: Feld passt ins Bild`); assert.ok(!await p.locator("#tank").isVisible() && !await p.locator("#goals").isVisible()); }
      });
      await step("Neu laden mitten im Rennen", async () => { const s = await calm(ben, field); await ben.reload(); await until(() => ben.locator("#resume-go").isEnabled(), "Wörter geladen"); await ben.click("#resume-go"); await until(() => ben.locator("#game").isVisible(), "zurück im Rennen"); const again = await calm(ben, field); assert.deepEqual([again.cells, again.score], [s.cells, s.score]); });
      await step("Der Vermittlungsserver fällt aus, das Rennen läuft weiter", async () => { reachable = false; const s = await move(cleo, field, p => -p.length); await until(async () => (await field(cleo)).score > s.score, "Wort von Cleo"); const n = await calm(cleo, field); await until(async () => (await host.textContent('.lane[data-id="2"] b')) === String(Math.floor(n.score)), "Punkte von Cleo"); reachable = true; });
      await step("Rennen bis zum Ergebnis, danach zurück in die Lobby", async () => {
        let end = false; const run = async p => { while (!end && !await p.locator("#result").isVisible() && !await p.locator("#over").isVisible()) await move(p, field).catch(() => wait(300)); }; const watch = until(() => host.locator("#result").isVisible(), "Ergebnis", 280000).finally(() => { end = true; }); await Promise.all([watch, ...all.map(run)]); await wait(2600);
        const titles = await Promise.all(all.map(p => p.textContent("#result-title"))); assert.equal(titles.filter(t => t === "Du hast gewonnen!").length, 1); await shot(host, "ergebnis"); await shot(cleo, "ergebnis-klein"); await host.click("#again"); await until(() => ben.locator("#lobby").isVisible(), "Lobby"); ben.on("dialog", d => d.accept()); await ben.click("#leave-lobby"); await until(async () => (await host.locator(".stall.full").count()) === 2, "Ben ist weg");
      });
      for (const p of all) await p.context().close();
      await step("Erster Start: Aussehen wählen", async () => { const p = await device({}, "neu"); await p.addInitScript(() => { if (!sessionStorage.ran) { sessionStorage.ran = 1; localStorage.clear(); } }); await p.goto(app); await until(() => p.locator("#setup").isVisible(), "Einrichten"); await wait(600); await shot(p, "einrichten"); await p.click("#setup-next"); await wait(500); await p.click("#setup-next"); await until(() => p.locator("#home").isVisible(), "Startseite"); await p.context().close(); });
      await step("Als Standardapp im HTML-Öffner", async () => {
        const p = await device({}, "Öffner"); await p.goto(url); await p.click("#first-standard"); await p.locator(".standard", {hasText: "Wortregen"}).click(); await p.locator(".app", {hasText: "Wortregen"}).click(); const frame = p.frameLocator("#frame iframe").frameLocator("iframe"); await until(async () => await frame.locator("#setup").isVisible() || await frame.locator("#home").isVisible(), "App offen"); if (await frame.locator("#setup").isVisible()) { await wait(500); await frame.locator("#setup-next").click(); await wait(500); await frame.locator("#setup-next").click(); }
        await frame.locator("#solo-go").click({timeout: 15000}); await frame.locator("#level-go").click({timeout: 40000}); await wait(1500); assert.ok(await frame.locator("#field .tile").count() > 40); const sky = await frame.locator("body").evaluate(e => getComputedStyle(e).backgroundColor); await until(() => p.evaluate(c => getComputedStyle(document.body).backgroundColor === c, sky), "Leiste bei der Uhrzeit hat die Farbe des Himmels"); await shot(p, "oeffner");
        const v = html.match(/VERSION = (\d+)/)[1], index = fs.readFileSync(path.join(root, "index.html"), "utf8"); assert.equal(index.match(/file: "Wortregen\.html".*?version: (\d+)/)[1], v, "Fassung in beiden Dateien gleich"); await p.context().close();
      });
    }
    console.log("Alles bestanden");
  } catch (e) { console.error(e, problems); process.exitCode = 1; }
  await browser.close(); server.close();
})();
