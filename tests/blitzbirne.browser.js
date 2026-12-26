/* Blitzbirne im echten Browser prüfen: node tests/blitzbirne.browser.js [Ordner für Bilder] [spiele|allein|zusammen]
   Ohne den zweiten Wert läuft alles nacheinander.
   Braucht Playwright mit Chromium. Der Vermittlungsserver wird nachgebaut, die Verbindung zwischen den Geräten ist echt. */
const {chromium} = require("playwright"), assert = require("node:assert/strict"), path = require("node:path"), {packOf, versionOf, serve, read: source} = require("./laden.js"), {playNext, now, SPOIL, wait, wipe} = require("./blitzbirne.loesen.js");
const shots = process.argv[2], part = process.argv[3], {T} = packOf(["gemeinsam/sprache/*.js", "blitzbirne/sprache/*.js"], "de"), {T: RU} = packOf(["gemeinsam/sprache/*.js", "blitzbirne/sprache/*.js"], "ru");
async function until(test, what, ms = 15000) { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) { const v = await test(); if (v) return v; } throw new Error(`Zeit abgelaufen: ${what}`); }

(async () => {
  const {server, asked, url} = await serve(), browser = await chromium.launch({args: ["--disable-features=WebRtcHideLocalIpsWithMdns"]}), problems = [], clients = new Map(); let reachable = true;
  async function device(name, more = {}) {
    const context = await browser.newContext({viewport: {width: 390, height: 745}, hasTouch: true, locale: "de-DE", ...more}), page = await context.newPage(); page.setDefaultTimeout(20000);
    page.on("pageerror", e => problems.push(`${name} ${e.message}`)); page.on("console", m => { if (m.type() === "error" && !/favicon|WebSocket|Blocked autofocusing/.test(m.text())) problems.push(`${name} ${m.text()}`); });
    await context.routeWebSocket(/peerjs/, ws => { // Verhält sich wie der PeerJS-Server
      const id = new URL(ws.url()).searchParams.get("id"), send = m => ws.send(JSON.stringify(m)); if (!reachable) return ws.close(); if (clients.has(id)) return send({type: "ID-TAKEN"});
      clients.set(id, send); ws.onClose(() => clients.delete(id)); setTimeout(() => send({type: "OPEN"}), 20);
      ws.onMessage(t => { const m = JSON.parse(t); if (m.type === "HEARTBEAT") return; const to = clients.get(m.dst); if (to) to({...m, src: id}); else send({type: "EXPIRE", src: m.dst}); });
    });
    await page.goto(`${url}blitzbirne/`); await page.waitForFunction(() => document.querySelector("#crowd").children.length); return page;
  }
  const shot = async (page, name) => { if (shots) await page.screenshot({path: path.join(shots, `${name}.png`)}); };
  const text = (page, id) => page.textContent(`#${id}`).then(t => t.replaceAll("\u00a0", " ")), kept = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), `blitzbirne-${key}`);
  const sure = async (page, yes = true) => { await page.locator("#ask[open]").waitFor(); await wait(380); await page.click(yes ? "#ask-yes" : "#ask [data-close]"); await page.waitForFunction(() => !document.querySelector("#ask").open); };
  const fits = page => page.evaluate(() => { const b = [...document.querySelectorAll("#board, #under:not([hidden])")].map(e => e.getBoundingClientRect()); return document.documentElement.scrollWidth <= innerWidth && b.every(r => r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth); });
  const step = async (name, work) => { const t = Date.now(); await work(); assert.deepEqual(problems, [], name); console.log(`ok  ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };

  try {
    if (!part || part === "spiele") {
      await step("Alle 30 Minispiele lassen sich mit Tippen und Wischen lösen", async () => {
        const pages = await Promise.all([device("Deutsch"), device("Russisch", {locale: "ru-RU"}), device("Ohne Bewegung", {reducedMotion: "reduce", viewport: {width: 320, height: 568}})]), keys = await pages[0].evaluate(() => Object.keys(GAMES)), failed = []; assert.equal(keys.length, 30);
        await Promise.all(pages.map(async (page, i) => { for (const key of keys.filter((_, k) => k % 3 === i)) { await page.evaluate(([key, seed]) => startSolo({only: key, goal: Infinity, seed}), [key, 11 + i]); const r = await playNext(page).catch(e => ({why: e.message.split("\n")[0]})); if (!r.solved) { failed.push(`${key}: ${r.why || "falsch"}`); await shot(page, `daneben-${key}`); } } }));
        assert.deepEqual(failed, []); await Promise.all(pages.map(p => p.context().close()));
      });
      await step("Falsche Antwort: Zwangspause, dann dasselbe Minispiel mit neuer Aufgabe, jeder weitere Fehler dauert länger", async () => {
        const page = await device("Fehler"), waits = []; await page.evaluate(() => startSolo({only: "legs", goal: Infinity, seed: 4}));
        for (let i = 0; i < 2; i++) { const r = await playNext(page, {wrong: true}), t = Date.now(); assert.equal(r.solved, false); await page.locator("#fine").waitFor(); if (!i) await shot(page, "zwangspause"); await page.locator("#card").waitFor(); waits.push(Date.now() - t); const n = await now(page); assert.deepEqual([n.score, n.count, n.tries], [0, i + 1, i + 1]); assert.notDeepEqual(n.plan, r.plan); assert.equal(await text(page, "slips"), String(i + 1)); }
        assert.ok(waits[0] > 1500 && waits[1] > waits[0] + 200, String(waits)); assert.equal((await playNext(page)).solved, true); await page.context().close();
        const keys = Object.keys(SPOIL).filter(k => k !== "legs"), pages = await Promise.all([1, 2, 3].map(i => device(`Fehler ${i}`))); await Promise.all(pages.map(async (p, i) => { for (const key of keys.filter((_, k) => k % 3 === i)) { await p.evaluate(key => startSolo({only: key, goal: Infinity, seed: 9}), key); assert.equal((await playNext(p, {wrong: true})).solved, false, key); } await p.context().close(); }));
      });
    }

    if (!part || part === "allein") {
      const page = await device("allein"), game = await versionOf("blitzbirne");
      await step("Allein: Runde gegen die Uhr mit Fehler, Zeit und Bestzeit", async () => {
        assert.equal(await text(page, "solo-note"), T.soloNote); await wait(600); await shot(page, "start"); await page.click("#solo-go"); await page.locator("#path").waitFor(); assert.match(await text(page, "best-note"), /Für 7 Minispiele hast du noch keine/); await page.locator("#lengths input[value='5']").evaluate(e => e.click()); assert.match(await text(page, "best-note"), /Für 5 Minispiele/); await wait(400); await shot(page, "allein");
        await page.click("#solo-start"); await page.locator("#over.count").waitFor(); assert.equal(await text(page, "say"), "5 Minispiele gegen die Uhr!"); await shot(page, "startzaehlung"); await page.locator("#card").waitFor(); await wait(350); await shot(page, "karte"); const list = await page.evaluate(() => run.list); assert.equal(new Set(list).size, 5);
        for (let i = 0, slips = 0; i < 5; i++) { assert.equal(await text(page, "place"), `${i + 1} von 5`); let r = await playNext(page, {wrong: !slips && i > 1}); if (!r.solved) { slips++; assert.equal(await text(page, "slips"), "1"); r = await playNext(page); } assert.equal(r.key, list[i]); assert.ok(r.solved, r.key); assert.ok(await fits(page), "Alles im Bild"); }
        await page.locator("#finish").waitFor(); await wait(400); await shot(page, "geschafft"); const count = await page.evaluate(() => run.count), best = await kept(page, "bestzeiten"); assert.equal(await text(page, "finish-title"), "Geschafft!"); assert.equal(await text(page, "finish-time"), T.clockTime(best[5])); assert.ok(best[5] > 4 && best[5] < 90 && best.chosen === 5); assert.equal(await text(page, "finish-note"), count ? "1 Fehler" : "ohne Fehler");
      });
      await step("Neue Bestzeit, langsamere Runde, Anzeige auf der Startseite", async () => {
        await page.click("#solo-again"); await page.locator("#card").waitFor(); assert.equal(await page.locator("#finish").isVisible(), false); await page.evaluate(() => { run.began = Date.now() - 4e5; run.score = 4; run.count = 0; }); await playNext(page).catch(() => {}); if (await page.evaluate(() => run.score < 5)) await page.evaluate(() => { run.score = 5; run.time = 400; soloDone(); });
        await page.locator("#finish").waitFor(); assert.match(await text(page, "finish-note"), /Deine Bestzeit: \d:\d\d min/); await page.evaluate(() => { run.time = 3; soloDone(); }); assert.equal(await text(page, "finish-title"), "Neue Bestzeit!"); await page.click("#finish-back"); await page.locator("#path").waitFor(); assert.equal(await text(page, "best-note"), "Deine Bestzeit für 5 Minispiele: 0:03 min"); await page.click("#path-back"); await wait(450); assert.equal(await text(page, "solo-note"), "Bestzeit 0:03 min für 5 Minispiele");
        await page.reload(); await page.click("#solo-go"); await page.locator("#path").waitFor(); assert.equal(await page.locator("#lengths input:checked").getAttribute("value"), "5", "Länge gemerkt");
      });
      await step("Schnelles Weitertippen überspringt die nächste Aufgabe nicht", async () => {
        const seen = await page.evaluate(async () => {
          startSolo({only: "legs", goal: Infinity}); const card = $("card"), gone = () => card.hidden || card.classList.contains("gone"), poke = () => { card.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true, cancelable: true})); card.click(); }; while (card.hidden) await new Promise(requestAnimationFrame);
          poke(); await rest(60); const early = gone(); await rest(280); poke(); await rest(60); return [early, gone()];
        }); assert.deepEqual(seen, [false, true]); await page.click("#menu"); await page.locator("#path").waitFor();
      });
      await step("Einzeln üben, abbrechen und neu starten", async () => {
        assert.equal(await page.locator("#gallery button").count(), 30); await page.click("#gallery [data-key='odd']"); assert.equal((await playNext(page)).key, "odd"); assert.equal((await playNext(page)).key, "odd", "immer weiter dasselbe"); assert.equal(await text(page, "place"), "2"); await page.click("#menu"); await page.locator("#path").waitFor(); assert.equal(await page.locator("#ask[open]").count(), 0, "Beim Üben geht nichts verloren");
        await page.click("#solo-start"); assert.ok((await playNext(page)).key); const seed = await page.evaluate(() => run.seed); await page.click("#menu"); assert.match(await page.textContent("#ask"), /Runde beenden\?/); await wait(350); await shot(page, "abbrechen"); await sure(page, false); assert.ok(await page.locator("#game").isVisible());
        await page.click("#settings-open"); await wait(400); await shot(page, "menue"); await page.click("#fresh"); await sure(page); await page.waitForFunction(s => run && run.seed !== s && !run.score, seed); await page.click("#menu"); await page.locator("#path").waitFor(); assert.equal(await page.evaluate(() => run), null, "Nichts läuft im Hintergrund weiter");
      });
      await step("Regeln aufklappen, Ton aus und wieder an", async () => {
        await page.click("#path [data-rules]"); await wait(450); assert.deepEqual(await page.locator("#guide .chapter > button, #guide summary, #guide h3").allTextContents().then(l => l.length > 2), true); await page.evaluate(() => document.querySelectorAll("#guide .chapter").forEach(c => unroll(c, true))); await wait(300); await shot(page, "regeln"); assert.match(await page.textContent("#rules"), /Einzeln üben/); await page.click("#rules [data-close]"); await wait(350);
        await page.click("#path-back"); await wait(450); await page.click("#mode [data-mute]"); assert.equal(await kept(page, "toene").catch(() => page.evaluate(() => localStorage.getItem("blitzbirne-toene"))), "aus"); await page.click("#mode [data-mute]"); assert.equal(await page.evaluate(() => localStorage.getItem("blitzbirne-toene")), "an"); assert.ok(!asked.some(a => !a.startsWith("GET ")), "Nichts wird hochgeladen");
      });
      await step("Als Standardapp im App-Launcher", async () => {
        const p = await browser.newContext({viewport: {width: 390, height: 745}, hasTouch: true, locale: "de-DE"}).then(c => c.newPage()); p.on("pageerror", e => problems.push(`Launcher ${e.message}`)); await p.goto(url); await p.click("#first-standard"); await wait(400); await shot(p, "launcher"); await p.locator(".standard", {hasText: "Blitzbirne"}).click(); await p.locator(".app", {hasText: "Blitzbirne"}).click();
        const app = p.frameLocator("#frame iframe").frameLocator("iframe"); await app.locator("#solo-go").click(); await app.locator("#gallery [data-key='legs']").click(); await app.locator("#card").click({timeout: 15000}); await app.locator("#scene .option").first().waitFor(); await wait(500); await shot(p, "launcher-spiel");
        await app.locator("#menu").click(); await app.locator("#lengths input[value='10']").evaluate(e => e.click()); await wait(400); await p.click("#handle"); await p.click("#menu-home"); await p.locator(".app", {hasText: "Blitzbirne"}).click(); await app.locator("#solo-go").click(); assert.equal(await app.locator("#lengths input:checked").getAttribute("value"), "10", "Gemerkt über das Schließen hinaus");
        assert.equal(+source("index.html").match(/file: "Blitzbirne\.html".*?version: (\d+)/)[1], game, "Fassung in beiden Dateien gleich"); await p.context().close();
      });
      await page.context().close();
    }

    if (!part || part === "zusammen") {
      const NAMES = ["Anna", "Борис", "Cem"], all = await Promise.all([device("Anna"), device("Boris", {locale: "ru-RU", viewport: {width: 375, height: 667}}), device("Cem", {viewport: {width: 412, height: 780}})]), [anna, boris, cem] = all;
      const everyone = (test, what, ms) => until(async () => (await Promise.all(all.map(test))).every(Boolean), what, ms), lane = (p, id) => p.locator(`.lane[data-id="${id}"]`), says = (label, on) => until(async () => await text(anna, "start-race") === label && await anna.locator("#start-race").isEnabled() === on, `Knopf „${label}“`);
      const playedUp = (p, n) => (async () => { for (let i = 0; i < n; i++) { const r = await playNext(p); if (r && !r.solved) i--; } })();
      await step("Drei Handys in zwei Sprachen treffen sich in der Lobby", async () => {
        for (const [i, p] of all.entries()) { await p.click("#multi-go"); await wait(420); await p.click(i ? "#be-guest" : "#be-host"); await wait(420); await p.fill("#name", NAMES[i]); await p.locator("#join .pets input").nth(i * 2).evaluate(e => e.click()); } await shot(boris, "beitreten-ru");
        await anna.click("#create"); const code = await until(async () => (await text(anna, "lobby-code")).match(/^\d{4}$/)?.[0], "Lobby offen"); for (const p of [boris, cem]) { await p.fill("#code", code); await p.click("#enter"); await anna.locator("#requests .card button:not(.second)").click(); await p.locator("#people-card").waitFor(); }
        await everyone(p => p.locator(".stall.full").count().then(n => n === 3), "Alle sehen alle"); await says("Noch 2 nicht bereit", false); await anna.locator('[data-option="goal"] input[value="5"]').evaluate(e => e.click()); await until(async () => /^5 мини-игр/.test(await text(boris, "summary")), "Länge auf Russisch"); assert.equal(await text(cem, "summary"), "5 Minispiele, mit Streichen."); await boris.click("#ready"); await cem.click("#ready"); await says("Rennen starten", true); await wait(300); await shot(anna, "lobby"); await shot(boris, "lobby-ru");
      });
      await step("Startzählung und dieselbe Serie für alle", async () => {
        await anna.click("#start-race"); await everyone(p => p.locator("#over.count").isVisible(), "Startzählung"); await shot(cem, "zaehlung"); await everyone(p => p.locator("#card").isVisible(), "erste Karte"); const list = await Promise.all(all.map(p => p.evaluate(() => JSON.stringify([run.list, run.seed, run.goal])))); assert.equal(new Set(list).size, 1); assert.equal(JSON.parse(list[0])[0].length, 5);
        const key = JSON.parse(list[0])[0][0]; assert.equal(await text(boris, "card-name"), RU.games[key][0].replace("|", "")); assert.equal(await text(anna, "card-name"), T.games[key][0].replace("|", "")); for (const p of all) { assert.equal(await p.locator(".lane").count(), 3); assert.ok(await fits(p), "Alles im Bild"); }
      });
      await step("Drei ohne Fehler: Der Streich trifft, wer vorn liegt, und die Sahne lässt sich wegwischen", async () => {
        await playedUp(cem, 1); await until(async () => await lane(anna, 2).evaluate(e => e.style.getPropertyValue("--at")) === "0.2", "Cem ist ein Feld weiter"); await playedUp(anna, 3); let throws = 0; while (!await anna.locator("#throw").isVisible()) { assert.ok(throws++ < 1, "Streich nach drei Minispielen ohne Fehler"); await playedUp(anna, 1); }
        assert.equal(await text(anna, "throw-at"), "trifft Cem"); await shot(anna, "streich"); await anna.evaluate(() => { const old = Math.random; Math.random = () => 0; document.getElementById("throw").click(); Math.random = old; }); assert.equal(await text(anna, "notice"), "Volltreffer bei Cem!"); await cem.waitForFunction(() => document.querySelectorAll("#mess .cream").length === 5); assert.equal(await text(cem, "notice"), "Anna wirft dir eine Torte zu!"); await wait(400); await shot(cem, "torte"); assert.equal(await boris.locator("#mess .cream").count(), 0, "Die anderen bleiben verschont");
        await wipe(cem); await cem.waitForFunction(() => !document.querySelector("#mess .cream")); assert.equal(await anna.locator("#throw").isVisible(), false, "Erst wieder drei schaffen");
      });
      await step("Neu laden mitten im Rennen und ein Ausfall des Vermittlungsservers", async () => {
        await playedUp(boris, 1); const before = await now(boris); await boris.reload(); await boris.click("#resume-go"); await boris.locator("#game").waitFor(); await until(async () => (await now(boris))?.key, "zurück im Rennen"); const after = await now(boris); assert.deepEqual([after.score, after.key], [before.score, before.key]);
        reachable = false; await playedUp(cem, 1); const n = (await now(cem)).score; await everyone(p => p.evaluate(n => room.players[2].score === n, n), "Stand von Cem bei allen"); reachable = true;
      });
      await step("Ziel, Siegerehrung und zurück in die Lobby", async () => {
        const left = 5 - (await now(anna)).score; await playedUp(anna, left); await until(async () => await text(anna, "over-text") === "Fertig, Platz 1!", "Anna ist im Ziel"); await wait(300); await shot(anna, "im-ziel"); assert.equal(await anna.locator("#result").isVisible(), false, "Die anderen spielen weiter"); await until(async () => /Платз|Место|место/.test(await text(boris, "notice")) || await lane(boris, 0).evaluate(e => e.style.getPropertyValue("--at") === "1"), "Boris sieht Anna im Ziel");
        await playedUp(cem, 5 - (await now(cem)).score); await everyone(p => p.locator("#result").isVisible(), "Ergebnis bei allen"); await wait(2500); assert.equal(await text(anna, "result-title"), "Du hast gewonnen!"); assert.equal(await text(cem, "result-title"), "Anna hat gewonnen"); assert.match(await text(boris, "result-title"), /Anna/); assert.equal(await text(cem, "result-why"), "Als Erstes alle 5 Minispiele geschafft."); assert.match(await anna.locator("#ranking .row").first().textContent(), /^Anna.*\d:\d\d min · (?:ohne Fehler|\d+ Fehler)5$/); assert.match(await anna.locator("#ranking .row").last().textContent(), /Борис.* von 5/); assert.equal(await anna.locator("#podium .step").count(), 3); await shot(anna, "sieg"); await shot(boris, "ergebnis-ru");
        await anna.click("#again"); await everyone(p => p.locator("#lobby").isVisible(), "Lobby"); await says("Noch 2 nicht bereit", false); assert.equal(await cem.evaluate(() => run), null);
      });
      await step("Ohne Streiche, die Zeit läuft ab, dann geht jemand", async () => {
        await anna.locator('[data-option="pranks"] input').last().evaluate(e => e.click()); await until(async () => await text(cem, "summary") === "5 Minispiele, ohne Streiche.", "Streiche aus"); await boris.click("#ready"); await cem.click("#ready"); await says("Rennen starten", true); await anna.click("#start-race"); await everyone(p => p.locator("#card").isVisible(), "zweites Rennen"); assert.equal(await anna.locator("#under").isVisible(), false); await playedUp(cem, 1); await until(() => anna.evaluate(() => room.players[2].score === 1), "Stand von Cem");
        await Promise.all(all.map(p => p.evaluate(() => { room.endsAt = Date.now() + 600; }))); await cem.waitForFunction(() => !document.querySelector("#over").hidden || document.querySelector("#result").open); await everyone(p => p.locator("#result").isVisible(), "Ergebnis nach Ablauf"); assert.equal(await text(cem, "result-title"), "Du hast gewonnen!"); assert.match(await text(anna, "result-why"), /Zeit ist um/); assert.equal(await cem.evaluate(() => !!stage), false, "Kein Minispiel läuft weiter");
        await anna.click("#again"); await everyone(p => p.locator("#lobby").isVisible(), "Lobby"); await cem.click("#leave-lobby"); await until(async () => await anna.locator(".stall.full").count() === 2, "Cem ist weg"); await anna.click("#leave-lobby"); await sure(anna); await until(async () => !!(await text(boris, "error")), "Boris erfährt, dass die Lobby zu ist"); assert.ok(await boris.locator("#home").isVisible());
      });
      await Promise.all(all.map(p => p.context().close()));
    }
    console.log("Alles bestanden");
  } catch (e) { console.error(e, problems); process.exitCode = 1; }
  await browser.close(); server.close();
})();
