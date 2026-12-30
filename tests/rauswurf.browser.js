/* Rauswurf im echten Browser prüfen: node tests/rauswurf.browser.js [Ordner für Bilder] [allein|aussehen|zusammen]
   Ohne den zweiten Wert läuft alles nacheinander.
   Braucht Playwright mit Chromium. Der Vermittlungsserver wird nachgebaut, die Verbindung zwischen den Geräten ist echt. */
const {chromium} = require("playwright"), assert = require("node:assert/strict"), path = require("node:path"), {packOf, serve, read, broker} = require("./laden.js");
const shots = process.argv[2], part = process.argv[3], {T} = packOf(["gemeinsam/sprache/*.js", "rauswurf/sprache/de.js"], "de");
const wait = ms => new Promise(done => setTimeout(done, ms));
async function until(test, what, ms = 20000) { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) { const v = await test(); if (v) return v; } throw new Error(`Zeit abgelaufen: ${what}`); }

(async () => {
  const {server, url} = await serve(), browser = await chromium.launch({args: ["--disable-features=WebRtcHideLocalIpsWithMdns"]}), problems = [], office = broker();
  const loaded = page => page.waitForFunction(() => document.querySelector("#solo-go .art")?.childElementCount && document.querySelector("#create")?.disabled === false);
  function watch(page, name) {
    page.setDefaultTimeout(20000); page.on("pageerror", e => problems.push(`${name} ${e.message}`));
    page.on("console", m => { if (m.type() === "error" && !/favicon|WebSocket|Blocked autofocusing/.test(m.text())) problems.push(`${name} ${m.text()}`); });
    return page;
  }
  async function device(name, {at = `${url}rauswurf/`, ...more} = {}) {
    const context = await browser.newContext({viewport: {width: 390, height: 745}, hasTouch: true, locale: "de-DE", ...more}), page = watch(await context.newPage(), name);
    await office.attach(context); await page.goto(at); await loaded(page); return page;
  }
  const shot = async (page, name) => { if (shots) await page.screenshot({path: path.join(shots, `${name}.png`)}); };
  const step = async (name, work) => { const t = Date.now(); await work(); assert.deepEqual(problems, [], name); console.log(`ok  ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };

  const g = page => page.evaluate(() => own.g);
  const ready = page => page.waitForFunction(() => idle());
  /* Allein: eine neue Partie, in der die eigene Person beginnt und die Bots von selbst nicht dazwischenfunken */
  async function solo(page, bots) {
    await page.click("#solo-go"); await page.locator("#solo-options input").nth(bots - 1).evaluate(e => e.click()); await page.click("#solo-start");
    await page.locator("#game").waitFor();
    await page.evaluate(() => { own.g.cast.sort((a, b) => a.id - b.id); own.at = Date.now() + 700; openGame(); showGame(own.g); });
    await ready(page);
  }
  /* Lage stellen: at je Platz, die eigene Person ist dran */
  async function setUp(page, at, more = {}) {
    await page.evaluate(([at, more]) => {
      own.g.cast.sort((a, b) => a.id - b.id);
      own.g.cast.forEach((p, i) => { p.spot = own.g.cast.length === 2 ? i * 2 : i; p.at = at[i] || [-1, -1, -1, -1]; });
      Object.assign(own.g, {turn: 0, phase: "roll", left: 1, die: 1, last: null, runs: 0, n: own.g.n + 1, toss: own.g.toss}, more);
      own.at = Date.now() + 400; openGame(); showGame(own.g);
    }, [at, more]);
    await ready(page);
  }
  /* Würfelt die gewünschte Zahl */
  const toss = (page, die) => page.evaluate(die => { const random = Rules.random; Rules.random = () => (die - 1) / 6 + .01; $("roll").click(); Rules.random = random; }, die);
  /* Die Zahl, die man wirklich sieht: die Seite, die in der Mitte des Würfels vorne liegt */
  const face = page => page.evaluate(() => { const d = $("die"), r = d.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest(".side"); return hit && d.contains(hit) ? +hit.className.match(/f(\d)/)[1] : null; });
  const pawn = (page, player, k) => page.locator(`.pawn[data-i="${player * 4 + k}"]`);
  async function tap(page, locator) { const r = await locator.boundingBox(); await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); }
  /* Misst während einer Fahrt je Bild Maßstab, Ort des Steins in Feldern und ob er im Ausschnitt ist */
  const record = (page, i) => page.evaluate(i => {
    window.track = [];
    const look = () => {
      const world = $("world").getBoundingClientRect(), field = $("field").getBoundingClientRect(), r = document.querySelector(`.pawn[data-i="${i}"]`).getBoundingClientRect(), cell = world.width / 11.8;
      const x = r.left + r.width / 2, y = r.bottom - cell * .3;
      track.push({scale: new DOMMatrix(getComputedStyle($("world")).transform).a, x: (x - world.left) / cell - .4, y: (y - world.top) / cell - .4,
        inside: x >= field.left - 1 && x <= field.right + 1 && y >= field.top - 1 && y <= field.bottom + 1,
        edge: world.left > field.left + 1 || world.top > field.top + 1 || world.right < field.right - 1 || world.bottom < field.bottom - 1});
      if (track.length < 600) window.tracking = requestAnimationFrame(look);
    };
    look();
  }, i);
  const recorded = page => page.evaluate(() => { cancelAnimationFrame(window.tracking); return track; });

  try {
    if (!part || part === "allein") {
      let page;
      await step("Start mit einem und mit drei Bots", async () => {
        page = await device("Allein");
        await solo(page, 1); assert.equal((await g(page)).cast.length, 2); for (const id of ["#menu", "#leave-game"]) assert.equal(await page.locator(id).isVisible(), false, id); await page.click("#settings-open"); await page.click("#end"); await page.locator("#path").waitFor();
        await page.click("#path-back"); await page.click("#solo-go"); await page.locator("#solo-options input").nth(2).evaluate(e => e.click()); await page.click("#solo-start"); await page.click("#confirm-yes, dialog[open] button:not(.second):not([data-close])").catch(() => {});
        await page.locator("#game").waitFor(); assert.equal((await g(page)).cast.length, 4);
        assert.equal(await page.locator(".pawn:not([hidden])").count(), 16); assert.equal(await page.locator(".sign:not([hidden])").count(), 4);
      });
      await step("Der Würfel fällt und zeigt die gewürfelte Zahl, vorher steht sie nirgends", async () => {
        await setUp(page, [[5, 12, -1, -1]]);
        await toss(page, 3);
        const falling = await page.evaluate(() => [$("die").classList.contains("falling"), $("die").getAttribute("aria-label"), $("hint").textContent]);
        assert.deepEqual(falling, [true, T.dieRolling, T.rolling("", true)]);
        await ready(page); assert.equal(await face(page), 3); assert.equal((await g(page)).die, 3);
      });
      await step("Nur erlaubte Steine sind frei, ein Tipp daneben oder auf fremde ändert nichts", async () => {
        const free = await page.locator(".pawn:not([disabled]):not([hidden])").evaluateAll(list => list.map(e => +e.dataset.i));
        assert.deepEqual(free, [0, 1]); const n = (await g(page)).n;
        const r = await page.locator("#field").boundingBox(); await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
        await tap(page, pawn(page, 2, 0)); await wait(300); assert.equal((await g(page)).n, n);
      });
      await step("Die Kamera folgt dem Stein Feld für Feld und kehrt zurück", async () => {
        await setUp(page, [[3, 20, -1, -1]]); await toss(page, 5); await ready(page);
        await record(page, 0); await tap(page, pawn(page, 0, 0)); await wait(700); await shot(page, "fahrt"); await ready(page);
        const track = await recorded(page);
        assert.ok(Math.max(...track.map(s => s.scale)) > .97, "herangezoomt"); assert.ok(Math.abs(track.at(-1).scale - 1 / 2.2) < .01, "Gesamtansicht");
        assert.ok(track.every(s => s.inside), "Stein im Bild"); assert.ok(track.every(s => !s.edge), "kein Rand außerhalb des Bretts");
        const squares = await page.evaluate(() => [...document.querySelectorAll("#world .way")].map(c => [+c.getAttribute("cx"), +c.getAttribute("cy")]));
        assert.equal(squares.length, 40);
        const path = [[4.5, 7.5], [4.5, 6.5], [3.5, 6.5], [2.5, 6.5], [1.5, 6.5], [.5, 6.5]];
        let from = 0;
        for (const [x, y] of path) { const at = track.findIndex((s, i) => i >= from && Math.hypot(s.x - x, s.y - y) < .45); assert.ok(at >= 0, `Feld ${x} ${y}`); from = at; }
        assert.equal((await g(page)).cast[0].at[0], 8);
      });
      await step("Ein Rauswurf endet im Haus, der geschlagene Stein wartet bis zum Aufprall", async () => {
        await setUp(page, [[3, 20, -1, -1], [38, -1, -1, -1]]); await toss(page, 5); await ready(page);
        const home = () => page.evaluate(() => { const r = document.querySelector('.pawn[data-i="4"]').getBoundingClientRect(), w = $("world").getBoundingClientRect(); return [(r.left - w.left) / w.width, (r.top - w.top) / w.height]; });
        const before = await home();
        await tap(page, pawn(page, 0, 0)); await wait(500); const during = await home();
        assert.ok(Math.hypot(during[0] - before[0], during[1] - before[1]) < .02, "steht noch auf seinem Feld");
        await wait(900); await shot(page, "rauswurf"); await ready(page);
        assert.equal((await g(page)).cast[1].at[0], -1); assert.equal(await page.getAttribute('.pawn[data-i="4"]', "data-at"), "-1");
        const after = await home(); assert.ok(Math.hypot(after[0] - before[0], after[1] - before[1]) > .2, "liegt im Haus");
        assert.match(await page.textContent("#hint"), /raus/);
      });
      await step("Ein einziger Zug läuft von selbst", async () => {
        await setUp(page, [[5, -1, -1, -1]]); await toss(page, 3); await until(async () => (await g(page)).runs === 1, "Zug");
        assert.equal((await g(page)).cast[0].at[0], 8);
      });
      await step("Neuladen setzt fort, Wischen nach rechts bleibt in der Partie, „Runde beenden“ führt zurück", async () => {
        await page.evaluate(() => { own.at = Date.now() + 1e9; keepTable(); }); const at = JSON.stringify((await g(page)).cast.map(p => p.at));
        await page.reload(); await loaded(page); await page.click("#solo-go"); await page.click("#solo-resume"); await page.locator("#game").waitFor();
        assert.equal(JSON.stringify((await g(page)).cast.map(p => p.at)), at);
        const cdp = await page.context().newCDPSession(page), touch = (type, x) => cdp.send("Input.dispatchTouchEvent", {type, touchPoints: x === undefined ? [] : [{x, y: 300}]});
        await touch("touchStart", 20); for (let n = 1; n <= 10; n++) { await touch("touchMove", 20 + 30 * n); await wait(16); } await touch("touchEnd"); await wait(500);
        assert.ok(await page.locator("#game").isVisible());
        await page.click("#settings-open"); await page.click("#end"); await page.locator("#path").waitFor(); await page.click("#solo-resume"); await page.locator("#game").waitFor();
      });
      await step("Reduzierte Bewegung: keine Fahrt", async () => {
        await page.emulateMedia({reducedMotion: "reduce"}); await setUp(page, [[3, 20, -1, -1]]); await toss(page, 5); await ready(page); await wait(500); await tap(page, pawn(page, 0, 0));
        await wait(100); assert.equal(await page.evaluate(() => [$("field"), $("mat")].flatMap(e => e.getAnimations({subtree: true})).length), 0); assert.equal((await g(page)).cast[0].at[0], 8);
        assert.equal(await page.locator("#world .mark").count(), 1, "Zielfeld bleibt kurz markiert"); await until(async () => !await page.locator("#world .mark").count(), "Markierung verschwindet");
        await page.emulateMedia({reducedMotion: "no-preference"});
      });
      await step("Partie bis zur Siegerehrung und noch einmal", async () => {
        await setUp(page, [[43, 42, 41, 38]]); await toss(page, 2); await page.locator("#result[open]").waitFor();
        assert.equal(await page.locator("#ranking .row").count(), 4); assert.equal(await page.textContent("#result-title"), "Du hast gewonnen!"); await wait(900); await shot(page, "ergebnis");
        await page.click("#again"); await page.locator("#game").waitFor(); assert.ok((await g(page)).cast.every(p => p.at.every(a => a === -1)));
      });
      await page.context().close();
    }

    if (!part || part === "aussehen") {
      await step("Passt in alle Bildschirmgrößen", async () => {
        for (const [width, height] of [[360, 640], [640, 360], [320, 568]]) {
          const size = `${width}x${height}`, page = await device(size, {viewport: {width, height}, isMobile: true});
          await solo(page, 3); await setUp(page, [[3, 19, 42, -1], [38, 5, -1, -1], [0, 43, -1, -1], [33, 40, -1, -1]]); await wait(600);
          const bad = () => page.evaluate(() => {
            const out = [], box = e => e.getBoundingClientRect(), parts = ["field", "mat", "hint", "roll", "who", "settings-open"].map(id => [id, box($(id))]);
            if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight) out.push("Seite rollt");
            for (const [i, [a, r]] of parts.entries()) {
              if (r.left < 0 || r.top < 0 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5) out.push(`${a} liegt außerhalb`);
              for (const [b, s] of parts.slice(i + 1)) if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 2 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 2) out.push(`${a} überlappt ${b}`);
            }
            const field = box($("field")), circles = [...document.querySelectorAll("#world .way, #world .goal, #world .yard")];
            if (circles.length !== 72) out.push(`${circles.length} Felder`);
            for (const e of [...circles, ...document.querySelectorAll(".sign:not([hidden])")]) { const r = box(e); if (r.left < field.left - 1 || r.top < field.top - 1 || r.right > field.right + 1 || r.bottom > field.bottom + 1) out.push(`${e.getAttribute("class")} außerhalb des Felds`); }
            for (const e of document.querySelectorAll(".sign:not([hidden])")) { if (e.scrollWidth > e.clientWidth && getComputedStyle(e).textOverflow !== "ellipsis") out.push("Name abgeschnitten"); if (box(e).height < 12) out.push("Schild zu klein"); }
            for (const e of document.querySelectorAll(".pawn:not([hidden])")) if (box(e).top < field.top - .5) out.push("Stein oben abgeschnitten");
            if (box($("roll")).height < 63) out.push("Knopf zu niedrig");
            if ($("roll").scrollWidth > $("roll").clientWidth) out.push("Knopf läuft über");
            return out;
          });
          assert.deepEqual(await bad(), [], size); await shot(page, `${size}-brett`);
          await toss(page, 5); await ready(page); assert.deepEqual(await bad(), [], `${size} gewürfelt`); await shot(page, `${size}-gewuerfelt`);
          await tap(page, pawn(page, 0, 0)); await wait(750); await shot(page, `${size}-fahrt`); await ready(page);
          await setUp(page, [[43, 42, 41, 38]]); await toss(page, 2); await page.locator("#result[open]").waitFor(); await wait(1200); await shot(page, `${size}-ende`);
          await page.context().close();
        }
      });
      await step("Quer führt Wischen neben dem Spiel nicht aus der Partie", async () => {
        const page = await device("Quer", {viewport: {width: 844, height: 390}, isMobile: true}); await solo(page, 1); await wait(600);
        const cdp = await page.context().newCDPSession(page), touch = (type, x) => cdp.send("Input.dispatchTouchEvent", {type, touchPoints: x === undefined ? [] : [{x, y: 200}]});
        assert.ok((await page.locator("#game").boundingBox()).x > 10, "neben dem Spiel ist Platz");
        await touch("touchStart", 5); for (let n = 1; n <= 10; n++) { await touch("touchMove", 5 + 40 * n); await wait(16); } await touch("touchEnd"); await wait(600);
        assert.ok(await page.locator("#game").isVisible()); await page.context().close();
      });
      await step("Die Schrift lädt und kennt jedes Zeichen der Texte", async () => {
        const page = await device("Schrift"); assert.ok(await page.evaluate(async () => { await document.fonts.load('700 16px "Comic Relief"', "Würfel"); return document.fonts.check('700 16px "Comic Relief"', "Würfel"); }));
        const ranges = [...read("wuerfeln/schrift.css").matchAll(/unicode-range:\s*([^;}]+)/g)].flatMap(m => m[1].split(",").map(s => s.trim().slice(2).split("-").map(h => parseInt(h, 16))));
        const all = await page.evaluate(() => { const out = [], walk = v => { if (typeof v === "string") out.push(v); else if (typeof v === "function") { for (const a of [[3, 5], ["Anna", "Ben"], [["Anna"], 2]]) try { walk(v(...a)); } catch (e) {} } else if (v && typeof v === "object") Object.values(v).forEach(walk); }; walk(T); return out.join("").replace(/<[^>]*>|&\w+;/g, ""); });
        assert.deepEqual([...new Set(all)].filter(c => c >= " " && !ranges.some(([a, b = a]) => c.codePointAt(0) >= a && c.codePointAt(0) <= b)), []);
        await page.context().close();
      });
    }

    if (!part || part === "zusammen") {
      let anna, ben;
      const view = page => page.evaluate(() => shown && JSON.stringify([shown.n, shown.die, shown.cast.map(p => p.at)]));
      const together = what => until(async () => { const v = await Promise.all([anna, ben].map(view)); return v[0] && v[0] === v[1]; }, what);
      const table = () => anna.evaluate(() => room.game.table.g);
      await step("Zwei Geräte per Link", async () => {
        anna = await device("Anna"); await anna.click("#multi-go"); await anna.click("#be-host"); await anna.fill("#name", "Anna"); await anna.click("#create");
        await anna.waitForFunction(() => net?.ready);
        await anna.click("#invite-open"); await anna.locator("#qr svg").waitFor(); const link = await anna.evaluate(() => inviteLink()); await anna.keyboard.press("Escape");
        ben = await device("Ben", {at: link}); await ben.fill("#name", "Ben"); await ben.click("#enter");
        await until(async () => await ben.locator("#people-card").isVisible() || await anna.locator("#requests .card button:not(.second)").count() && !await anna.locator("#requests .card button:not(.second)").first().click(), "Aufnahme");
        await ben.locator("#people-card").waitFor(); await ben.click("#ready"); await until(() => anna.locator("#start-race").isEnabled(), "alle bereit"); await anna.click("#start-race");
        for (const p of [anna, ben]) await p.locator("#game").waitFor();
        await anna.evaluate(() => { const t = room.game.table; t.g.cast.sort((a, b) => a.id - b.id); t.g.cast[0].at = [3, 20, -1, -1]; t.g.left = 1; t.g.n++; t.at = Date.now() + 500; moved(); }); await together("gleicher Stand");
      });
      await step("Eine fremde Tat ändert nichts, beide sehen dieselbe Fahrt", async () => {
        await ready(anna); await ready(ben);
        assert.ok(await ben.locator("#roll").isDisabled());
        const before = JSON.stringify(await table()); await ben.evaluate(() => net.act({do: "roll", n: seen.n})); await wait(700); assert.equal(JSON.stringify(await table()), before);
        await toss(anna, 5); await together("Wurf bei beiden"); await ready(anna);
        const fly = page => page.waitForFunction(() => $("world").getAnimations().length > 0);
        const both = Promise.all([fly(anna), fly(ben)]); await tap(anna, pawn(anna, 0, 0)); await both; await together("Zug bei beiden");
        assert.equal((await table()).cast[0].at[0], 8);
      });
      await step("Ben lädt neu und ist mit demselben Stand zurück", async () => {
        await anna.evaluate(() => { room.game.table.at = Date.now() + 1500; }); await together("vor dem Neuladen");
        await ben.reload(); await loaded(ben); await ben.click("#resume-go"); await ben.locator("#game").waitFor(); await together("derselbe Stand");
      });
      let benId;
      await step("Ben bleibt weg und wird vertreten, dann kommt er wieder", async () => {
        benId = await ben.evaluate(() => me); const context = ben.context(); await ben.close();
        const auto = () => anna.evaluate(id => room.game.table.g.cast.find(p => p.id === id).auto, benId);
        await until(async () => { await anna.evaluate(id => { const off = room.game.table.off; if (off[id]) off[id] = Date.now() - 41000; }, benId); return auto(); }, "vertreten", 40000);
        ben = watch(await context.newPage(), "Ben"); await ben.goto(`${url}rauswurf/`); await loaded(ben); await ben.click("#resume-go"); await ben.locator("#game").waitFor();
        await until(async () => !await auto(), "wieder selbst");
      });
      await step("Wer untätig war, meldet sich mit einem Tipp zurück, ohne zu würfeln", async () => {
        for (const [name, page] of [["Ben", ben], ["Anna", anna]]) {
          assert.equal(await page.locator("#leave-game").isVisible(), false);
          const id = await page.evaluate(() => me), auto = () => anna.evaluate(id => room.game.table.g.cast.find(p => p.id === id).auto, id);
          if (name === "Anna") { await anna.reload(); await loaded(anna); await anna.click("#resume-go"); await anna.locator("#game").waitFor(); await anna.waitForFunction(() => net?.ready); }
          await anna.evaluate(id => { const t = room.game.table; t.g.phase = "roll"; t.g.turn = t.g.cast.findIndex(p => p.id === id); t.g.left = 1; t.g.last = null; t.g.runs = 0; t.g.n++; t.idle = [id]; t.g.cast[t.g.turn].auto = true; t.at = Date.now() + 1e9; moved(); }, id);
          await until(async () => await page.textContent("#hint") === T.botPlays, `${name}: Hinweis`);
          await wait(500); const before = (await table()).toss; await tap(page, page.locator("#roll"));
          await until(async () => !await auto(), `${name}: zurück`); await wait(500); assert.equal((await table()).toss, before, `${name}: nicht gewürfelt`);
          await until(async () => await page.textContent("#hint") !== T.botPlays, `${name}: Hinweis weg`);
          await anna.evaluate(() => { room.game.table.at = Date.now() + 500; });
        }
        await wait(700); // Kurz nach dem Wecken zählt noch kein Wurf
      });
      await step("Ende bei beiden", async () => {
        await ready(anna);
        await anna.evaluate(() => { const t = room.game.table, g = t.g; g.cast[0].at = [43, 42, 41, 38]; g.cast[1].at = [-1, -1, -1, -1]; Object.assign(g, {turn: 0, phase: "roll", left: 1, die: 1, last: null, runs: 0, n: g.n + 1}); t.at = Date.now() + 500; moved(); });
        await together("Endlage"); await ready(anna); await toss(anna, 2);
        for (const p of [anna, ben]) await p.locator("#result[open]").waitFor();
        assert.equal(await ben.locator("#ranking .row").count(), 2);
      });
    }
    console.log("Alles bestanden");
  } catch (e) {
    console.error(e); if (problems.length) console.error(problems); process.exitCode = 1;
  } finally { await browser.close(); server.close(); }
})();
