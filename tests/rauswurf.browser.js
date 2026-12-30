/* Rauswurf im echten Browser prüfen: node tests/rauswurf.browser.js [Ordner für Bilder] [allein|russisch|aussehen|zusammen]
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
      Object.assign(own.g, {turn: 0, phase: "roll", last: null, runs: 0, n: own.g.n + 1}, own.g.rule ? {first: 0, dice: [1, 1], used: [false, false], eyes: null, gift: null} : {left: 1, die: 1}, more);
      own.at = Date.now() + 400; openGame(); showGame(own.g);
    }, [at, more]);
    await ready(page);
  }
  /* Würfelt die gewünschten Zahlen */
  const toss = (page, ...dice) => page.evaluate(dice => { const random = Rules.random; let i = 0; Rules.random = () => (dice[i++ % dice.length] - 1) / 6 + .01; $("roll").click(); Rules.random = random; }, dice);
  /* Die Zuganzeige: Zielfelder, die des gewählten Würfels kräftig, und Schlagringe */
  const reach = page => page.evaluate(() => {
    const mid = e => [+e.getAttribute("cx"), +e.getAttribute("cy")].join(), all = q => [...document.querySelectorAll(q)];
    return {marks: all("#world .mark").length, main: all("#world .mark:not(.other)").map(mid).sort(), strikes: all("#world .strike").map(e => mid(e.firstChild)), trails: all("#world .reach").length, can: all(".pawn.can").map(e => +e.dataset.i)};
  });
  /* Tipp auf die Mitte des Zielfelds, das der Stein k mit dem Würfel d erreicht */
  const tapGoal = async (page, k, d = 0) => {
    /* Die Markierungen stehen in der Reihenfolge der Möglichkeiten */
    const r = await page.evaluate(([k, d]) => { const i = Rules.options(shown).findIndex(o => o.k === k && o.d === d), r = document.querySelectorAll("#world .mark")[i].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [k, d]);
    await page.mouse.click(...r);
  };
  /* Merkt sich, wie lange jeder Hinweis stand */
  const listen = page => page.evaluate(() => { const hint = $("hint"), log = window.hints = []; new MutationObserver(() => log.push([performance.now(), hint.textContent])).observe(hint, {childList: true, characterData: true, subtree: true}); });
  const stood = (page, text) => page.evaluate(text => window.hints.reduce((sum, [at, said], i, all) => sum + (said === text ? (all[i + 1]?.[0] ?? performance.now()) - at : 0), 0), text);
  /* Wo Seite oder Brett nicht passen */
  const bad = page => page.evaluate(() => {
    const out = [], box = e => e.getBoundingClientRect(), parts = ["field", "mat", "roll", "who", "settings-open"].map(id => [id, box($(id))]);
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
    for (const e of document.querySelectorAll(".pawn.held .hop")) { const r = box(e); if (r.left < field.left || r.right > field.right || r.bottom > field.bottom) out.push("Gefangener außerhalb"); for (const sign of document.querySelectorAll(".sign:not([hidden])")) { const s = box(sign); if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 2 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 4) out.push("Gefangener unter Schild"); } }
    for (const e of document.querySelectorAll(".die:not([hidden])")) if (box(e).width < 48) out.push("Würfel zu klein");
    if (box($("roll")).height < 63) out.push("Knopf zu niedrig");
    if ($("roll").scrollWidth > $("roll").clientWidth) out.push("Knopf läuft über");
    return out;
  });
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
        edge: world.left > field.left + 1 || world.top > field.top + 1 || world.right < field.right - 1 || /* Nach unten füllt das Bild erst beim vollen Zoom das hohe Fenster */
        world.width > field.width * 2.199 && world.bottom < field.bottom - 1});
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
      await step("Zielfelder mit Spur, ein Schlag mit Ring und Zeichen, nur wer handeln muss sieht sie", async () => {
        await setUp(page, [[3, 20, -1, -1], [38, -1, -1, -1]]);
        assert.equal((await reach(page)).marks, 0, "vor dem Wurf nichts");
        await toss(page, 5); await ready(page);
        const seen = await reach(page);
        assert.equal(seen.marks, 2); assert.equal(seen.trails, 2); assert.equal(seen.strikes.length, 1); assert.ok(seen.main.includes(seen.strikes[0]));
        await shot(page, "schlag-moeglich");
        await page.emulateMedia({reducedMotion: "reduce"});
        assert.equal((await reach(page)).strikes.length, 1); assert.ok(await page.locator("#world .strike .ring").isVisible()); assert.ok(await page.locator("#world .alarm").isVisible());
        assert.equal(await page.evaluate(() => $("field").getAnimations({subtree: true}).length), 0);
        await page.emulateMedia({reducedMotion: "no-preference"});
        /* Der einzige Zug ist zu sehen, bevor er von selbst läuft */
        await setUp(page, [[5, -1, -1, -1], [38, -1, -1, -1]]); await toss(page, 3); await ready(page);
        assert.equal((await reach(page)).marks, 1); assert.equal((await g(page)).runs, 0);
        await until(async () => (await g(page)).runs === 1, "Zug");
        /* Bei Bots gibt es keine Anzeige */
        await setUp(page, [[5, -1, -1, -1], [8, -1, -1, -1]], {turn: 1}); await until(async () => (await g(page)).phase !== "roll", "Bot würfelt"); await ready(page);
        assert.equal((await reach(page)).marks, 0);
      });
      await step("Ein Tipp aufs Zielfeld zieht den richtigen Stein, nicht den näheren", async () => {
        await setUp(page, [[10, 12, 43, 42]]); await toss(page, 3); await ready(page);
        await tapGoal(page, 0); await until(async () => (await g(page)).runs === 1, "Zug");
        assert.deepEqual((await g(page)).cast[0].at, [13, 12, 43, 42]);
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
      await step("Die Kamera kommt nur beim eigenen Stein und wenn er geschlagen wird", async () => {
        const zooms = async (at, more) => {
          await setUp(page, at, {turn: 1, phase: "rolled", toss: 1, ...more});
          await page.evaluate(() => { own.at = 0; }); await page.waitForFunction(() => document.querySelector('.pawn[data-i="4"]').getAnimations().length > 0);
          const count = await page.evaluate(() => $("world").getAnimations().length);
          if (at[0][0] === 8) {
            /* Kurz vor der Ankunft: noch herangezoomt, die marschierende Figur im Bild */
            await page.waitForFunction(() => { const a = document.querySelector('.pawn[data-i="0"]').getAnimations()[0]; return a && a.currentTime > a.effect.getTiming().duration - 500; });
            const [zoom, seen] = await page.evaluate(() => { const r = document.querySelector('.pawn[data-i="0"]').getBoundingClientRect(), f = $("field").getBoundingClientRect(); return [new DOMMatrix(getComputedStyle($("world")).transform).a, r.left > f.left - 2 && r.right < f.right + 2 && r.top > f.top - r.height / 2 && r.bottom < f.bottom + 2]; });
            assert.ok(zoom > .98 && seen, `Kamera folgt dem Marsch (${zoom}, ${seen})`); await shot(page, "marsch");
          }
          await ready(page); await page.evaluate(() => { own.at = Date.now() + 1e9; });
          return count;
        };
        assert.equal(await zooms([[20, -1, -1, -1], [3, -1, -1, -1]], {die: 5}), 0, "fremder Zug in der Gesamtansicht");
        /* Der Gegner steht fünf Felder hinter dem eigenen Stein, je nach seiner Ecke */
        const behind = await page.evaluate(() => (48 - (own.g.cast.length === 2 ? 20 : 10) - 5) % 40);
        assert.equal(await zooms([[8, -1, -1, -1], [behind, -1, -1, -1]], {die: 5}), 1, "der eigene Stein wird geschlagen");
        assert.equal((await g(page)).cast[0].at[0], -1);
      });
      await step("Ein Rauswurf endet im Haus: erst die Wolke, dann läuft der geschlagene Stein heim", async () => {
        await setUp(page, [[3, 20, -1, -1], [38, -1, -1, -1]]); await toss(page, 5); await ready(page);
        const home = () => page.evaluate(() => { const r = document.querySelector('.pawn[data-i="4"]').getBoundingClientRect(), w = $("world").getBoundingClientRect(); return [(r.left - w.left) / w.width, (r.top - w.top) / w.height]; });
        const before = await home();
        await tap(page, pawn(page, 0, 0)); await wait(500); const during = await home();
        assert.ok(Math.hypot(during[0] - before[0], during[1] - before[1]) < .02, "steht noch auf seinem Feld");
        assert.ok(await page.evaluate(() => document.querySelector('.pawn[data-i="4"]').getAnimations()[0].effect.getKeyframes().length > 4), "Feld für Feld");
        await page.waitForFunction(() => getComputedStyle(document.querySelector(".brawl")).visibility === "visible"); await wait(500); await shot(page, "rauswurf"); await ready(page);
        assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".brawl")).visibility), "hidden", "Wolke verzogen");
        assert.equal((await g(page)).cast[1].at[0], -1); assert.equal(await page.getAttribute('.pawn[data-i="4"]', "data-at"), "-1");
        const after = await home(); assert.ok(Math.hypot(after[0] - before[0], after[1] - before[1]) > .2, "liegt im Haus");
        assert.match(await page.textContent("#hint"), /raus/);
      });
      await step("Der Knopf leuchtet, wenn man würfeln darf, sonst ist er blass", async () => {
        const look = () => page.evaluate(() => [getComputedStyle($("roll")).animationName, +getComputedStyle($("roll")).opacity < 1, $("hint").hidden, $("who-round").hidden]);
        await setUp(page, [[5, 20, -1, -1]]); assert.deepEqual(await look(), ["glow", false, true, false]);
        await toss(page, 3); await ready(page); await wait(200); assert.deepEqual(await look(), ["none", true, false, true]);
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

    if (!part || part === "russisch") {
      let page;
      const me = () => page.evaluate(() => own.g.cast.find(p => p.id === 0));
      const hold = () => page.evaluate(() => { own.at = Date.now() + 1e9; });
      const wants = (name, value) => page.locator(`#path [name^="${name}"][value^="${value}"]`).evaluate(e => e.click());
      await step("Regel, Tier und Farbe wählen, Neuladen behält alles", async () => {
        page = await device("Russisch", {viewport: {width: 360, height: 640}, isMobile: true});
        await page.click("#solo-go"); await wants("solo-rule", "russian"); await wants("solo-bots", "1"); await wants("pet", "krabbe"); await wants("hue", "2");
        await page.reload(); await loaded(page); await page.click("#solo-go");
        assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#path input:checked")].map(e => e.value).sort()), ["1", "2", "krabbe2", "russian"]);
        await shot(page, "auswahl");
        await page.click("#solo-start"); await page.locator("#game").waitFor();
        assert.equal((await g(page)).rule, "russian"); const p = await me(); assert.deepEqual([p.pet, p.tint], ["krabbe", 2]);
        await page.evaluate(() => { own = null; keepTable(); });
        await page.reload(); await loaded(page); await page.click("#solo-go"); await wants("hue", "0"); await page.click("#solo-start"); await page.locator("#game").waitFor();
      });
      await step("Gespeicherte Partien aus Version 1 und 2 lassen sich fortsetzen", async () => {
        const context = await browser.newContext({viewport: {width: 360, height: 640}, locale: "de-DE"}), old = watch(await context.newPage(), "Alt");
        await old.goto(`${url}rauswurf/`); await loaded(old);
        for (const [version, rule] of [[1, undefined], [2, "russian"]]) {
          await old.evaluate(([version, rule]) => {
            const t = Lead.open({people: [{id: 0, name: "Du", pet: version === 1 ? "krone" : "papagei0"}], bots: 1, rule});
            for (const p of t.g.cast) p.pet = p.bot ? "" : version === 1 ? "krone" : "papagei";
            /* Diese Felder gibt es erst seit Version 3 */
            delete t.g.open; delete t.g.then;
            localStorage.setItem("rauswurf-allein", JSON.stringify({version, t}));
          }, [version, rule]);
          await old.reload(); await loaded(old); await old.click("#solo-go");
          assert.equal(await old.textContent("#open-note"), T.openNote(rule ? T.russian : T.classic, 1), `Version ${version}`);
          await old.click("#solo-resume"); await old.locator("#game").waitFor(); await ready(old);
          assert.equal(await old.evaluate(() => own.g.rule), rule); assert.equal(await old.locator(".pawn:not([hidden])").count(), 8); assert.equal(await old.locator(".pawn:not([hidden]) svg").count(), 8);
        }
        await context.close();
      });
      await step("Anfangswurf: Gleichstand wird gezeigt, dann beginnt der Richtige", async () => {
        await ready(page); await hold();
        const bot = value => page.evaluate(value => { const random = Rules.random; Rules.random = () => (value - 1) / 6 + .01; own.at = 0; Lead.tick(own); Rules.random = random; own.at = Date.now() + 1e9; soloMoved(); }, value);
        const after = async () => { await page.evaluate(() => { own.at = 0; Lead.tick(own); own.at = Date.now() + 1e9; soloMoved(); }); await ready(page); };
        await toss(page, 4); await ready(page); assert.equal(await face(page), 4); assert.equal(await page.textContent("#hint"), T.eyeThrown("", 4, true)); assert.ok(await page.locator("#die2").isHidden());
        await after(); await bot(4); await ready(page); assert.equal(await face(page), 4); assert.match(await page.textContent(".sign.q0"), /^4 · /);
        await after(); assert.equal(await page.textContent("#hint"), T.tie); await shot(page, "gleichstand");
        await toss(page, 6); await ready(page); await after(); await bot(2); await ready(page); await after();
        assert.equal(await page.textContent("#hint"), T.starts("", true)); assert.equal((await g(page)).eyes, null); assert.equal((await g(page)).first, 0);
      });
      await step("Den Würfel wechseln ändert Ziele und Steine, zwei Steine ziehen mit je einem", async () => {
        await setUp(page, [[5, 20, -1, -1], [-1, -1, -1, -1]]); await toss(page, 3, 5); await ready(page);
        const shownDie = () => page.evaluate(() => [...document.querySelectorAll(".die:not([hidden])")].map(e => +e.dataset.value));
        assert.deepEqual(await shownDie(), (await g(page)).dice);
        const first = await reach(page), n = (await g(page)).n;
        assert.equal(first.marks, 4); assert.equal(first.main.length, 2); assert.equal(await page.getAttribute("#die", "aria-pressed"), "true");
        await shot(page, "zwei-wuerfel");
        await tap(page, page.locator("#die2")); await wait(200);
        assert.notDeepEqual((await reach(page)).main, first.main); assert.equal((await g(page)).n, n); assert.equal(await page.getAttribute("#die2", "aria-pressed"), "true");
        await tap(page, pawn(page, 0, 0)); await until(async () => (await g(page)).runs === 1, "erster Zug"); await until(async () => (await g(page)).phase === "rolled", "Rest"); await ready(page);
        assert.equal((await me()).at[0], 10);
        assert.match(await page.getAttribute("#die2", "class"), /used/); assert.equal(await page.getAttribute("#die2", "role"), "img");
        await tap(page, pawn(page, 0, 1)); await until(async () => (await g(page)).turn === 1, "Zugende");
        assert.equal((await me()).at[1], 23); await hold();
      });
      await step("Ein Tipp auf den Stein oder sein Ziel nimmt den passenden Würfel, nie den Nachbarn", async () => {
        const moved = async () => { await until(async () => (await g(page)).runs === 1, "Zug"); await hold(); return (await me()).at; };
        await setUp(page, [[0, 1, -1, 6], [-1, -1, -1, -1]]); await toss(page, 1, 5); await ready(page);
        assert.ok(!(await reach(page)).can.includes(0), "Stein 0 geht nur mit dem zweiten Würfel");
        await tap(page, pawn(page, 0, 0)); assert.deepEqual(await moved(), [5, 1, -1, 6]);
        await setUp(page, [[0, 1, -1, 6], [-1, -1, -1, -1]]); await toss(page, 1, 5); await ready(page);
        await tapGoal(page, 0, 1); assert.deepEqual(await moved(), [5, 1, -1, 6]);
      });
      await step("Schlagen: Der Stein liegt danach sichtbar beim Fänger", async () => {
        await setUp(page, [[5, 15, -1, -1], [28, -1, -1, -1]]); await toss(page, 3, 1); await ready(page);
        assert.equal((await reach(page)).strikes.length, 1); await shot(page, "russisch-schlag");
        await listen(page); await tap(page, pawn(page, 0, 0)); await page.waitForFunction(() => shown.open === 0 && shown.phase === "rolled" && idle());
        assert.equal((await g(page)).cast[1].at[0], 28, "noch nicht geschlagen"); assert.equal(await page.textContent("#hint"), T.openHit); await shot(page, "schlag-offen");
        /* Ein anderer Stein nimmt den zweiten Würfel: erst gilt der Schlag, dann zieht er */
        await tap(page, pawn(page, 0, 1)); await until(async () => (await g(page)).cast[1].at[0] === -2, "gefangen"); await until(async () => (await g(page)).turn === 1, "Zugende"); await hold(); await ready(page);
        assert.deepEqual((await me()).at.slice(0, 2), [8, 16]);
        const caught = await page.evaluate(() => T.youCaptured(nameOf(own.g.cast[1])));
        assert.ok(await stood(page, caught) > 1000, "Gefangennahme lesbar");
        const held = page.locator('.pawn[data-i="4"]');
        assert.match(await held.getAttribute("class"), /held/); assert.match(await held.getAttribute("aria-label"), new RegExp(T.heldBy(""))); assert.ok(await held.isVisible());
        await shot(page, "gefangen");
      });
      await step("Allein weiter: auf dem Zwischenfeld kein Schlag, ein Tipp aufs Summenziel zieht mit beiden Würfeln", async () => {
        await setUp(page, [[5, 30, -1, -1], [28, -1, -1, -1]]); await toss(page, 3, 1); await ready(page);
        assert.equal(await page.locator("#world .total").count(), 2);
        const r = await page.evaluate(() => { const i = Rules.sums(shown).findIndex(s => s.k === 0), r = document.querySelectorAll("#world .total")[i].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
        await page.mouse.click(...r); await until(async () => (await g(page)).turn === 1, "beide Würfel"); await hold();
        assert.deepEqual([(await me()).at.slice(0, 2), (await g(page)).cast[1].at[0]], [[9, 30], 28]);
        /* Nur ein Stein draußen: beide Würfel laufen von selbst */
        await setUp(page, [[5, -1, -1, -1], [28, -1, -1, -1]]); await toss(page, 3, 1); await until(async () => (await g(page)).turn === 1, "von selbst"); await hold();
        assert.deepEqual([(await me()).at[0], (await g(page)).cast[1].at[0]], [9, 28]);
        /* Ein Tipp aufs Gefängnisdach kauft frei */
        await setUp(page, [[10, -3, -3, -1], [-1, -1, -1, -1]]); await toss(page, 6, 3); await ready(page);
        assert.equal(await page.getAttribute('.pawn[data-i="1"] .hop', "data-n"), "2");
        const roof = await page.locator("#world .jail .roof").boundingBox();
        await page.mouse.click(roof.x + roof.width / 2, roof.y + roof.height * .7); await until(async () => (await me()).at.filter(a => a === -3).length === 1, "freigekauft");
        await until(async () => (await g(page)).turn === 1, "Zugende"); await hold();
      });
      await step("Freikaufen durch Tippen, der Bot nutzt die 6 sofort, dann geht der eigene Rest", async () => {
        await setUp(page, [[10, -3, -1, -1], [-1, -1, -1, -1]]); await toss(page, 6, 3); await ready(page);
        assert.equal(await page.textContent("#roll"), T.rollDie);
        await listen(page); await tap(page, pawn(page, 0, 1));
        await page.waitForFunction(() => shown?.gift && $("hint").textContent === T.bought("", true));
        assert.match(await page.getAttribute("#mat", "class"), new RegExp(`p${(await g(page)).cast[1].tint}`)); assert.equal((await reach(page)).marks, 0);
        await until(async () => (await g(page)).turn === 1, "Zugende"); await hold();
        assert.ok(await stood(page, T.bought("", true)) > 1000, "Freikauf lesbar");
        const state = await g(page);
        assert.deepEqual([state.cast[0].at[0], state.cast[0].at[1], state.cast[1].at.filter(a => a === 0).length], [13, -1, 1]);
      });
      await step("„Verzichten“ erscheint nur, wenn allein das Freikaufen geht", async () => {
        await setUp(page, [[-3, 43, 42, 41], [-1, -1, -1, -1]]); await toss(page, 6, 3); await ready(page);
        assert.equal(await page.textContent("#roll"), T.skipBuy); assert.ok(await page.locator("#roll").isEnabled()); assert.equal(await page.textContent("#hint"), T.buyOrSkip);
        await shot(page, "verzichten"); await page.click("#roll"); await until(async () => (await g(page)).turn === 1, "verzichtet"); await hold();
        assert.equal((await me()).at[0], -3);
      });
      await step("Reduzierte Bewegung: keine Animation, der Freikauf wird markiert", async () => {
        await page.emulateMedia({reducedMotion: "reduce"});
        await setUp(page, [[10, -3, -1, -1], [-1, -1, -1, -1]]); await toss(page, 6, 3); await ready(page); await tap(page, pawn(page, 0, 1));
        await until(async () => await page.locator("#world .mark:not(.p0)").count() === 1, "Markierung", 3000);
        assert.equal(await page.evaluate(() => [$("field"), $("mat")].flatMap(e => e.getAnimations({subtree: true})).length), 0); assert.equal((await me()).at[1], -1);
        await page.context().close();
      });
      await step("Zwei Würfel und 12 Gefangene passen in alle Bildschirmgrößen", async () => {
        for (const [width, height] of [[360, 640], [640, 360], [320, 568]]) {
          const size = `${width}x${height}`, small = await device(size, {viewport: {width, height}, isMobile: true});
          await small.click("#solo-go"); await small.locator('[name="solo-rule"][value="russian"]').evaluate(e => e.click()); await small.locator('[name="solo-bots"][value="3"]').evaluate(e => e.click());
          await small.click("#solo-start"); await small.locator("#game").waitFor();
          await setUp(small, [[5, 20, -1, -1], [-2, -2, -2, -2], [-2, -2, -2, -2], [-2, -2, -2, -2]]); await wait(400);
          assert.equal(await small.locator(".pawn.held").count(), 12);
          /* Kleine Häuschen: nicht größer als ein Haus und nichts verdeckt */
          assert.deepEqual(await small.evaluate(() => {
            const box = e => e.getBoundingClientRect(), all = s => [...document.querySelectorAll(s)];
            const home = box(document.querySelector("#world .home"));
            return all("#world .jail").flatMap(j => {
              const a = box(j), hit = all("#world .way, #world .goal, #world .yard, .sign:not([hidden])").filter(e => { const b = box(e); return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1; });
              return [...hit.map(e => e.getAttribute("class")), ...a.width < home.width && a.height < home.height ? [] : ["zu groß"]];
            });
          }), [], size);
          await toss(small, 3, 5); await ready(small); assert.deepEqual(await bad(small), [], size); await shot(small, `${size}-russisch`);
          await small.context().close();
        }
      });
    }

    if (!part || part === "aussehen") {
      await step("Passt in alle Bildschirmgrößen", async () => {
        for (const [width, height] of [[360, 640], [640, 360], [320, 568]]) {
          const size = `${width}x${height}`, page = await device(size, {viewport: {width, height}, isMobile: true});
          await solo(page, 3); await setUp(page, [[3, 19, 42, -1], [38, 5, -1, -1], [0, 43, -1, -1], [33, 40, -1, -1]]); await wait(600);
          assert.deepEqual(await bad(page), [], size); await shot(page, `${size}-brett`);
          await toss(page, 5); await ready(page); assert.deepEqual(await bad(page), [], `${size} gewürfelt`); await shot(page, `${size}-gewuerfelt`);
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
      const view = page => page.evaluate(() => shown && JSON.stringify([shown.n, shown.die, shown.dice, shown.cast.map(p => [p.at, p.tint, p.pet])]));
      const together = what => until(async () => { const v = await Promise.all([anna, ben].map(view)); return v[0] && v[0] === v[1]; }, what);
      const table = () => anna.evaluate(() => room.game.table.g);
      await step("Zwei Geräte per Link", async () => {
        anna = await device("Anna"); await anna.click("#multi-go"); await anna.click("#be-host"); await anna.fill("#name", "Anna"); await anna.click("#create");
        await anna.waitForFunction(() => net?.ready);
        await anna.click("#invite-open"); await anna.locator("#qr svg").waitFor(); const link = await anna.evaluate(() => inviteLink()); await anna.keyboard.press("Escape");
        ben = await device("Ben", {at: link}); await ben.fill("#name", "Ben"); await ben.click("#enter");
        await until(async () => await ben.locator("#people-card").isVisible() || await anna.locator("#requests .card button:not(.second)").count() && !await anna.locator("#requests .card button:not(.second)").first().click(), "Aufnahme");
        await ben.locator("#people-card").waitFor();
        /* Beide wollen Rot, der Gast sieht seine wirkliche Farbe */
        await until(async () => await ben.locator('#pet-card .hues input:checked').getAttribute("value") === "1", "Farbe des Gasts");
        assert.deepEqual(await ben.locator('#pet-card .hues input:disabled').evaluateAll(list => list.map(e => e.value)), ["0"]);
        await shot(ben, "lobby-gast");
        await ben.click("#ready"); await until(() => anna.locator("#start-race").isEnabled(), "alle bereit"); await anna.click("#start-race");
        for (const p of [anna, ben]) await p.locator("#game").waitFor();
        await anna.evaluate(() => { const t = room.game.table; t.g.cast.sort((a, b) => a.id - b.id); t.g.cast[0].at = [3, 20, -1, -1]; t.g.left = 1; t.g.n++; t.at = Date.now() + 500; moved(); }); await together("gleicher Stand");
      });
      await step("Eine fremde Tat ändert nichts, beide sehen dieselbe Fahrt", async () => {
        await ready(anna); await ready(ben);
        assert.ok(await ben.locator("#roll").isDisabled());
        const before = JSON.stringify(await table()); await ben.evaluate(() => net.act({do: "roll", n: seen.n})); await wait(700); assert.equal(JSON.stringify(await table()), before);
        await toss(anna, 5); await together("Wurf bei beiden"); await ready(anna); await ready(ben);
        assert.ok((await reach(anna)).marks > 0); assert.equal((await reach(ben)).marks, 0, "nur wer handeln muss");
        /* Beide sehen den Stein laufen, die Kamera fährt nur bei der eigenen Person heran */
        const fly = page => page.waitForFunction(() => document.querySelector('.pawn[data-i="0"]').getAnimations().length > 0 && [$("world").getAnimations().length]);
        const both = Promise.all([fly(anna), fly(ben)]); await tap(anna, pawn(anna, 0, 0));
        assert.deepEqual(await Promise.all((await both).map(async h => (await h.jsonValue())[0])), [1, 0]); await together("Zug bei beiden");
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
      await step("Zu dritt: Wer später kommt, nimmt niemandem die angezeigte Farbe", async () => {
        await anna.click("#again"); await anna.locator("#options-card").waitFor(); await ben.locator("#people-card").waitFor();
        const link = await anna.evaluate(() => inviteLink());
        const cara = await device("Cara", {at: link}); await cara.fill("#name", "Cara");
        const mine = await ben.locator('#pet-card .hues input:checked').getAttribute("value");
        await cara.locator(`#join .hues input[value="${mine}"]`).evaluate(e => e.click()); await cara.click("#enter");
        await until(async () => await cara.locator("#people-card").isVisible() || await anna.locator("#requests .card button:not(.second)").count() && !await anna.locator("#requests .card button:not(.second)").first().click(), "Aufnahme");
        await until(async () => await cara.locator('#pet-card .hues input:checked').getAttribute("value") !== mine, "Cara bekommt eine andere");
        await wait(500); assert.equal(await ben.locator('#pet-card .hues input:checked').getAttribute("value"), mine);
        assert.equal(await ben.evaluate(() => localStorage.getItem(HUE)), null, "gespeichert wird nur die selbst gewählte");
        await cara.click("#leave-lobby"); await until(() => anna.evaluate(() => room.players.length === 2), "Cara ist weg"); await cara.context().close();
      });
      await step("Gast sieht das Regelwerk, wählt eine Farbe, und so beginnt die Partie", async () => {
        await anna.locator('[name="rule"][value="russian"]').evaluate(e => e.click());
        await until(async () => (await ben.textContent("#summary")).startsWith(T.russian), "Regelwerk beim Gast");
        await ben.locator('#pet-card .hues input[value="3"]').evaluate(e => e.click());
        await until(() => anna.evaluate(() => room.players[1].pet.endsWith("3")), "Farbwunsch beim Gastgeber");
        await ben.click("#ready"); await until(() => anna.locator("#start-race").isEnabled(), "alle bereit"); await anna.click("#start-race");
        for (const p of [anna, ben]) await p.locator("#game").waitFor();
        await together("gleicher Stand");
        const state = await table(); assert.equal(state.rule, "russian"); assert.deepEqual(state.cast.map(p => p.tint), [0, 3]);
      });
      await step("Gastgeber kauft frei, der Gast bekommt die 6, lädt neu und nutzt sie", async () => {
        await ready(anna);
        await anna.evaluate(() => {
          const t = room.game.table, g = t.g;
          g.cast[0].at = [10, -3, -1, -1]; g.cast[1].at = [-1, -1, -1, -1];
          Object.assign(g, {turn: 0, first: 0, phase: "roll", dice: [1, 1], used: [false, false], eyes: null, gift: null, last: null, runs: 0, n: g.n + 1}); t.at = Date.now() + 500; moved();
        });
        await together("Lage"); await ready(anna); await toss(anna, 6, 3); await together("Wurf"); await ready(anna);
        await tap(anna, pawn(anna, 0, 1));
        await ben.waitForFunction(() => shown?.gift && idle() && $("hint").textContent === T.giftYou);
        assert.ok((await reach(ben)).marks > 0); assert.equal((await reach(anna)).marks, 0); await shot(ben, "gast-bekommt-sechs");
        await ben.reload(); await loaded(ben); await ben.click("#resume-go"); await ben.locator("#game").waitFor(); await together("nach dem Neuladen");
        await ben.waitForFunction(() => shown?.gift && idle() && $("hint").textContent === T.giftYou);
        await tap(ben, pawn(ben, 1, 0));
        await until(async () => (await table()).cast[1].at[0] === 0, "Gast ist draußen");
        await until(async () => (await table()).turn === 1, "Restwürfel"); await together("beide gleich");
        assert.deepEqual((await table()).cast[0].at.slice(0, 2), [13, -1]);
      });
    }
    console.log("Alles bestanden");
  } catch (e) {
    console.error(e); if (problems.length) console.error(problems); process.exitCode = 1;
  } finally { await browser.close(); server.close(); }
})();
