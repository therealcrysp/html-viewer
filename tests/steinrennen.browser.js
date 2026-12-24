/* Steinrennen im echten Browser prüfen: node tests/steinrennen.browser.js [Ordner für Bilder] [allein|extras|zusammen]
   Ohne den zweiten Wert läuft alles nacheinander.
   Braucht Playwright mit Chromium. Der Vermittlungsserver wird nachgebaut, die Verbindung zwischen den Geräten ist echt. */
const {chromium} = require("playwright"), assert = require("node:assert/strict"), fs = require("node:fs"), http = require("node:http"), path = require("node:path");
const root = path.join(__dirname, ".."), shots = process.argv[2], part = process.argv[3], html = fs.readFileSync(path.join(root, "Steinrennen.html"), "utf8");
const {createRules} = new Function(`"use strict"; ${html.slice(html.indexOf("const LEVELS = {"), html.indexOf("/* ---------- Anzeige ---------- */"))}; return {createRules}`)();
const wait = ms => new Promise(done => setTimeout(done, ms));
async function until(test, what, ms = 15000) { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) { const v = await test(); if (v) return v; } throw new Error(`Zeit abgelaufen: ${what}`); }

(async () => {
  const server = http.createServer((q, a) => { const f = path.join(root, path.basename(new URL(q.url, "http://x").pathname) || "index.html"); if (!fs.existsSync(f)) { a.statusCode = 404; return a.end(); } a.setHeader("content-type", f.endsWith(".js") ? "text/javascript" : f.endsWith(".png") ? "image/png" : "text/html; charset=utf-8"); a.end(fs.readFileSync(f)); }).listen(0);
  const url = `http://localhost:${server.address().port}/`, browser = await chromium.launch({args: ["--disable-features=WebRtcHideLocalIpsWithMdns"]}), problems = [], clients = new Map(); let reachable = true;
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
  const step = async (name, run) => { const t = Date.now(); await run(); assert.deepEqual(problems, [], name); console.log(`ok  ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };

  try {
    if (!part || part === "allein") {
    const page = await device({}, "allein");
    await step("Startseite und Einzelspiel", async () => {
      await page.goto(`${url}Steinrennen.html`); await wait(700); await shot(page, "start"); await page.click("#solo-go"); const s = await calm(page, solo); assert.equal(s.count, 0); await shot(page, "allein");
    });
    await step("Wischen, Antippen und ungültiger Tausch", async () => {
      let s = await best(page, solo), next = await calm(page, solo); assert.equal(next.count, 1); assert.ok(next.score > 0); assert.equal(await page.textContent("#score"), next.score.toLocaleString("de-DE"));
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
      await page.click("#menu"); await wait(450); await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("steinrennen")); localStorage.setItem("steinrennen", JSON.stringify({...s, goal: 1000, score: 999, count: 40})); }); await page.click("#solo-go"); await best(page, solo);
      await until(() => page.locator("#over").isVisible(), "Schlussbild"); assert.match(await page.textContent("#over-text"), /Geschafft! .* mit 41 Zügen/); await shot(page, "geschafft"); assert.equal(await page.textContent("#few"), "41 Züge");
      await page.click("#solo-again"); assert.equal((await calm(page, solo)).count, 0); await page.reload(); assert.match(await page.textContent("#solo-note"), /Sammle/);
    });
    await step("Spielstand der früheren Fassung geht weiter", async () => {
      await page.click("#solo-go"); await calm(page, solo); await page.click("#menu"); await wait(450); const R = createRules(8, "mittel"), cells = Array.from({length: 64}, (_, i) => "def"[((i >> 3) + i % 8) % 3]); for (const c of [0, 1, 8, 9]) cells[c] = "a"; // Früher durfte ein Quadrat liegen bleiben
      await put(page, cells, {score: 321, count: 9, hay: [5], forms: undefined}); await page.reload(); await page.click("#solo-go"); const s = await calm(page, solo); assert.equal(s.score, 321); assert.ok(R.valid(s)); await page.click("#menu"); await wait(450); await page.evaluate(() => localStorage.removeItem("steinrennen")); await page.reload();
    });
    await step("Einstellungen, Darstellung und Regeln", async () => {
      await page.click("#solo-go"); await calm(page, solo); await page.click("#settings-open"); await wait(400); await shot(page, "einstellungen"); await page.locator('[name="solo-size"][value="6"]').evaluate(i => i.click()); await page.locator('[name="solo-level"][value="schwer"]').evaluate(i => i.click()); await page.click("#settings [data-close]"); await wait(400);
      const s = await until(async () => { const x = await solo(page); return x.cells.length === 36 && x; }, "neues Feld"); assert.equal(s.level, "schwer"); await calm(page, solo); await shot(page, "schwer-6");
      await page.click("#help"); await wait(400); assert.equal(await page.locator("#gifts .gift").count(), 6); await page.locator("#gifts").scrollIntoViewIfNeeded(); await shot(page, "regeln"); await page.click("#rules [data-close]"); await wait(400);
      await page.click("#menu"); await wait(450); await page.click("#mode [data-looks]"); await wait(400); await shot(page, "darstellung"); await page.locator('[name="look"][value="mono"]').evaluate(i => i.click()); await page.click("#looks [data-close]"); await wait(400); await page.click("#solo-go"); await calm(page, solo); await shot(page, "monochrom");
    });
    await step("Hilfe wackelt, Mischen geht von selbst", async () => {
      await page.click("#settings-open"); await page.locator('[name="solo-wait"][value="5"]').evaluate(i => i.click()); await page.locator('[name="solo-size"][value="8"]').evaluate(i => i.click()); await page.locator('[name="solo-level"][value="mittel"]').evaluate(i => i.click()); await page.click("#settings [data-close]"); await calm(page, solo);
      await until(() => page.evaluate(() => document.querySelectorAll("#field .tile i").length === 64 && [...document.querySelectorAll("#field .tile i")].filter(i => i.getAnimations().some(a => a.playState === "running")).length >= 3), "Tipp", 9000);
      await page.click("#menu"); await wait(450); const R = createRules(8, "mittel"), stuck = Array.from({length: 64}, (_, i) => "abcdef"[(i % 8 + 2 * (i >> 3)) % 6]); assert.ok(!R.matches(stuck).length && !R.options(stuck).length);
      await put(page, stuck, {hay: []}); await page.click("#solo-go"); await until(async () => (await solo(page)).cells.join() !== stuck.join(), "Mischen"); assert.ok(!R.stuck(await calm(page, solo)));
    });
    await step("Teilchen: bunt, räumen sich auf, bei reduzierter Bewegung keine", async () => {
      const colors = p => p.evaluate(() => { const c = document.querySelector("#glitter"), d = c.width ? c.getContext("2d").getImageData(0, 0, c.width, c.height).data : [], found = new Set(); for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) found.add(`${d[i] >> 6}${d[i + 1] >> 6}${d[i + 2] >> 6}`); return found.size; });
      await page.evaluate(() => document.querySelector('[name="look"][value="galaxie"]').click());
      await best(page, solo); await until(async () => await colors(page) >= 8, "bunte Teilchen", 1500); await calm(page, solo); await until(async () => await colors(page) === 0, "leere Zeichenfläche", 4000);
      const still = await device({reducedMotion: "reduce"}, "ruhig"); await still.goto(`${url}Steinrennen.html`); await still.click("#solo-go"); await best(still, solo); for (let i = 0; i < 6; i++) { assert.equal(await colors(still), 0); await wait(50); } await still.context().close();
    });
    await page.context().close();
    }
    if (!part || part === "extras") await step("Alle Extras und Kombinationen", async () => {
      const R = createRules(8, "mittel"), base = Array.from({length: 64}, (_, i) => "def"[((i >> 3) + i % 8) % 3]), names = {"|": "spalte", "-": "reihe", "*": "bombe", "@": "regenbogen", "%": "komet", x: "laser", "$": "nova", f: "farbe"};
      const work = [..."|-*@%x$"].map(x => [x]).concat([..."-*@%x$f"].map(y => ["@", y]), [..."-*%x$"].map(y => ["%", y]), [["-", "|"], ["-", "*"], ["*", "*"], ["x", "x"], ["x", "-"], ["x", "*"], ["$", "$"], ["$", "-"], ["$", "*"], ["$", "x"]]);
      await Promise.all([1, 2, 3].map(async n => { // Drei Geräte teilen sich die Arbeit
        const page = await device({}, `extras ${n}`); await page.goto(`${url}Steinrennen.html`); await page.click("#solo-go"); await calm(page, solo);
        for (let pair; (pair = work.shift());) {
          const [x, y] = pair, cells = [...base]; cells[27] = x; if (y && y !== "f") cells[28] = y; // Auf 28 liegt schon ein f
          await page.click("#menu"); await wait(450); await put(page, cells, {goal: 100000, score: 0, count: 5, hay: [0, 60]}); await page.click("#solo-go"); await calm(page, solo);
          if (y) await swipe(page, 27, 28, 8); else await page.mouse.click(...await spot(page, 27, 8));
          await until(async () => (await solo(page)).count === 6, `${x}${y || ""} zündet`); await wait(330); await shot(page, `extra-${names[x]}-${names[y] || "allein"}`); const s = await calm(page, solo); assert.ok(s.score > 0); assert.ok(R.valid(s));
          assert.equal(await page.locator("#field .effect").count(), 0, "Effekte sind aufgeräumt");
        }
        await page.context().close();
      }));
    });
    if (!part || part === "zusammen") {

    const names = ["Anna", "Ben", "Cleo"], [host, ben, cleo] = await Promise.all(names.map((n, i) => device(i === 1 ? {colorScheme: "dark"} : i === 2 ? {viewport: {width: 320, height: 568}} : {}, n))), all = [host, ben, cleo];
    await step("Lobby: eröffnen, beitreten, zulassen", async () => {
      for (const [i, p] of all.entries()) { await p.goto(`${url}Steinrennen.html`); await p.click("#multi-go"); await wait(400); if (!i) await shot(p, "rolle"); await p.click(i ? "#be-guest" : "#be-host"); await wait(400); await p.fill("#name", names[i]); await p.locator(`.pets input[value="${["ufo", "krake", "robo"][i]}"]`).first().evaluate(i => i.click()); }
      await host.click("#create"); await until(async () => (await host.textContent("#lobby-title")) === "Dein Rennen", "Lobby offen"); const code = (await host.textContent("#lobby-code")).trim(); assert.match(code, /^\d{4}$/);
      for (const p of [ben, cleo]) { await p.fill("#code", code); await p.click("#enter"); await host.locator("#requests button", {hasText: "Zulassen"}).click({timeout: 15000}); await until(async () => (await p.textContent("#lobby-title")) === "Du bist dabei!", "zugelassen"); }
      await host.locator('#options [name="goal"][value="300"]').evaluate(i => i.click()); await until(async () => /bis 300 Punkte/.test(await ben.textContent("#summary")), "Einstellungen kommen an"); await shot(host, "lobby"); await shot(cleo, "lobby-klein");
    });
    await step("Rennen: gleiches Startfeld, Punkte bei allen", async () => {
      await host.click("#start-race"); await wait(1500); await shot(host, "countdown"); const start = await Promise.all(all.map(p => calm(p, field))); assert.deepEqual(start[0].cells, start[1].cells); assert.deepEqual(start[0].cells, start[2].cells); assert.deepEqual(start[0].hay, start[1].hay);
      await best(ben, field); const s = await calm(ben, field); for (const p of all) await until(async () => (await p.textContent('.lane[data-id="1"] b')) === String(s.score), "Punkte von Ben"); for (const [p, n] of [[host, "rennen"], [ben, "rennen-dunkel"], [cleo, "rennen-klein"]]) await shot(p, n);
      for (const p of all) assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector("#board").getBoundingClientRect().bottom <= innerHeight), "Feld passt ins Bild"), assert.ok(await p.evaluate(() => [...document.querySelectorAll("#legend li")].every(l => { const o = l.getBoundingClientRect(); return [...l.querySelectorAll("svg")].every(e => { const r = e.getBoundingClientRect(); return r.left >= o.left && r.right <= o.right && r.top >= o.top && r.bottom <= o.bottom; }); })), "Legende passt");
    });
    await step("Neu laden mitten im Rennen", async () => {
      const s = await calm(ben, field); await ben.reload(); await ben.click("#resume-go"); await until(() => ben.locator("#game").isVisible(), "zurück im Rennen"); const again = await calm(ben, field); assert.deepEqual([again.cells, again.score], [s.cells, s.score]);
    });
    await step("Der Vermittlungsserver fällt aus, das Rennen läuft weiter", async () => { reachable = false; const s = await best(cleo, field); await until(async () => (await field(cleo)).count > s.count, "Zug von Cleo"); const n = await calm(cleo, field); await until(async () => (await host.textContent('.lane[data-id="2"] b')) === String(n.score), "Punkte von Cleo"); reachable = true; });
    await step("Rennen bis zum Ergebnis, danach zurück in die Lobby", async () => {
      let end = false; const run = async p => { while (!end && !await p.locator("#result").isVisible() && !await p.locator("#over").isVisible()) await best(p, field).catch(e => { if (!end) return wait(300); }); };
      const watch = until(() => host.locator("#result").isVisible(), "Ergebnis", 280000).finally(() => { end = true; }); await Promise.all([watch, ...all.map(run)]); await wait(2600);
      const titles = await Promise.all(all.map(p => p.textContent("#result-title"))); assert.equal(titles.filter(t => t === "Du hast gewonnen!").length, 1); await shot(host, "ergebnis"); await shot(cleo, "ergebnis-klein"); assert.match(await host.textContent("#ranking"), /Züge, bester: \d+ Punkte/);
      await host.click("#again"); await until(() => ben.locator("#lobby").isVisible(), "Lobby"); await ben.click("#leave-lobby"); await until(async () => (await host.locator(".stall.full").count()) === 2, "Ben ist weg");
    });
    for (const p of all) await p.context().close();

    await step("Als Standardapp im HTML-Öffner", async () => {
      const p = await device({}, "Öffner"); await p.goto(url); await p.click("#first-standard"); await shot(p, "oeffner"); await p.locator(".standard", {hasText: "Steinrennen"}).click(); await p.locator(".app", {hasText: "Steinrennen"}).click(); const app = p.frameLocator("#frame iframe"); await app.locator("#solo-go").click(); await until(() => app.locator("#field .tile").count().then(n => n === 64), "Feld im Öffner"); await wait(1500); await shot(p, "oeffner-spiel");
      await p.click("#close"); await p.locator(".app", {hasText: "Steinrennen"}).click(); await app.locator("#solo-go").click(); await wait(600); assert.equal(await app.locator("#field .tile").count(), 64);
      const v = html.match(/VERSION = (\d+)/)[1], index = fs.readFileSync(path.join(root, "index.html"), "utf8"); assert.equal(index.match(/file: "Steinrennen\.html".*?version: (\d+)/)[1], v, "Fassung in beiden Dateien gleich");
    });
    }
    console.log("Alles bestanden");
  } catch (e) { console.error(e, problems); process.exitCode = 1; }
  await browser.close(); server.close();
})();
