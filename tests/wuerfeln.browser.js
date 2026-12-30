/* Würfeln im echten Browser prüfen: node tests/wuerfeln.browser.js [Ordner für Bilder] [allein|aussehen|zusammen]
   Ohne den zweiten Wert läuft alles nacheinander.
   Braucht Playwright mit Chromium. Der Vermittlungsserver wird nachgebaut, die Verbindung zwischen den Geräten ist echt. */
const {chromium} = require("playwright"), assert = require("node:assert/strict"), path = require("node:path"), {packOf, serve, read, broker} = require("./laden.js");
const shots = process.argv[2], part = process.argv[3], {T} = packOf(["gemeinsam/sprache/*.js", "wuerfeln/sprache/de.js"], "de");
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
  async function device(name, {at = `${url}wuerfeln/`, ...more} = {}) {
    const context = await browser.newContext({viewport: {width: 390, height: 745}, hasTouch: true, locale: "de-DE", ...more}), page = watch(await context.newPage(), name);
    await office.attach(context); await page.goto(at); await loaded(page); return page;
  }
  const shot = async (page, name) => { if (shots) await page.screenshot({path: path.join(shots, `${name}.png`)}); };
  const step = async (name, work) => { const t = Date.now(); await work(); assert.deepEqual(problems, [], name); console.log(`ok  ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };

  /* Allein: eine neue Partie, in der die eigene Person beginnt */
  async function solo(page, bots) {
    await page.click("#solo-go"); await page.locator("#solo-options input").nth(bots).evaluate(e => e.click()); await page.click("#solo-start");
    await page.locator("#game").waitFor();
    await page.evaluate(() => { own.g.cast.sort((a, b) => a.id - b.id); own.at = Date.now() + 700; openGame(); showGame(own.g); });
  }
  const g = page => page.evaluate(() => own.g);
  const toss = page => page.evaluate(() => own.g.toss);
  const settled = page => page.waitForFunction(() => !document.getAnimations().some(a => a.playState !== "finished"));
  const flying = page => page.evaluate(() => [...document.querySelectorAll(".die")].filter(d => d.getAnimations().some(a => !(a instanceof CSSTransition))).map(d => +d.dataset.i));
  /* Die Zahl, die man wirklich sieht: die Seite, die in der Mitte des Würfels vorne liegt */
  const faces = page => page.evaluate(() => [...document.querySelectorAll(".die")].map(d => { const r = d.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest(".side"); return hit && d.contains(hit) ? +hit.className.match(/f(\d)/)[1] : null; }));
  async function throwDice(page) {
    const before = await toss(page); await page.click("#roll"); await until(async () => await toss(page) === before + 1, "Wurf");
    const thrown = await flying(page); await settled(page); await until(() => page.evaluate(() => !$("keep").disabled), "Würfel liegen"); return thrown;
  }
  const hurry = page => page.evaluate(() => { window.hurry = setInterval(() => { if (own) own.at = 0; }, 100); });

  try {
    if (!part || part === "allein") {
      const page = await device("allein");
      await step("Start ohne Bots, mit 1 und 5 Bots, je Person eine Spalte", async () => {
        for (const bots of [0, 1, 5]) {
          await solo(page, bots); assert.equal(await page.locator("#block thead th").count(), bots + 2, `${bots} Bots`);
          await page.evaluate(() => $("menu").click()); await page.locator("#path").waitFor(); await page.click("#path-back"); await page.locator("#mode").waitFor();
          await page.evaluate(() => { own = null; keepTable(); });
        }
      });
      await step("Würfeln, behalten, zurücklegen, höchstens dreimal", async () => {
        await solo(page, 2); assert.equal(await page.locator("#keep").isVisible(), false);
        assert.deepEqual(await throwDice(page), [0, 1, 2, 3, 4], "fünf Würfel fallen");
        assert.deepEqual(await faces(page), (await g(page)).dice, "angezeigte Augen"); await shot(page, "wurf");
        await page.locator(".die[data-i='0']").click(); await page.locator(".die[data-i='1']").click();
        const first = (await g(page)).dice; assert.deepEqual(await throwDice(page), [2, 3, 4], "nur drei fallen neu");
        assert.deepEqual((await g(page)).dice.slice(0, 2), first.slice(0, 2)); assert.deepEqual((await g(page)).place, ["kept", "kept", "table", "table", "table"]);
        await page.locator(".die[data-i='0']").click(); await until(async () => (await g(page)).place[0] === "cup", "zurück in den Becher");
        assert.deepEqual(await throwDice(page), [0, 2, 3, 4], "der Zurückgelegte wird mitgewürfelt"); assert.deepEqual(await faces(page), (await g(page)).dice);
        assert.equal((await g(page)).rolls, 3); assert.equal(await page.locator("#roll").isVisible(), false); assert.ok(await page.locator(".die[data-i='2']").isDisabled());
        assert.equal(await page.evaluate(() => Lead.perform(own, 0, {do: "roll", r: own.g.turn, n: own.g.toss, place: own.g.place})), false, "kein vierter Wurf");
      });
      await step("Behalten nach dem ersten Wurf führt zum Block, nur freie eigene Felder sind Knöpfe, Streichen fragt nach", async () => {
        await page.evaluate(() => { own = null; keepTable(); }); await page.evaluate(() => $("menu").click()); await page.click("#path-back"); await solo(page, 2);
        await throwDice(page); await page.click("#keep"); await page.locator("#block").waitFor();
        const open = () => page.locator("#block button.open").evaluateAll(list => list.map(b => `${b.parentElement.dataset.player}:${b.parentElement.dataset.field}`));
        assert.deepEqual(await open(), Array.from({length: 13}, (_, f) => `0:${f}`)); await shot(page, "eintragen");
        await page.evaluate(() => { own.g.dice = [1, 1, 2, 3, 4]; showGame(own.g); });
        await page.locator("#block td[data-player='0'][data-field='11'] button").click(); await page.getByRole("button", {name: T.strike, exact: true}).waitFor(); assert.equal((await g(page)).cast[0].card[11], null);
        await page.getByRole("button", {name: T.strike, exact: true}).click(); await until(async () => (await g(page)).cast[0].card[11] === 0, "gestrichen");
        assert.equal(await page.locator("#block td[data-player='0'][data-field='11'] s").textContent(), "0");
      });
      await step("Bots tragen ein, Neuladen setzt fort", async () => {
        await hurry(page); await until(async () => (await g(page)).turn >= 3, "beide Bots waren dran"); await page.evaluate(() => clearInterval(window.hurry));
        const before = await g(page); assert.ok(before.cast.slice(1).every(p => p.card.some(v => v !== null)));
        await page.reload(); await loaded(page); await page.click("#solo-go"); await page.click("#solo-resume"); await page.locator("#game").waitFor();
        assert.deepEqual((await g(page)).cast.map(p => p.card), before.cast.map(p => p.card));
      });
      await step("Beim Bot-Zug sieht man Würfel, Auswahl und Eintrag, der Block von Hand bleibt", async () => {
        await page.evaluate(() => { own = null; keepTable(); }); await page.evaluate(() => $("menu").click()); await page.click("#path-back"); await solo(page, 1);
        await page.evaluate(() => { Bots.hold = () => [true, true, false, false, false]; });
        const side = () => page.getAttribute("#game", "data-side");
        const myEntry = async () => { await throwDice(page); await page.click("#keep"); await page.locator("#block button.best").first().click(); };
        await myEntry(); assert.equal(await side(), "card");
        await until(async () => (await flying(page)).length === 5, "der Bot würfelt"); assert.equal(await side(), "dice"); assert.ok(await page.locator("#board").isVisible());
        const first = await toss(page);
        await page.waitForFunction(() => document.querySelectorAll(".die[data-place=kept]").length === 2); assert.equal(await toss(page), first, "erst die Auswahl, dann der Wurf");
        assert.ok(await page.locator(".die[data-i='0']").isDisabled()); await shot(page, "zuschauen");
        await page.waitForFunction(() => own.g.phase === "wrote" && $("game").dataset.side === "card");
        await page.waitForFunction(() => own.g.phase === "roll" && !Rules.active(own.g).bot && $("game").dataset.side === "dice");
        await myEntry(); await page.waitForFunction(() => own.g.phase === "roll" && Rules.active(own.g).bot); await page.click("#side");
        await page.evaluate(() => { window.sides = new Set(); window.spy = new MutationObserver(() => { if (Rules.active(own.g).bot) sides.add($("game").dataset.side); }); spy.observe($("game"), {attributes: true}); });
        await page.waitForFunction(() => own.g.phase === "roll" && !Rules.active(own.g).bot && $("game").dataset.side === "dice");
        assert.deepEqual(await page.evaluate(() => { spy.disconnect(); return [...sides].filter(s => s !== "card"); }), [], "bleibt beim Block");
      });
      await step("Der Berater: anfangs aus, rät beim Würfeln und Eintragen, verrät nichts im Fall, bleibt gemerkt", async () => {
        await page.evaluate(() => { own = null; keepTable(); }); await page.evaluate(() => $("menu").click()); await page.click("#path-back"); await solo(page, 2);
        const pressed = () => page.getAttribute("#coach-switch", "aria-pressed"), marked = () => page.locator(".die.tip").evaluateAll(list => list.map(d => +d.dataset.i));
        assert.equal(await pressed(), "false"); await throwDice(page); assert.equal(await page.locator("#tip").isVisible(), false); assert.deepEqual(await marked(), []);
        await page.click("#coach-switch"); await page.waitForFunction(() => Advice.loaded);
        await page.evaluate(() => { own.g.dice = [5, 5, 5, 2, 1]; showGame(own.g); });
        assert.deepEqual(await marked(), [0, 1, 2]); const text = await page.textContent("#tip"); assert.ok(text.includes(T.fields[4]) && text.includes(T.coachPercent(77)), text);
        assert.ok(await page.locator("#roll.tip").count()); await shot(page, "berater");
        const falling = await page.evaluate(() => { $("roll").click(); return [$("tip").textContent, document.querySelectorAll(".tip:not(#tip)").length]; });
        assert.deepEqual(falling, [T.coachWait, 0]); await settled(page); await until(() => page.evaluate(() => !$("keep").disabled), "Würfel liegen");
        await page.click("#keep"); await page.locator("#block").waitFor(); assert.equal(await page.locator("#block .tip").count(), 1);
        await page.reload(); await loaded(page); await page.click("#solo-go"); await page.click("#solo-resume"); await page.locator("#game").waitFor();
        assert.equal(await pressed(), "true"); await page.locator("#block .tip").waitFor();
        await page.click("#settings-open"); await page.click("#settings [data-coach]"); await page.keyboard.press("Escape");
        assert.equal(await pressed(), "false"); assert.equal(await page.locator(".tip:not(#tip)").count(), 0); assert.equal(await page.locator("#tip").isVisible(), false);
      });
      await step("Partie bis zur Siegerehrung und noch einmal", async () => {
        await page.evaluate(() => { const t = own.g; for (const p of t.cast) p.card = p.card.map((v, f) => f === 12 ? null : v ?? 0); Object.assign(t, {turn: 12 * t.cast.length, phase: "roll", rolls: 0, kept: false, dice: [1, 1, 1, 1, 1], place: ["cup", "cup", "cup", "cup", "cup"], last: null}); own.at = 0; openGame(); showGame(t); });
        await throwDice(page); await page.click("#keep"); await page.locator("#block button.open").click(); await hurry(page);
        await page.locator("#result[open]").waitFor(); assert.equal(await page.locator("#ranking .row").count(), 3); await shot(page, "ergebnis");
        await page.evaluate(() => clearInterval(window.hurry)); await page.click("#again"); await page.locator("#game").waitFor();
        assert.ok(await page.evaluate(() => own.g.cast.every(p => p.card.every(v => v === null))));
      });
      await page.context().close();
    }

    if (!part || part === "aussehen") {
      await step("Passt in alle Bildschirmgrößen, der Block rollt bis zur Gesamtsumme", async () => {
        for (const [width, height] of [[360, 640], [640, 360], [320, 568]]) {
          const size = `${width}x${height}`, page = await device(size, {viewport: {width, height}, isMobile: true});
          await solo(page, 5); await throwDice(page); await page.locator(".die[data-i='0']").click(); await page.locator(".die[data-i='1']").click(); await settled(page);
          const bad = () => page.evaluate(() => {
            const out = [], boxes = [...document.querySelectorAll("#board .die, #actions button:not([hidden])")].map(e => [e.id || `die${e.dataset.i}`, e.getBoundingClientRect()]);
            if (document.documentElement.scrollWidth > innerWidth) out.push("Seite läuft quer über");
            for (const [i, [a, r]] of boxes.entries()) {
              if (r.left < 0 || r.top < 0 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5) out.push(`${a} liegt außerhalb`);
              for (const [b, s] of boxes.slice(i + 1)) if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 2 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 2) out.push(`${a} überlappt ${b}`);
            }
            for (const e of document.querySelectorAll("#actions button:not([hidden])")) { const line = document.createRange(); line.selectNodeContents(e); if (line.getClientRects().length > 1 || e.scrollWidth > e.clientWidth) out.push(`${e.id} bricht um`); }
            return out;
          });
          assert.deepEqual(await bad(), [], `${size} Würfel`); await shot(page, `${size}-wuerfel`);
          assert.equal(await page.textContent("#roll"), T.roll(2)); await throwDice(page); assert.deepEqual(await bad(), [], `${size} noch 1`); await shot(page, `${size}-wuerfel-2`);
          await page.click("#keep"); await page.locator("#block button.open").first().waitFor(); await settled(page); await shot(page, `${size}-block`);
          const wide = await page.evaluate(() => [...document.querySelectorAll("#block th, #block td")].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => `${e.tagName} ${e.textContent.slice(0, 30)}`));
          assert.deepEqual(wide, [], `${size} Block`);
          assert.ok(await page.evaluate(() => [...document.querySelectorAll("#block thead th:not(.corner)")].every(th => th.getBoundingClientRect().width >= 75.5)), `${size}: breite Spalten`);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${size}: die Seite rollt nicht quer`);
          if (width === 360) assert.ok(await page.evaluate(() => $("pad").scrollHeight <= $("pad").clientHeight && document.querySelectorAll("#block tbody tr").length === 16), `${size}: alle 13 Felder samt Summen ohne Rollen`);
          /* Mit dem Finger nach oben wischen, bis unten */
          const cdp = await page.context().newCDPSession(page), r = await page.locator("#pad").boundingBox(), x = Math.round(r.x + 40), low = r.y + r.height - 8;
          const touch = (type, y) => cdp.send("Input.dispatchTouchEvent", {type, touchPoints: y === undefined ? [] : [{x, y}]});
          for (let i = 0; i < 4; i++) { await touch("touchStart", low); for (let n = 1; n <= 10; n++) { await touch("touchMove", low - (r.height - 70) * n / 10); await wait(16); } await touch("touchEnd"); await wait(200); }
          const seen = () => page.evaluate(() => { const pad = $("pad").getBoundingClientRect(), r = document.querySelector("#block tr.total").getBoundingClientRect(); return r.top >= pad.top - 1 && r.bottom <= Math.min(pad.bottom, innerHeight) + 1; });
          await until(seen, `${size}: Gesamtsumme durch Wischen erreichbar`, 5000); await shot(page, `${size}-block-unten`);
          for (const f of [11, 12]) await page.locator(`#block td[data-player="0"][data-field="${f}"] button`).click({trial: true});
          assert.ok(await page.locator("#game").isVisible(), "Wischen führt nicht aus der Partie");
          /* Ganz nach rechts gerollt stehen Feldnamen und eigene Spalte noch links, die Köpfe passen zu ihren Spalten */
          assert.deepEqual(await page.evaluate(() => {
            const pad = $("pad"); pad.scrollTo({left: pad.scrollWidth, behavior: "auto"});
            const left = e => Math.round(e.getBoundingClientRect().left - pad.getBoundingClientRect().left);
            const heads = [...document.querySelectorAll("#block thead th")], cells = [...document.querySelector("#block tbody tr").children];
            const names = heads[0].getBoundingClientRect().width;
            return [pad.scrollLeft > 0 || pad.scrollWidth <= pad.clientWidth + 1, left(cells[0]), Math.abs(left(cells[1]) - names) <= 1, heads.every((h, i) => Math.abs(left(h) - left(cells[i])) <= 1)];
          }), [true, 0, true, true], `${size}: stehende Spalten`);
          /* Mit dem Finger nach rechts wischen, wo der Block waagerecht rollt */
          if (await page.evaluate(() => $("pad").scrollWidth > $("pad").clientWidth)) {
            const y = r.y + 80, side = (type, x) => cdp.send("Input.dispatchTouchEvent", {type, touchPoints: x === undefined ? [] : [{x, y}]});
            await side("touchStart", r.x + 60); for (let n = 1; n <= 10; n++) { await side("touchMove", r.x + 60 + 22 * n); await wait(16); } await side("touchEnd"); await wait(600);
            assert.ok(await page.locator("#game").isVisible(), "Wischen nach rechts verlässt die Partie nicht");
          }
          /* Wer dran ist, kommt ganz ins Bild */
          await page.evaluate(() => { own.at = Date.now() + 1e9; });
          for (const i of [3, 5, 1, 4, 0]) {
            await page.evaluate(i => { Object.assign(own.g, {turn: i, phase: "roll", rolls: 0, kept: false, place: Array(5).fill("cup")}); showGame(own.g); if ($("game").dataset.side !== "card") $("side").click(); }, i);
            await until(() => page.evaluate(() => { const head = document.querySelector("#block th.turn").getBoundingClientRect(), pad = $("pad").getBoundingClientRect(), own = document.querySelector("#block thead th.own"); return head.right <= pad.right + 1 && (document.querySelector("#block th.turn") === own || head.left >= own.getBoundingClientRect().right - 1); }), `${size}: Spalte ${i} im Bild`, 5000);
            if (i === 3) await shot(page, `${size}-block-dran`);
          }
          /* Mit Berater */
          await page.evaluate(() => { $("coach-switch").click(); if ($("game").dataset.side !== "dice") $("side").click(); });
          await page.waitForFunction(() => Advice.loaded); await throwDice(page);
          const coach = () => page.evaluate(() => {
            const out = [], box = $("coach").getBoundingClientRect(), tip = $("tip");
            if (box.left < 0 || box.right > innerWidth + .5 || box.bottom > innerHeight + .5 || box.top < 0) out.push("Berater liegt außerhalb");
            if (tip.scrollHeight > tip.clientHeight + 1 || [...tip.querySelectorAll("p")].some(p => p.scrollWidth > p.clientWidth + 1)) out.push("Rat läuft über");
            for (const e of document.querySelectorAll("#cup-row, #tray, #felt, #actions")) { const r = e.getBoundingClientRect(); if (Math.min(r.right, box.right) - Math.max(r.left, box.left) > 2 && Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top) > 2) out.push(`Berater überlappt ${e.id}`); }
            return out;
          });
          for (const [name, dice] of [["weiter", [5, 5, 5, 2, 1]], ["auch", [2, 3, 4, 4, 6]], ["halten", [6, 6, 6, 6, 6]]]) {
            await page.evaluate(dice => { own.g.dice = dice; showGame(own.g); }, dice); await settled(page);
            await shot(page, `${size}-berater-${name}`); assert.deepEqual([...await bad(), ...await coach()], [], `${size} Berater ${name}`);
          }
          await page.click("#keep"); await page.locator("#block .tip").waitFor(); await settled(page); await shot(page, `${size}-berater-block`);
          assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#strip, #block th, #block td")].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.slice(0, 30))), [], `${size} Block mit Tipp`);
          if (width === 360) assert.ok(await page.evaluate(() => $("pad").scrollHeight <= $("pad").clientHeight + 1), `${size}: mit Berater ohne Rollen`);
          await page.context().close();
        }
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
      let host, anna, ben, cem, code;
      const join = async (page, name) => { await page.fill("#name", name); await page.click("#enter"); };
      const hostG = () => host.evaluate(() => room.game.table.g);
      const view = page => page.evaluate(() => seen && JSON.stringify([seen.turn, seen.toss, seen.dice, seen.cast.map(p => p.card)]));
      const together = (pages, what) => until(async () => { const v = await Promise.all(pages.map(view)); return v[0] && v.every(x => x === v[0]); }, what);
      await step("Zwei Geräte per Link und eins per Code", async () => {
        host = anna = await device("Anna"); await anna.click("#multi-go"); await anna.click("#be-host"); await anna.fill("#name", "Anna"); await anna.click("#create");
        await anna.waitForFunction(() => net?.ready); code = await anna.evaluate(() => room.code);
        await anna.click("#invite-open"); await anna.locator("#qr svg").waitFor(); const link = await anna.evaluate(() => inviteLink()); await anna.keyboard.press("Escape");
        const admit = async page => { await until(async () => await page.locator("#people-card").isVisible() || await anna.locator("#requests .card button:not(.second)").count() && !await anna.locator("#requests .card button:not(.second)").first().click(), "Aufnahme"); await page.locator("#people-card").waitFor(); };
        ben = await device("Ben", {at: link}); await join(ben, "Ben"); await admit(ben);
        cem = await device("Cem"); await cem.click("#multi-go"); await cem.click("#be-guest"); await cem.fill("#code", code); await join(cem, "Cem"); await admit(cem);
        await ben.click("#ready"); await cem.click("#ready"); await until(() => anna.locator("#start-race").isEnabled(), "alle bereit"); await anna.click("#start-race");
        for (const p of [anna, ben, cem]) await p.locator("#game").waitFor();
        await anna.evaluate(() => { room.game.table.g.cast.sort((a, b) => a.id - b.id); moved(); }); await together([anna, ben, cem], "gleicher Stand");
      });
      await step("Nur wer dran ist, hat Knöpfe, und eine eingeschleuste Tat ändert nichts", async () => {
        await until(() => anna.locator("#roll").isVisible(), "Anna ist dran"); for (const p of [ben, cem]) assert.equal(await p.locator("#roll").isVisible(), false);
        await anna.click("#roll"); await together([anna, ben, cem], "Wurf bei allen"); const before = JSON.stringify(await hostG());
        await ben.evaluate(() => { net.act({do: "roll", r: seen.turn, n: seen.toss, place: seen.place}); net.act({do: "keep", r: seen.turn, n: seen.toss}); }); await wait(800);
        assert.equal(JSON.stringify(await hostG()), before);
      });
      await step("Ben und Cem sehen Annas Auswahl, der Berater bleibt bei Anna", async () => {
        await anna.waitForFunction(() => !$("keep").disabled);
        const kept = page => page.locator(".die[data-place=kept]").evaluateAll(list => list.map(d => +d.dataset.i)), before = (await hostG()).toss;
        const all = (want, what) => until(async () => (await Promise.all([ben, cem].map(kept))).every(k => String(k) === want), what);
        await anna.click(".die[data-i='1']"); await anna.click(".die[data-i='3']"); await all("1,3", "Auswahl bei den anderen");
        await anna.click(".die[data-i='1']"); await all("3", "zurückgelegt");
        assert.equal((await hostG()).toss, before); assert.ok(await ben.locator(".die[data-i='3']").isDisabled());
        await anna.click("#coach-switch"); await anna.locator("#tip .head").waitFor();
        assert.equal(await ben.getAttribute("#coach-switch", "aria-pressed"), "false"); assert.equal(await ben.locator("#tip").isVisible(), false);
        assert.doesNotMatch(await ben.evaluate(() => JSON.stringify(room.game.view)), /coach|berater|tip/i); await anna.click("#coach-switch");
      });
      await step("Die Punkte von Anna erscheinen bei Ben", async () => {
        await anna.waitForFunction(() => !$("keep").disabled); await anna.click("#keep"); await anna.locator("#block td[data-field='12'] button").click();
        const points = (await hostG()).cast[0].card[12]; assert.ok(points >= 5);
        await until(async () => await ben.locator("#block td[data-player='0'][data-field='12']").textContent() === String(points), "Punkte bei Ben");
      });
      const id = () => ben.evaluate(() => me);
      let benId;
      await step("Ben lädt neu und ist mit demselben Stand zurück", async () => {
        await until(async () => (await hostG()).phase === "roll", "nächster Zug"); await together([anna, ben], "vor dem Neuladen"); benId = await id();
        const before = await view(ben); await ben.reload(); await loaded(ben); await ben.click("#resume-go"); await ben.locator("#game").waitFor();
        await until(async () => await view(ben) === before, "derselbe Stand");
      });
      await step("Ben bleibt weg und wird vertreten, dann kommt er wieder", async () => {
        const context = ben.context(); await ben.close();
        const auto = () => anna.evaluate(id => room.game.table.g.cast.find(p => p.id === id).auto, benId);
        await until(async () => { await anna.evaluate(id => { const off = room.game.table.off; if (off[id]) off[id] = Date.now() - 41000; }, benId); return auto(); }, "vertreten", 40000);
        ben = watch(await context.newPage(), "Ben"); await ben.goto(`${url}wuerfeln/`); await loaded(ben); await ben.click("#resume-go"); await ben.locator("#game").waitFor();
        await until(async () => !await auto(), "wieder selbst"); await together([anna, ben], "gleicher Stand");
      });
    }
    console.log("Alles bestanden");
  } catch (e) {
    console.error(e); if (problems.length) console.error(problems); process.exitCode = 1;
  } finally { await browser.close(); server.close(); }
})();
