/* Sternreise im echten Browser prüfen: node tests/steinrennen.browser.js [Ordner für Bilder] [allein|extras|gesten|weg|zusammen]
   Ohne den zweiten Wert läuft alles nacheinander.
   Braucht Playwright mit Chromium. Der Vermittlungsserver wird nachgebaut, die Verbindung zwischen den Geräten ist echt. */
const {chromium} = require("playwright"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), {packOf, rulesOf, versionOf, serve, read: source} = require("./laden.js");
const shots = process.argv[2], part = process.argv[3];
const {createRules, makeStage, softer, partsIn, isPuzzle} = rulesOf("sternreise", "createRules, makeStage, softer, partsIn, isPuzzle"), KNOWN = {list: ["swap", "energy", "gift", "block", "slime", "pod", "dust", "frost", "core", "warp", "prism", "magma", "imp", "riddle"]};
const {T} = packOf(["gemeinsam/sprache/*.js", "sternreise/sprache/*.js"], "de"), wait = ms => new Promise(done => setTimeout(done, ms));
async function until(test, what, ms = 15000) { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) { const v = await test(); if (v) return v; } throw new Error(`Zeit abgelaufen: ${what}`); }

(async () => {
  const {server, asked, url} = await serve();
  const browser = await chromium.launch({args: ["--disable-features=WebRtcHideLocalIpsWithMdns"]}), problems = [], clients = new Map(); let reachable = true;
  async function device(more = {}, name = "") {
    const context = await browser.newContext({viewport: {width: 390, height: 745}, hasTouch: true, ...more}), page = await context.newPage();
    page.on("pageerror", e => problems.push(`${name} ${e.message}`)); page.on("console", m => { if (m.type() === "error" && !/favicon|WebSocket|Blocked autofocusing/.test(m.text())) problems.push(`${name} ${m.text()}`); });
    await context.routeWebSocket(/peerjs/, ws => { // Verhält sich wie der PeerJS-Server
      const id = new URL(ws.url()).searchParams.get("id"), send = m => ws.send(JSON.stringify(m)); if (!reachable) return ws.close();
      if (clients.has(id)) return send({type: "ID-TAKEN"});
      clients.set(id, send); ws.onClose(() => clients.delete(id)); setTimeout(() => send({type: "OPEN"}), 20);
      ws.onMessage(t => { const m = JSON.parse(t); if (m.type === "HEARTBEAT") return; const to = clients.get(m.dst); if (to) to({...m, src: id}); else send({type: "EXPIRE", src: m.dst}); });
    });
    return page;
  }
  const shot = async (page, name) => { if (shots) await page.screenshot({path: path.join(shots, `${name}.png`)}); };
  const read = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key), solo = page => read(page, "steinrennen"), field = async page => (await read(page, "steinrennen-feld"))?.state;
  /* Liest das Feld, das man sieht, aus den Steinen selbst */
  const seen = page => page.evaluate(() => { const s = +getComputedStyle(document.querySelector("#board")).getPropertyValue("--s"), out = []; for (const t of document.querySelectorAll("#field>.tile")) { if (t.getAnimations().length) return null; const c = +t.style.getPropertyValue("--c"), r = +t.style.getPropertyValue("--r"); if (r < 0 || r >= s || out[r * s + c]) return null; out[r * s + c] = t.classList.contains("extra") ? "extra" : t.classList[1]; } return out.length === s * s ? out : null; });
  const calm = async (page, get) => until(async () => { const [a, b] = [await seen(page), await get(page)]; await wait(140); const c = await seen(page); return a && c && a.join() === c.join() && b && a.every((k, i) => k === (/[a-g]/.test(b.cells[i]) ? b.cells[i] : "extra")) && b; }, "Feld kommt zur Ruhe und stimmt mit dem Spielstand überein", 30000);
  const spot = async (page, cell, size) => { const b = await page.locator("#field").boundingBox(); return [b.x + (cell % size + .5) * b.width / size, b.y + (Math.floor(cell / size) + .5) * b.height / size]; };
  async function swipe(page, a, b, size) { const [p, q] = [await spot(page, a, size), await spot(page, b, size)]; await page.mouse.move(...p); await page.mouse.down(); await page.mouse.move((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, {steps: 2}); await page.mouse.move(...q); await page.mouse.up(); }
  const rulesOf = s => createRules(Math.sqrt(s.cells.length), s.level);
  async function best(page, get) { const s = await calm(page, get), R = rulesOf(s), o = R.options(s.cells).reduce((a, b) => (b.size || 9) > (a.size || 9) ? b : a); await swipe(page, o.a, o.b, R.SIZE); return s; }
  const put = async (page, cells, more = {}) => { await page.evaluate(([c, m]) => { const s = JSON.parse(localStorage.getItem("steinrennen")); localStorage.setItem("steinrennen", JSON.stringify({...s, ...m, cells: c})); }, [cells, more]); };
  const free = async page => { if (!await page.locator("#path").isVisible()) { await page.click("#solo-go"); await wait(450); } await page.click("#free-go"); };
  const step = async (name, run) => { const t = Date.now(); await run(); assert.deepEqual(problems, [], name); console.log(`ok  ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };

  try {
    if (!part || part === "allein") {
    const page = await device({}, "allein");
    await step("Startseite und Einzelspiel", async () => {
      await page.goto(`${url}sternreise/`); await wait(700); await shot(page, "start"); await free(page); const s = await calm(page, solo); assert.equal(s.count, 0); await shot(page, "allein");
    });
    await step("Wischen, Antippen und ungültiger Tausch", async () => {
      let s = await best(page, solo), next = await calm(page, solo); assert.equal(next.count, 1); assert.ok(next.score > 0); await until(async () => await page.textContent("#score") === next.score.toLocaleString("de-DE"), "Punkte zählen hoch");
      const R = rulesOf(next), o = R.options(next.cells).find(x => x.size); await page.mouse.click(...await spot(page, o.a, 8)); assert.equal(await page.locator(".tile.on").count(), 1); await page.mouse.click(...await spot(page, o.b, 8));
      s = await until(async () => { const n = await solo(page); return n.count === 2 && n; }, "zweiter Zug"); s = await calm(page, solo);
      const can = new Set(R.options(s.cells).map(x => `${x.a} ${x.b}`)), bad = [...Array(62).keys()].find(c => c % 8 < 7 && !can.has(`${c} ${c + 1}`)); await swipe(page, bad, bad + 1, 8); await wait(500); assert.deepEqual((await calm(page, solo)).cells, s.cells); assert.equal((await solo(page)).count, 2);
    });
    await step("Ein Zug während der Animation wartet und wird danach gespielt", async () => {
      const s = await calm(page, solo), R = rulesOf(s), all = R.options(s.cells); let pair = null;
      for (const x of all) { const n = structuredClone(s), r = R.play(n, x.a, x.b); if (r.chain !== 1) continue; const next = R.options(n.cells), y = next.find(y => y.size && [y.a, y.b].every(c => r.steps[0].moves.some(m => m.from === c && m.to === c && c !== x.a && c !== x.b))); if (y) { pair = [x, y]; break; } }
      if (!pair) return console.log("    kein passendes Feld, übersprungen");
      await swipe(page, pair[0].a, pair[0].b, 8); await swipe(page, pair[1].a, pair[1].b, 8); await until(async () => (await solo(page)).count === s.count + 2, "wartender Zug"); await calm(page, solo);
    });
    await step("Ziel erreicht, Rekord und neues Spiel", async () => {
      await page.click("#menu"); await wait(450); await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("steinrennen")); localStorage.setItem("steinrennen", JSON.stringify({...s, goal: 800, score: 799, count: 40})); }); await free(page); await best(page, solo);
      await until(() => page.locator("#over").isVisible(), "Schlussbild"); assert.match(await page.textContent("#over-text"), /Geschafft! .* mit 41 Zügen/); await shot(page, "geschafft"); assert.equal(await page.textContent("#few"), "41 Züge");
      await page.click("#solo-again"); assert.equal((await calm(page, solo)).count, 0); await page.reload(); assert.match(await page.textContent("#solo-note"), /Weg hinauf/);
    });
    const bag = page => read(page, "steinrennen-beutel"), base = Array.from({length: 64}, (_, i) => "def"[((i >> 3) + i % 8) % 3]);
    /* Neu laden mit einem bestimmten Feld und Beutel */
    const lay = async (cells, more = {}, purse) => { await page.evaluate(([c, m, b]) => { const s = JSON.parse(localStorage.getItem("steinrennen")); for (const k of ["bought", "gold", "long", "hue"]) delete s[k]; localStorage.setItem("steinrennen", JSON.stringify({...s, ...m, cells: c})); if (b) localStorage.setItem("steinrennen-beutel", JSON.stringify(b)); }, [cells, more, purse]); await page.reload(); await free(page); return calm(page, solo); };
    await step("Im freien Spiel je 200 Punkte eine Goldmünze, im Shop gegen Extras getauscht", async () => {
      await free(page); await calm(page, solo); const cells = [...base]; cells[27] = "@"; const old = await lay(cells, {goal: 100000, score: 0, count: 0, hay: []}, {coins: 14, rest: 55, free: 199, items: {}}); assert.equal(await page.textContent("#coins b"), "14"); await page.mouse.click(...await spot(page, 27, 8)); await until(async () => (await solo(page)).count === 1, "Regenbogen zündet");
      const s = await solo(page), b = await bag(page), all = 199 + s.score - old.score; assert.equal(b.coins, 14 + Math.floor(all / 200)); assert.equal(b.free, all % 200); assert.equal(b.rest, 55, "Der Rest aus Leveln und Rennen bleibt liegen"); assert.equal(s.gold, b.coins - 14); await wait(700); await shot(page, "muenze-fliegt"); await calm(page, solo); await until(async () => await page.textContent("#coins b") === String(b.coins), "Münzen kommen an");
      await until(async () => await page.textContent("#longest b") === String(s.long || "–"), "Längste Reihe"); await page.click('#items [data-kind="*"]'); await wait(400); assert.ok(await page.locator("#shop").isVisible(), "Ohne Vorrat öffnet sich der Shop"); await shot(page, "shop");
      const price = await page.locator("#goods button").evaluateAll(l => l.map(b => [+b.textContent, b.disabled])); assert.deepEqual(price.map(p => p[0]), [5, 10, 10, 15, 20, 25]); for (const [p, off] of price) assert.equal(off, p > b.coins);
      await page.locator("#goods .wanted button").click(); await until(async () => (await bag(page)).items["*"] === 1, "gekauft"); assert.equal((await bag(page)).coins, b.coins - 15); assert.equal(await page.textContent("#shop [data-coins]"), String(b.coins - 15)); await wait(400); await page.click("#shop [data-close]"); await wait(400); assert.equal(await page.textContent('#items [data-kind="*"] b'), "1");
    });
    await step("Extra einsetzen: Der Stein verschwindet ohne Punkte, kein Zug", async () => {
      const cells = [...base]; cells[20] = "x"; let s = await lay(cells, {goal: 100000, score: 50, count: 3, hay: [35]}, {coins: 3, rest: 0, items: {"*": 1, "|": 2}});
      await page.click('#items [data-kind="*"]'); assert.equal(await page.getAttribute('#items [data-kind="*"]', "aria-pressed"), "true"); await shot(page, "einsetzen"); await page.mouse.click(...await spot(page, 20, 8)); await wait(200); assert.equal((await solo(page)).cells[20], "x", "Auf ein Extra geht es nicht"); assert.equal((await bag(page)).items["*"], 1);
      await page.mouse.click(...await spot(page, 35, 8)); await wait(250); await shot(page, "einsetzen-flug"); s = await calm(page, solo); assert.equal(s.cells[35], "*"); assert.deepEqual([s.score, s.count, s.bought, s.hay.length], [50, 3, 1, 0]); assert.equal((await bag(page)).items["*"], 0); assert.equal((await bag(page)).coins, 3); assert.equal(await page.getAttribute('#items [data-kind="*"]', "aria-pressed"), "false");
      const rocket = '#items [data-kind="|"]'; for (const [on, turned] of [["true", false], ["true", true], ["false", false]]) { await page.click(rocket); assert.equal(await page.getAttribute(rocket, "aria-pressed"), on); assert.equal(await page.locator(`${rocket}.lying`).count() === 1, turned); }
      await page.click(rocket); await page.click(rocket); await page.mouse.click(...await spot(page, 0, 8)); s = await calm(page, solo); assert.equal(s.cells[0], "-"); assert.equal((await bag(page)).items["|"], 1); await page.reload(); await free(page); assert.equal((await calm(page, solo)).cells[0], "-");
    });
    await step("Am Ende zünden alle übrigen Extras und die Münzen zählen hoch", async () => {
      const cells = [...base]; cells[63] = "|"; cells[0] = "x"; cells[34] = "*"; cells[13] = "$"; await lay(cells, {goal: 800, score: 798, count: 20, hay: []}, {coins: 0, rest: 0, free: 170, items: {"|": 1}}); const few = await page.locator("#few").textContent(); await page.click('#items [data-kind="|"]'); await page.mouse.click(...await spot(page, 40, 8)); await calm(page, solo);
      await page.mouse.click(...await spot(page, 63, 8)); await until(async () => (await solo(page)).count === 21, "Zug"); const s = await solo(page); assert.ok(!s.cells.some(rulesOf(s).isExtra)); assert.ok(s.score > 820); await until(async () => /Finale/.test(await page.textContent("#board")), "Finale", 6000); await wait(250); await shot(page, "finale-1"); await wait(700); await shot(page, "finale-2"); await wait(400); await shot(page, "finale-3");
      await until(() => page.locator("#over").isVisible(), "Schlussbild"); assert.match(await page.textContent("#over-text"), /zählt es nicht als Rekord/); assert.equal(await page.locator("#few").textContent(), few); await until(async () => await page.textContent("#earned") === `+${s.gold}`, "Münzen zählen hoch"); await wait(300); await shot(page, "geschafft-muenzen"); assert.equal(await page.textContent("#score"), s.score.toLocaleString("de-DE")); assert.equal(+await page.textContent("#coins b"), s.gold);
      await page.click("#menu"); await wait(450); await page.evaluate(() => localStorage.removeItem("steinrennen-beutel")); await page.reload();
    });
    await step("Töne: an, bis man sie ausschaltet", async () => {
      await page.evaluate(() => { window.played = 0; const start = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { window.played++; return start.apply(this, a); }; }); await free(page); await best(page, solo); await until(() => page.evaluate(() => window.played > 3), "Töne"); await calm(page, solo);
      await page.click("#menu"); await wait(450); await page.click("#path [data-looks]"); await wait(400); await page.locator('[name="sounds"][value="aus"]').evaluate(i => i.click()); assert.equal(await page.evaluate(() => localStorage.getItem("steinrennen-toene")), "aus"); await page.click("#looks [data-close]"); await wait(400); await free(page); await calm(page, solo); await page.evaluate(() => { window.played = 0; }); await best(page, solo); await calm(page, solo); assert.equal(await page.evaluate(() => window.played), 0); await page.click("#menu"); await wait(450); await page.evaluate(() => localStorage.removeItem("steinrennen-toene")); await page.reload();
    });
    await step("Spielstand der früheren Fassung geht weiter", async () => {
      await free(page); await calm(page, solo); await page.click("#menu"); await wait(450); const R = createRules(8, "mittel"), cells = Array.from({length: 64}, (_, i) => "def"[((i >> 3) + i % 8) % 3]); for (const c of [0, 1, 8, 9]) cells[c] = "a"; // Früher durfte ein Quadrat liegen bleiben
      await put(page, cells, {score: 321, goal: 1000, count: 9, hay: [5], forms: undefined, wild: undefined}); await page.reload(); await free(page); const s = await calm(page, solo); assert.deepEqual([s.goal, s.score, s.wild], [800, 257, true], "Ziel und Punkte wachsen mit"); assert.ok(R.valid(s)); await page.click("#menu"); await wait(450); await page.evaluate(() => localStorage.removeItem("steinrennen")); await page.reload();
    });
    await step("Einstellungen, Darstellung und Regeln", async () => {
      await free(page); await calm(page, solo); await page.click("#settings-open"); await wait(400); await shot(page, "einstellungen"); await page.locator('[name="solo-size"][value="6"]').evaluate(i => i.click()); await page.locator('[name="solo-level"][value="schwer"]').evaluate(i => i.click()); await page.click("#settings [data-close]"); await wait(400);
      const s = await until(async () => { const x = await solo(page); return x.cells.length === 36 && x; }, "neues Feld"); assert.equal(s.level, "schwer"); await calm(page, solo); await shot(page, "schwer-6");
      await page.click("#help"); await wait(400); assert.equal(await page.locator("#gifts .gift").count(), 6); await page.locator("#gifts").scrollIntoViewIfNeeded(); await shot(page, "regeln"); await page.click("#rules [data-close]"); await wait(400);
      await page.click("#menu"); await wait(450); await page.click("#path [data-looks]"); await wait(400); await shot(page, "darstellung"); await page.locator('[name="look"][value="mono"]').evaluate(i => i.click()); await page.click("#looks [data-close]"); await wait(400); await free(page); await calm(page, solo); await shot(page, "monochrom");
    });
    await step("Hilfe wackelt, Mischen geht von selbst", async () => {
      await page.click("#settings-open"); await page.locator('[name="solo-wait"][value="5"]').evaluate(i => i.click()); await page.locator('[name="solo-size"][value="8"]').evaluate(i => i.click()); await page.locator('[name="solo-level"][value="mittel"]').evaluate(i => i.click()); await page.click("#settings [data-close]"); await calm(page, solo);
      await until(() => page.evaluate(() => document.querySelectorAll("#field .tile i").length === 64 && [...document.querySelectorAll("#field .tile i")].filter(i => i.getAnimations().some(a => a.playState === "running")).length >= 3), "Tipp", 9000);
      assert.deepEqual(await page.evaluate(() => { const a = [...document.querySelectorAll("#field .tile i")].flatMap(i => i.getAnimations())[0].effect.getTiming(); return [a.iterations, a.duration <= 700]; }), [3, true]);
      const rest = async on => until(() => page.evaluate(on => [...document.querySelectorAll("#field .tile i")].some(i => i.getAnimations().some(a => a.playState === "running")) === on, on), on ? "nächster Tipp" : "Ruhe", 9000); await rest(false); const t = Date.now(); await rest(true); assert.ok(Date.now() - t > 4300, `Ruhe nur ${Date.now() - t} ms`);
      await page.click("#menu"); await wait(450); const R = createRules(8, "mittel"), stuck = Array.from({length: 64}, (_, i) => "abcdef"[(i % 8 + 2 * (i >> 3)) % 6]); assert.ok(!R.matches(stuck).length && !R.options(stuck).length);
      await put(page, stuck, {hay: []}); await free(page); await until(async () => (await solo(page)).cells.join() !== stuck.join(), "Mischen"); assert.ok(!R.stuck(await calm(page, solo)));
    });
    await step("Teilchen: bunt, räumen sich auf, bei reduzierter Bewegung keine", async () => {
      const colors = p => p.evaluate(() => { const c = document.querySelector("#glitter"), d = c.width ? c.getContext("2d").getImageData(0, 0, c.width, c.height).data : [], found = new Set(); for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) found.add(`${d[i] >> 6}${d[i + 1] >> 6}${d[i + 2] >> 6}`); return found.size; });
      await page.evaluate(() => document.querySelector('[name="look"][value="galaxie"]').click());
      await best(page, solo); await until(async () => await colors(page) >= 8, "bunte Teilchen", 1500); await calm(page, solo); await until(async () => await colors(page) === 0, "leere Zeichenfläche", 4000);
      const still = await device({reducedMotion: "reduce"}, "ruhig"); await still.goto(`${url}sternreise/`); await free(still); await best(still, solo); for (let i = 0; i < 6; i++) { assert.equal(await colors(still), 0); await wait(50); } await still.context().close();
    });
    await page.context().close();
    }
    if (!part || part === "extras") await step("Alle Extras und Kombinationen", async () => {
      const R = createRules(8, "mittel"), base = Array.from({length: 64}, (_, i) => "def"[((i >> 3) + i % 8) % 3]), names = {"|": "spalte", "-": "reihe", "*": "bombe", "@": "regenbogen", "%": "komet", x: "laser", "$": "nova", f: "farbe"};
      const work = [..."|-*@%x$"].map(x => [x]).concat([..."-*@%x$f"].map(y => ["@", y]), [..."-*%x$"].map(y => ["%", y]), [["-", "|"], ["-", "*"], ["*", "*"], ["x", "x"], ["x", "-"], ["x", "*"], ["$", "$"], ["$", "-"], ["$", "*"], ["$", "x"]]);
      let most = 0; await Promise.all([1, 2, 3].map(async n => { // Drei Geräte teilen sich die Arbeit
        const page = await device({}, `extras ${n}`); await page.goto(`${url}sternreise/`); await free(page); await calm(page, solo);
        /* Jede Ebene kostet Bildspeicher. Zu viele auf einmal, und ein iPhone beendet das Spiel. Gemessen wird in Bildschirmgrößen. */
        const cdp = await page.context().newCDPSession(page); let layers = 0; cdp.on("LayerTree.layerTreeDidChange", e => { layers = Math.max(layers, (e.layers || []).filter(l => l.drawsContent).reduce((n, l) => n + l.width * l.height, 0) / (390 * 745)); }); await cdp.send("DOM.enable"); await cdp.send("LayerTree.enable");
        for (let pair; (pair = work.shift());) {
          const [x, y] = pair, cells = [...base]; cells[27] = x; if (y && y !== "f") cells[28] = y; // Auf 28 liegt schon ein f
          await page.click("#menu"); await wait(450); await put(page, cells, {goal: 100000, score: 0, count: 5, hay: [0, 60]}); await free(page); await calm(page, solo);
          if (y) await swipe(page, 27, 28, 8); else await page.mouse.click(...await spot(page, 27, 8));
          await until(async () => (await solo(page)).count === 6, `${x}${y || ""} zündet`); await wait(330); await shot(page, `extra-${names[x]}-${names[y] || "allein"}`); const s = await calm(page, solo); assert.ok(s.score > 0); assert.ok(R.valid(s));
          assert.equal(await page.locator("#field .effect").count(), 0, "Effekte sind aufgeräumt"); assert.ok(layers > 1 && layers < 30, `${x}${y || ""} belegt ${Math.round(layers)} Bildschirme`); most = Math.max(most, layers); layers = 0;
        }
        await page.context().close();
      })); console.log(`    höchstens ${Math.round(most)} Bildschirmgrößen Bildspeicher`);
    });
    if (!part || part === "gesten") await step("Wischen: Menüs nach unten zu, Ansichten nach rechts zurück", async () => {
      const page = await device({}, "gesten"), cdp = await page.context().newCDPSession(page); page.on("dialog", d => d.accept()); await page.addInitScript(() => { localStorage.setItem("steinrennen-eingerichtet", "1"); localStorage.setItem("steinrennen-beutel", JSON.stringify({coins: 7, rest: 0, items: {}})); });
      /* Ein echter Finger: von a nach b in ms, wahlweise mit einer Pause vor dem Loslassen */
      const touch = async (a, b, ms = 140, hold = 0) => { const send = (type, p) => cdp.send("Input.dispatchTouchEvent", {type, touchPoints: p ? [{x: p[0], y: p[1]}] : []}); await send("touchStart", a); const t = Date.now(); for (let k; (k = Math.min(1, (Date.now() - t) / ms)) < 1; await wait(12)) await send("touchMove", [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); await send("touchMove", b); if (hold) await wait(hold); await send("touchEnd"); return Date.now() - t; };
      const flick = async (a, b, id) => { for (let i = 0; i < 4 && await touch(a, b, 90) > 150 && await page.locator(`#${id}`).isVisible(); i++) await wait(400); }; // Ein kurzer Schwung. Ist der Rechner dafür gerade zu langsam, noch einmal
      const open = async (id, press) => { await press(); await until(() => page.locator(`#${id}[open]`).count(), `${id} geht auf`); await wait(380); }, gone = (id, how) => until(async () => !await page.locator(`#${id}`).isVisible(), `${id} schließt: ${how}`, 2500);
      await page.goto(`${url}sternreise/`); await page.click("#solo-go"); await until(() => page.locator("#level-go").isVisible(), "Weg", 40000); await wait(500);
      const tap = s => () => page.locator(s).first().click(), all = [["shop", tap("#path [data-shop]")], ["looks", tap("#path [data-looks]")], ["rules", tap("#path [data-rules]")]];
      const everywhere = async list => { for (const [id, press] of list) for (const at of [.03, .5, .9]) { await open(id, press); const b = await page.locator(`#${id}`).boundingBox(), x = b.x + b.width * .45, y = b.y + Math.max(16, b.height * at); await touch([x, y], [x + 8, Math.min(740, y + 230)]); await gone(id, `ab ${at}`); } }; await everywhere(all);
      /* Auch auf einem gesperrten Knopf. Kurz und langsam gezogen bleibt offen, kurzer Schwung schließt. */
      const [id, press] = all[0], point = async s => { const b = await page.locator(s).last().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; }; await open(id, press); let p = await point("#goods button:disabled"); await touch(p, [p[0], p[1] + 160]); await gone(id, "gesperrter Knopf");
      await open(id, press); p = await point("#shop .top"); await touch(p, [p[0], p[1] + 60], 200, 160); await wait(450); assert.ok(await page.locator("#shop").isVisible(), "Kurz gezogen und gehalten bleibt offen"); assert.equal(await page.locator("#shop").evaluate(d => d.style.transform), ""); await flick(p, [p[0], p[1] + 70], id); await gone(id, "Schwung"); assert.deepEqual((await read(page, "steinrennen-beutel")).items, {}, "Wischen kauft nichts");
      /* Zurück: Spiel → Weg → Start. Auf dem Feld, zu kurz oder schräg passiert nichts. */
      const isle = async (view, what) => { await until(() => page.locator(view).isVisible(), what); await wait(480); }; await page.click("#free-go"); await isle("#game", "Spiel"); await calm(page, solo); await everywhere([["settings", tap("#settings-open")], ["rules", tap("#help")], ["shop", tap("#coins")]]);
      const field = await page.locator("#board").boundingBox(), side = [60, 730]; await touch([field.x + 60, field.y + 60], [field.x + 280, field.y + 62]); await wait(400); assert.ok(await page.locator("#game").isVisible(), "Auf dem Feld geht nichts zurück"); await calm(page, solo);
      await touch(side, [120, 730], 250, 160); await wait(400); assert.ok(await page.locator("#game").isVisible(), "Zu kurz"); assert.equal(await page.evaluate(() => document.querySelector("#game").style.translate), "");
      await touch(side, [300, 726]); await isle("#path", "zurück auf den Weg"); assert.ok(!await page.locator("#game").isVisible()); assert.equal(await page.evaluate(() => scrollX), 0); await shot(page, "zurueck"); await touch([60, 500], [300, 505]); await isle("#home", "zurück zum Start"); assert.ok(!await page.locator("#path").isVisible());
      await touch([60, 600], [300, 600]); await wait(400); assert.ok(await page.locator("#solo-go").isVisible()); await page.click("#multi-go"); await wait(500); await page.click("#be-guest"); await wait(500); for (const s of ["#be-guest", "#solo-go"]) { await touch([60, 700], [300, 700]); await until(() => page.locator(s).isVisible(), `zurück bis ${s}`); await wait(480); } assert.ok(await page.evaluate(() => [...document.querySelectorAll("#home,#path,#game")].every(e => !e.style.translate && !e.inert)));
      const still = await device({reducedMotion: "reduce"}, "ruhig"); await still.goto(`${url}sternreise/`); await still.context().close(); await page.context().close();
    });
    if (!part || part === "weg") {
      const jobs = [], later = (...job) => jobs.push(job); // Jeder Schritt hat sein eigenes Gerät, deshalb laufen drei gleichzeitig
      /* Liest das Feld eines Levels aus den Steinen, die man sieht. Löcher und leere Felder sind null. */
      const way = page => read(page, "steinrennen-weg"), look = page => page.evaluate(() => { const s = +getComputedStyle(document.querySelector("#board")).getPropertyValue("--s"), out = Array(s * s).fill(null); for (const t of document.querySelectorAll("#field>.tile")) { if (t.getAnimations().length) return null; const c = +t.style.getPropertyValue("--c") + s * t.style.getPropertyValue("--r"); if (out[c]) return null; out[c] = t.kind; } return out; });
      const rest = (page, what) => until(async () => { const g = (await way(page)).game; if (!g) return page.locator("#over").isVisible(); const a = await look(page); return a && a.join() === g.cells.map(l => l === " " ? null : l).join() && !await page.locator("#field .effect, #game .flying").count() && g; }, what, 20000);
      /* Spielt einen Zug: den besten aus einer Vorausberechnung */
      async function move(page) {
        let s = await rest(page, "Level kommt zur Ruhe"); if (s === true) return false; const R = rulesOf(s); if (R.stuck(s) && !s.still) { await until(async () => !R.stuck((await way(page)).game), "Mischen"); s = await rest(page, "gemischt"); } assert.ok(R.valid(s)); await until(async () => await page.textContent("#score") === String(s.fuel), "Treibstoff"); assert.equal(await page.textContent("#goal"), !s.still ? " Treibstoff" : s.fuel > 1 ? " Züge" : " Zug"); assert.equal(await page.locator("#gates .star[data-c]").count(), s.dust?.length || 0, "Sternenstaub");
        assert.deepEqual(await page.locator("#goals b").allTextContents(), s.goals.map(g => g.have >= g.need ? "✓" : (g.need - g.have).toLocaleString("de-DE")));
        const value = o => { const n = structuredClone(s); if (o.b === undefined) R.tap(n, o.a); else R.play(n, o.a, o.b); return n.goals.reduce((x, g) => x + g.have / g.need, 0); }, all = [...R.options(s.cells), ...s.cells.flatMap((l, a) => R.isExtra(l) ? [{a}] : [])].map(o => ({...o, v: value(o)})).sort((x, y) => y.v - x.v)[0];
        if (all.b === undefined) await page.mouse.click(...await spot(page, all.a, R.SIZE)); else await swipe(page, all.a, all.b, R.SIZE);
        await until(async () => { const g = (await way(page)).game; return !g || g.count > s.count; }, "Zug zählt"); return true;
      }
      const start = async (page, stage, more = {}) => { await page.goto(`${url}sternreise/`); await page.evaluate(([w, k]) => { localStorage.setItem("steinrennen-weg", JSON.stringify(w)); localStorage.setItem("steinrennen-bekannt", JSON.stringify(k)); }, [{stage, base: 777, tries: 0, game: null, ...more}, KNOWN]); await page.reload(); await page.click("#solo-go"); await page.click("#level-go"); };
      const run = async (name, work, more = {}) => { const page = await device(more, name); await work(page); await page.context().close(); };
      later("Der Weg: drei Level, spielen, aufsteigen, weiterfliegen", () => run("Weg", async page => {
        await page.goto(`${url}sternreise/`); await page.click("#solo-go"); await until(async () => await page.locator(".stop .tell .mini").count() === 4, "Level sind gebaut"); await wait(300); await shot(page, "weg");
        const shown = () => page.evaluate(() => { const r = document.querySelector("#road").getBoundingClientRect(); return [...document.querySelectorAll(".stop .planet")].filter(p => { const b = p.getBoundingClientRect(); return b.top > r.top - 2 && b.bottom < r.bottom + 2; }).map(p => p.textContent); });
        assert.deepEqual((await shown()).sort(), ["1", "2", "3"]); const first = await way(page); assert.equal(first.stage, 1); assert.ok(Number.isInteger(first.base));
        for (let tries = 0; ; tries++) { assert.ok(tries < 4, "Stufe 1 ist zu schaffen"); if (tries) await page.click("#solo-again"); else { await page.click("#level-go"); await until(() => page.locator("#news[open]").count(), "Beim ersten Mal kommt eine Vorführung"); await page.click("#news-skip"); } while (await move(page)); if ((await way(page)).stage === 2) break; }
        await until(() => page.locator("#over").isVisible(), "Schlussbild"); await wait(500); await shot(page, "level-geschafft"); assert.match(await page.textContent("#over-text"), /Stufe 1 geschafft!/);
        const after = await way(page); assert.deepEqual(after, {stage: 2, base: first.base, tries: 0, game: null}); assert.equal(await page.textContent("#solo-again"), "Weiter");
        await page.click("#solo-again"); await wait(1100); await shot(page, "weg-flug"); await until(async () => (await shown()).sort().join() === "2,3,4", "Der Weg rückt weiter"); assert.equal(await page.textContent("#rank b"), "2"); await wait(900); await shot(page, "weg-2"); await until(() => page.locator("#level-go").isVisible(), "Los");
        assert.ok(JSON.stringify(await way(page)).length < 80, "Geschaffte Level brauchen keinen Speicher");
      }));
      later("Neu laden im Level, Treibstoff leer, neuer Versuch", () => run("Versuch", async page => {
        await start(page, 5); await move(page); const s = await rest(page, "erster Zug"); assert.equal(s.count, 1); await page.reload(); assert.match(await page.textContent("#solo-note"), /Stufe 5/); await page.click("#solo-go"); await page.click("#level-go"); assert.deepEqual((await rest(page, "nach dem Laden")).cells, s.cells);
        await page.click("#menu"); await wait(450); await page.evaluate(() => { const w = JSON.parse(localStorage.getItem("steinrennen-weg")); w.game.fuel = 1; w.game.hay = []; w.game.goals = [{type: "form", what: 5, need: 90, have: 0}]; localStorage.setItem("steinrennen-weg", JSON.stringify(w)); }); await page.reload(); await page.click("#solo-go"); await page.click("#level-go"); await move(page);
        await until(() => page.locator("#over").isVisible(), "Schlussbild"); await wait(400); await shot(page, "level-verloren"); { const t = await page.textContent("#over-text"); assert.match(t, /Der Treibstoff ist leer/); assert.doesNotMatch(t, /leichter|einfacher/); } let w = await way(page); assert.equal(w.stage, 5); assert.equal(w.tries, 1); assert.equal(w.game, null); await page.click("#solo-again"); await rest(page, "neuer Versuch");
        const extras = g => g.cells.filter(l => l && rulesOf(g).isExtra(l)).length, asPlanned = (g, tries) => { const p = softer(makeStage(777, g.stage), tries); assert.deepEqual(g.goals.map(({type, what, need}) => ({type, what, need})), p.goals.map(({type, what, need}) => ({type, what, need}))); assert.equal(extras(g), p.gifts || 0); assert.equal(g.tank, p.fuel); }; asPlanned((await way(page)).game, 1);
        for (const [stage, tries] of [[5, 0], [5, 3], [6, 3], [10, 0], [10, 6]]) { await start(page, stage, {tries}); asPlanned(await rest(page, "mit Hilfe"), tries); }
        /* Aufgeben zählt ab der Hälfte des Tanks als verloren, vorher nicht */
        page.on("dialog", d => d.accept()); for (const [count, tries] of [[2, 6], [8, 7]]) { await page.evaluate(n => { const w = JSON.parse(localStorage.getItem("steinrennen-weg")); w.game.count = n; localStorage.setItem("steinrennen-weg", JSON.stringify(w)); }, count); await page.reload(); await page.click("#solo-go"); await page.click("#level-go"); await rest(page, "geladen"); await page.click("#new"); await until(async () => (await way(page)).game?.count === 0, "neu begonnen"); const g = await rest(page, "neu ausgeteilt"); assert.equal((await way(page)).tries, tries); asPlanned(g, tries); }
      }));
      later("Leerer Tank: Die übrigen Extras zünden und können das Level noch retten", () => run("Rettung", async page => {
        await start(page, 1); const s = await rest(page, "ausgeteilt"), R = rulesOf(s), o = R.options(s.cells).filter(x => x.size)[0], free = s.cells.flatMap((c, i) => R.isStone(c) && i !== o.a && i !== o.b ? [i] : []);
        /* Drei Bomben bringen auf jedem Feld mindestens 42 Punkte, 40 gehen also immer */
        for (const [need, text] of [[1, /Stufe 1 geschafft!/], [9000, /Der Treibstoff ist leer/]]) {
          await start(page, 1); await rest(page, "ausgeteilt"); await page.click("#menu"); await wait(450); await page.evaluate(([need, bombs]) => { const w = JSON.parse(localStorage.getItem("steinrennen-weg")); w.game.fuel = 1; w.game.hay = []; w.game.goals = [{type: "score", need: need === 1 ? 40 : need, have: 0}]; for (const b of bombs) w.game.cells[b] = "*"; localStorage.setItem("steinrennen-weg", JSON.stringify(w)); }, [need, [free[2], free[free.length >> 1], free.at(-3)]]);
          await page.reload(); await page.click("#solo-go"); await page.click("#level-go"); const g = await rest(page, "geladen"); if (!g.goals) return; await page.mouse.click(...await spot(page, free[2], R.SIZE)); await until(async () => /Finale|Alles\sraus/.test(await page.textContent("#board")), "Schlusszünden", 6000); await until(() => page.locator("#over").isVisible(), "Schlussbild"); assert.match(await page.textContent("#over-text"), text); await wait(900); await shot(page, need === 1 ? "level-gerettet" : "level-leer");
        }
      }));
      later("Level geschafft: Übriger Treibstoff wird zu Extras und alles zündet", () => run("Finale", async page => {
        await start(page, 3); await rest(page, "ausgeteilt"); await page.click("#menu"); await wait(450); await page.evaluate(() => { const w = JSON.parse(localStorage.getItem("steinrennen-weg")); w.game.fuel = 9; w.game.hay = []; w.game.goals = [{type: "score", need: 1, have: 0}]; localStorage.setItem("steinrennen-weg", JSON.stringify(w)); }); await page.reload(); await page.click("#solo-go"); await page.click("#level-go"); await rest(page, "geladen"); await page.evaluate(() => { window.most = 0; window.seen = new Set(); const look = () => { window.most = Math.max(window.most, document.querySelectorAll("#field .tile.extra").length); if (/Finale/.test(document.querySelector("#board").textContent)) seen.add("Finale"); if (document.querySelector("#game>.flying")) seen.add("Treibstoff"); }; new MutationObserver(look).observe(document.querySelector("#game"), {childList: true, subtree: true}); setInterval(look, 30); }); const seen = what => until(() => page.evaluate(what => window.seen.has(what), what), what); await move(page);
        await seen("Finale"); assert.match(await page.textContent("#info"), /8 Treibstoff übrig: Daraus werden Extras!/); await seen("Treibstoff"); await wait(500); await shot(page, "treibstoff-1"); await until(async () => await page.textContent("#score") === "0", "Der Tank leert sich"); await until(() => page.evaluate(() => window.most >= 6), "Extras liegen", 4000); await shot(page, "treibstoff-2"); await wait(900); await shot(page, "treibstoff-3");
        await until(() => page.locator("#over").isVisible(), "Schlussbild", 20000); assert.match(await page.textContent("#over-text"), /Stufe 3 geschafft!\s+8 Treibstoff wurden zu Extras\./); assert.equal((await way(page)).stage, 4); await until(async () => !await page.locator("#field .effect, #game .flying").count(), "aufgeräumt"); await wait(500); await shot(page, "treibstoff-ende");
      }));
      later("Die Pfeile am Ausgang sind ganz zu sehen", () => run("Ausgang", async page => {
        let found = 0; for (let stage = 1; stage < 60 && found < 3; stage++) { if (!makeStage(777, stage).goals.some(g => g.type === "pod")) continue; found++; await start(page, stage); await rest(page, "ausgeteilt"); await shot(page, `ausgang-${stage}`);
          assert.ok(await page.evaluate(() => { const b = document.querySelector("#board"), r = b.getBoundingClientRect(), low = r.bottom + 14, under = document.querySelector("#under").getBoundingClientRect().top; return [...document.querySelectorAll("#ground .exit")].length > 0 && [...document.querySelectorAll("#ground .exit")].every(e => { const x = e.getBoundingClientRect(); return x.bottom <= low && x.bottom <= under + 14 && getComputedStyle(b).overflow === "visible"; }); }), `Stufe ${stage}`); }
        assert.equal(found, 3);
      }));
      later("Schwere Level auf dem Weg", () => run("Schwer", async page => {
        const card = async (stage, tries, picture) => { await start(page, stage, {tries}); await rest(page, "ausgeteilt"); await page.click("#menu"); await page.evaluate(() => { const w = JSON.parse(localStorage.getItem("steinrennen-weg")); w.game = null; localStorage.setItem("steinrennen-weg", JSON.stringify(w)); }); await page.reload(); await page.click("#solo-go"); await until(async () => await page.locator(".stop .tell .mini").count() === 4, "Level sind gebaut"); await wait(300); await shot(page, picture); return page.evaluate(() => [...document.querySelectorAll(".stop")].map(s => [+s.dataset.stage, s.querySelector(".tell b").className, s.querySelectorAll(".globe>path").length, s.querySelector(".tell>div").innerText])); };
        const rings = {"": 0, hard1: 2, hard2: 4}; for (const [stage, tries, picture] of [[4, 0, "schwer-5"], [8, 2, "schwer-10"], [10, 0, "schwer-jetzt"], [10, 4, "schwer-hilfe"]]) for (const [s, kind, paths, text] of await card(stage, tries, picture)) {
          assert.equal(kind, s % 10 === 0 ? "hard2" : s % 5 === 0 ? "hard1" : ""); assert.equal(paths, rings[kind]); if (kind) assert.match(text, kind === "hard2" ? /^Sehr schwer/ : /^Schwer/); assert.doesNotMatch(text, /Versuch|leichter|einfacher|Extra/, "Die Hilfe wird nicht angezeigt");
        }
        await page.evaluate(() => document.documentElement.dataset.look = "bonbon"); await shot(page, "schwer-bonbon"); await page.setViewportSize({width: 320, height: 568}); await wait(300); await shot(page, "schwer-klein"); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".stop.now .tell, .stop.now .tell>*")].every(e => { const r = e.getBoundingClientRect(); const road = document.querySelector("#road").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.top >= road.top && r.bottom <= road.bottom + 1; })), "Karte passt auf kleine Bildschirme");
      }));
      later("Was neu ist, wird einmal erklärt", () => run("Neu", async page => {
        const stage = Array.from({length: 40}, (_, i) => i + 14).find(n => partsIn(makeStage(777, n)).length > 1), parts = partsIn(makeStage(777, stage)); await start(page, stage); await rest(page, "bekannt"); await page.evaluate(k => { localStorage.setItem("steinrennen-bekannt", JSON.stringify({list: [k]})); const w = JSON.parse(localStorage.getItem("steinrennen-weg")); w.game = null; localStorage.setItem("steinrennen-weg", JSON.stringify(w)); }, parts[0]);
        await page.goto(`${url}sternreise/`); await page.evaluate(([w, k]) => { localStorage.setItem("steinrennen-weg", JSON.stringify(w)); localStorage.setItem("steinrennen-bekannt", JSON.stringify(k)); }, [{stage, base: 777, tries: 0, game: null}, {list: [parts[0]]}]); await page.reload(); await page.click("#solo-go"); await page.click("#level-go");
        await until(() => page.locator("#news[open]").count(), "Erklärung"); await wait(400); await shot(page, "neu"); assert.ok(!await page.locator("#game").isVisible()); assert.equal(await page.textContent("#news-title"), T.hurdles[parts[1]][0]); assert.equal((await page.textContent("#news-note")).includes("1 von"), parts.length > 2); await page.click("#news-skip"); await rest(page, "ausgeteilt"); { const {list} = await read(page, "steinrennen-bekannt"); assert.ok(parts.every(k => list.includes(k))); }
        await page.click("#rules-open, #help"); await wait(400); assert.equal(await page.locator("#hurdles .hurdle").count(), 11); await shot(page, "regeln-steine");
      }));
      later("Vorführung vor dem Level", () => run("Vorführung", async page => {
        const known = () => read(page, "steinrennen-bekannt").then(k => k?.list || []), open = async (stage, list) => { await page.goto(`${url}sternreise/`); await page.evaluate(([w, k]) => { localStorage.setItem("steinrennen-weg", JSON.stringify(w)); localStorage.setItem("steinrennen-bekannt", JSON.stringify(k)); }, [{stage, base: 777, tries: 0, game: null}, {list}]); await page.reload(); await page.click("#solo-go"); await page.click("#level-go"); };
        for (const [i, key] of ["swap", "energy", "gift"].entries()) { await open(i + 1, []); await until(() => page.locator("#news[open]").count(), "Grundlagen"); assert.equal(await page.textContent("#news-title"), T.basics[key][0]); assert.ok((await page.textContent("#news-note")).startsWith(T.howTo)); assert.deepEqual(await known(), [], "Erst danach bekannt"); while (await page.locator("#news[open]").count()) { await page.click("#news-next"); await wait(350); } await rest(page, "ausgeteilt"); assert.equal((await known())[0], key); }
        const older = ["block", "slime", "pod"], stage = Array.from({length: 90}, (_, i) => i + 14).find(n => { const p = partsIn(makeStage(777, n)); return p.length === 2 && !p.some(k => older.includes(k)) && !isPuzzle(777, n); }), parts = partsIn(makeStage(777, stage)); await open(stage, KNOWN.list.filter(k => !parts.includes(k))); await until(() => page.locator("#news[open]").count(), "Neues");
        for (const [i, key] of parts.entries()) {
          assert.equal(await page.textContent("#news-title"), T.hurdles[key][0]); assert.match(await page.textContent("#news-note"), new RegExp(`${i + 1} von 2$`)); assert.equal(await page.textContent("#news-next"), i ? T.gotIt : T.next); await until(() => page.locator("#demo-hand.down").count(), "Der Finger drückt"); await shot(page, `vorfuehrung-${key}`);
          assert.ok(await page.evaluate(() => { const [box, end] = ["#demo", "#news-next"].map(s => document.querySelector(s).getBoundingClientRect()); return Math.abs(box.width - box.height) < 6 && end.bottom <= innerHeight; }), "Alles ist ohne Rollen zu sehen"); assert.ok(!await page.locator("#game").isVisible()); await page.click("#news-next");
        }
        await rest(page, "ausgeteilt"); assert.equal((await known()).length, KNOWN.list.length); assert.equal(await page.locator("#demo-field>*").count(), 0, "Die Vorführung ist beendet");
        await page.click("#help"); await wait(400); await page.locator("#hurdles .play").nth(1).click(); await until(() => page.locator("#news[open]").count(), "Noch einmal aus den Regeln"); assert.ok(!await page.locator("#news-skip").isVisible()); assert.equal(await page.textContent("#news-next"), T.done); await until(() => page.locator("#demo-hand.near").count(), "Vorführung läuft"); await page.click("#news-next"); await wait(400); assert.ok(await page.locator("#rules[open]").count(), "Die Regeln sind noch offen"); assert.equal(await page.locator("#demo-field>*").count(), 0);
      }));
      later("Vorführung ohne Bewegungen", () => run("Ruhige Vorführung", async page => {
        await page.goto(`${url}sternreise/`); await page.click("#solo-go"); await page.click("#level-go"); await until(() => page.locator("#news[open]").count(), "Grundlagen"); const kinds = () => page.evaluate(() => [...document.querySelectorAll("#demo-field .tile")].map(t => t.kind + t.style.getPropertyValue("--c") + t.style.getPropertyValue("--r")).sort().join()), first = await kinds(); await until(async () => { const now = await kinds(); return now !== first && now.split(",").length === 16; }, "Der Zug wird auch ohne Bewegungen gezeigt"); await page.keyboard.press("Escape"); await rest(page, "ausgeteilt");
      }, {reducedMotion: "reduce"}));
      later("Rätsel: falsch, nochmal, gelöst", () => run("Rätsel", async page => {
        const stage = Array.from({length: 60}, (_, i) => i + 1).find(n => isPuzzle(777, n)), plan = makeStage(777, stage), R = createRules(plan.size, plan.level), go = async ([a, b]) => { if (b === undefined) await page.mouse.click(...await spot(page, a, R.SIZE)); else await swipe(page, a, b, R.SIZE); };
        await start(page, stage); const first = await rest(page, "ausgeteilt"); await wait(500); await shot(page, "raetsel"); assert.match(await page.textContent("#info"), /Sammle mit \d Zügen den ganzen Sternenstaub ein/); assert.ok(!await page.locator("#items").isVisible(), "Einsetzen geht im Rätsel nicht");
        /* Irgendein Zug, der nicht zur Lösung gehört, bis nichts mehr geht */
        for (let s = first; s !== true;) { const o = [...R.options(s.cells).map(o => [o.a, o.b]), ...s.cells.flatMap((l, c) => R.isExtra(l) ? [[c]] : [])].find(m => { const n = structuredClone(s); return (m.length > 1 ? R.play(n, ...m) : R.tap(n, m[0])).ok && !R.won(n); }); const old = s.count; await go(o); await until(async () => { const g = (await way(page)).game; return !g || g.count > old; }, "Zug zählt"); s = await rest(page, "falscher Zug"); }
        await until(() => page.locator("#over").isVisible(), "Schlussbild"); assert.match(await page.textContent("#over-text"), /Noch nicht gelöst\.\s+Auf \d+ Feld(ern)? liegt noch Sternenstaub/); await wait(400); await shot(page, "raetsel-falsch"); assert.equal((await way(page)).tries, 1);
        await page.click("#solo-again"); assert.deepEqual((await rest(page, "nochmal")).cells, first.cells, "Dasselbe Feld");
        for (const m of plan.way) { const s = await rest(page, "Lösung"); if (s === true) break; await go(m); await until(async () => { const g = (await way(page)).game; return !g || g.count > s.count; }, "Zug zählt"); }
        await until(() => page.locator("#over").isVisible(), "Schlussbild"); await wait(500); await shot(page, "raetsel-geloest"); assert.match(await page.textContent("#over-text"), /Stufe \d+ geschafft!\s+Rätsel gelöst/); assert.equal((await way(page)).stage, stage + 1);
        /* Nach einigen Versuchen hüpft der nächste Zug der Lösung, vorher nichts */
        for (const [tries, hops] of [[0, 0], [2, plan.way[0].length]]) { await start(page, stage, {tries}); await rest(page, "ausgeteilt"); const got = await page.evaluate(() => { nudge(); return hops.length; }); assert.equal(got, hops, `nach ${tries} Versuchen`); }
      }));
      later("Alle Aufgaben, Hindernisse und besonderen Steine im Spiel", async () => {
        const seen = new Set(), parts = new Set(), work = []; for (let n = 2; n < 60 && (seen.size < 12 || parts.size < 10 || work.length < 14); n++) { const p = makeStage(777, n), old = seen.size + parts.size; if (p.still) continue; p.goals.forEach(g => seen.add(g.type)); partsIn(p).forEach(k => parts.add(k)); if (seen.size + parts.size > old) work.push(n); } assert.deepEqual([seen.size, parts.size], [12, 10]);
        await Promise.all([1, 2, 3].map(n => run(`Level ${n}`, async page => { for (let stage; (stage = work.shift());) { await start(page, stage); await rest(page, "ausgeteilt"); await shot(page, `level-${stage}`); for (let i = 0; i < 5 && await move(page); i++) if (i === 1) { await wait(260); await shot(page, `level-${stage}-zug`); } await rest(page, "am Ende"); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector("#board").getBoundingClientRect().bottom <= innerHeight), "Feld passt ins Bild"); } })));
      });
      await Promise.all([1, 2, 3].map(async () => { for (let job; (job = jobs.shift());) await step(...job); }));
    }
    if (!part || part === "zusammen") {

    const names = ["Anna", "Ben", "Cleo"], [host, ben, cleo] = await Promise.all(names.map((n, i) => device(i === 1 ? {colorScheme: "dark"} : i === 2 ? {viewport: {width: 320, height: 568}} : {}, n))), all = [host, ben, cleo];
    await step("Lobby: eröffnen, beitreten, zulassen", async () => {
      for (const [i, p] of all.entries()) { await p.goto(`${url}sternreise/`); await p.click("#multi-go"); await wait(400); if (!i) await shot(p, "rolle"); await p.click(i ? "#be-guest" : "#be-host"); await wait(400); await p.fill("#name", names[i]); await p.locator(`.pets input[value="${["ufo", "krake", "robo"][i]}"]`).first().evaluate(i => i.click()); }
      await host.click("#create"); await until(async () => (await host.textContent("#lobby-title")) === "Dein Rennen", "Lobby offen"); const code = (await host.textContent("#lobby-code")).trim(); assert.match(code, /^\d{4}$/);
      for (const p of [ben, cleo]) { await p.fill("#code", code); await p.click("#enter"); await host.locator("#requests button", {hasText: "Zulassen"}).click({timeout: 15000}); await until(async () => (await p.textContent("#lobby-title")) === "Du bist dabei!", "zugelassen"); }
      await host.locator('#options [name="goal"][value="300"]').evaluate(i => i.click()); await until(async () => /bis 300 Punkte/.test(await ben.textContent("#summary")), "Einstellungen kommen an"); await shot(host, "lobby"); await shot(cleo, "lobby-klein");
    });
    await step("Erst wenn alle bereit sind, kann es losgehen", async () => {
      const start = host.locator("#start-race"), says = async (text, free) => { await until(async () => (await start.textContent()) === text, text); assert.equal(await start.isEnabled(), free, text); };
      await says("Noch 2 nicht bereit", false); assert.equal(await host.locator("#ready").isVisible(), false); await shot(ben, "bereit-frage");
      await host.evaluate(() => net.start()); await wait(300); assert.equal(await host.locator("#lobby").isVisible(), true, "Ohne alle geht es nicht los");
      await ben.click("#ready"); await says("Warte auf Cleo", false); await until(async () => (await ben.textContent("#ready")) === "Du bist bereit" && (await cleo.locator(".stall .set").count()) === 1, "Alle sehen, wer bereit ist"); await shot(cleo, "bereit-klein");
      await cleo.click("#ready"); await says("Rennen starten", true); await shot(host, "bereit"); await shot(ben, "bereit-dunkel");
      await ben.click("#ready"); await says("Warte auf Ben", false); await ben.click("#ready"); await says("Rennen starten", true);
    });
    await step("Rennen: gleiches Startfeld, Punkte bei allen", async () => {
      await host.click("#start-race"); await wait(1500); await shot(host, "countdown"); const start = await Promise.all(all.map(p => calm(p, field))); assert.deepEqual(start[0].cells, start[1].cells); assert.deepEqual(start[0].cells, start[2].cells); assert.deepEqual(start[0].hay, start[1].hay);
      await best(ben, field); const s = await calm(ben, field); for (const p of all) await until(async () => (await p.textContent('.lane[data-id="1"] b')) === String(s.score), "Punkte von Ben"); for (const [p, n] of [[host, "rennen"], [ben, "rennen-dunkel"], [cleo, "rennen-klein"]]) await shot(p, n);
      for (const p of all) assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector("#board").getBoundingClientRect().bottom <= innerHeight), "Feld passt ins Bild"), assert.equal(await p.locator("#items").isVisible(), false, "Gekaufte Extras gibt es im Rennen nicht");
    });
    await step("Neu laden mitten im Rennen", async () => {
      const s = await calm(ben, field); await ben.reload(); await ben.click("#resume-go"); await until(() => ben.locator("#game").isVisible(), "zurück im Rennen"); const again = await calm(ben, field); assert.deepEqual([again.cells, again.score], [s.cells, s.score]);
    });
    await step("Der Vermittlungsserver fällt aus, das Rennen läuft weiter", async () => { reachable = false; const s = await best(cleo, field); await until(async () => (await field(cleo)).count > s.count, "Zug von Cleo"); const n = await calm(cleo, field); await until(async () => (await host.textContent('.lane[data-id="2"] b')) === String(n.score), "Punkte von Cleo"); reachable = true; });
    await step("Rennen bis zum Ergebnis, danach zurück in die Lobby", async () => {
      let end = false; const run = async p => { while (!end && !await p.locator("#result").isVisible() && !await p.locator("#over").isVisible()) await best(p, field).catch(e => { if (!end) return wait(300); }); };
      const watch = until(() => host.locator("#result").isVisible(), "Ergebnis", 280000).finally(() => { end = true; }); await Promise.all([watch, ...all.map(run)]); await wait(2600);
      const titles = await Promise.all(all.map(p => p.textContent("#result-title"))); assert.equal(titles.filter(t => t === "Du hast gewonnen!").length, 1); await shot(host, "ergebnis"); await shot(cleo, "ergebnis-klein"); assert.match(await host.textContent("#ranking"), /Züge, bester: \d+ Punkte/); for (const p of all) { const got = (await field(p))?.gold || 0; if (got) assert.equal(await p.textContent("#result-coins"), `+${got} für den Shop`); assert.equal((await read(p, "steinrennen-beutel"))?.coins || 0, got); }
      await host.click("#again"); await until(() => ben.locator("#lobby").isVisible(), "Lobby"); assert.equal(await host.textContent("#start-race"), "Noch 2 nicht bereit", "Vor jedem Rennen neu"); await ben.click("#leave-lobby"); await until(async () => (await host.locator(".stall.full").count()) === 2, "Ben ist weg");
    });
    for (const p of all) await p.context().close();

    await step("Als Standardapp im App-Launcher", async () => {
      const p = await device({}, "Launcher"); await p.goto(url); await p.click("#first-standard"); await shot(p, "launcher"); await p.locator(".standard", {hasText: "Sternreise"}).click(); await p.locator(".app", {hasText: "Sternreise"}).click(); const app = p.frameLocator("#frame iframe").frameLocator("iframe"); await app.locator("#solo-go").click(); await app.locator("#free-go").click(); await until(() => app.locator("#field .tile").count().then(n => n === 64), "Feld im Launcher"); await wait(1500); await shot(p, "launcher-spiel");
      await p.click("#handle"); await p.click("#menu-home"); await p.locator(".app", {hasText: "Sternreise"}).click(); await app.locator("#solo-go").click(); await app.locator("#free-go").click(); await wait(600); assert.equal(await app.locator("#field .tile").count(), 64);
      assert.equal(+source("index.html").match(/file: "Steinrennen\.html".*?version: (\d+)/)[1], versionOf("sternreise"), "Fassung in beiden Dateien gleich");
    });
    }
    console.log("Alles bestanden");
  } catch (e) { console.error(e, problems); process.exitCode = 1; }
  await browser.close(); server.close();
})();
