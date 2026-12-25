/* Beide Spiele auf Russisch in allen Ansichten und Bildschirmgrößen: node tests/sprachen.browser.js [Ordner für Bilder] [wortgarten oder sternreise]
   Geprüft wird, ob jeder Text ins Bild und in sein Feld passt und nirgends Deutsch übrig ist. */
const {chromium} = require("playwright"), assert = require("node:assert/strict"), path = require("node:path"), {packOf, serve} = require("./laden.js");
const shots = process.argv[2], only = process.argv[3], wait = ms => new Promise(done => setTimeout(done, ms));
const SIZES = [[320, 568], [375, 667], [390, 745], [430, 932], [740, 340]], KEYS = {wortgarten: ["wortregen", "wortregen-weg", "wortregen-eingerichtet"], sternreise: ["steinrennen", "steinrennen-weg", "steinrennen-eingerichtet"]};
/* Läuft in der Seite: Texte, die über den Rand, ihr Feld oder einen Knopf hinausragen */
const look = () => {
  const bad = [], top = document.activeElement?.closest("dialog[open]") || document.querySelector("dialog[open]") || document.body, walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT), wide = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > wide + 1) bad.push(`Seite ${document.documentElement.scrollWidth} statt ${wide} breit`);
  while (walk.nextNode()) {
    const n = walk.currentNode, e = n.parentElement, text = n.data.trim(); if (!/\p{L}{2}/u.test(text) || /^(script|style)$/.test(e.localName) || !e.checkVisibility({opacityProperty: true, visibilityProperty: true}) || e.closest("[aria-hidden=true],svg")) continue;
    const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect(); if (r.width < 2) continue;
    const say = why => bad.push(`${why}: „${text.slice(0, 50)}“ in ${e.id || e.className || e.localName}`);
    if (r.left < -1 || r.right > wide + 1) say("ragt aus dem Bild");
    for (let p = e; p && p !== top; p = p.parentElement) { const s = getComputedStyle(p), b = p.getBoundingClientRect(), clips = /hidden|clip/.test(s.overflowX + s.overflowY); if (s.textOverflow === "ellipsis") break; if ((clips || p.localName === "button") && b.width > 3 && (r.left < b.left - 1 || r.right > b.right + 1 || clips && s.overflowY !== "auto" && r.bottom > b.bottom + 3)) { say(`ragt aus ${p.id || p.className || p.localName}`); break; } }
    if (/[äöüßÄÖÜ„]|(?<![A-Za-z])(der|die|das|und|ist|mit|von|für|dein|Spiel|Level|Punkte|Zug|Steine|Wort|Neu)(?![A-Za-z])/.test(text)) say("deutsch");
  }
  return bad;
};
(async () => {
  const {server, url} = await serve(), browser = await chromium.launch(), problems = new Set();
  const run = async (game, [width, height]) => {
    const context = await browser.newContext({viewport: {width, height}, hasTouch: true, locale: "ru-RU", reducedMotion: "reduce"}), page = await context.newPage(), name = `${game}-${width}`; const {T} = packOf(["gemeinsam/sprache/*.js", `${game}/sprache/*.js`], "ru"); let seen = 0;
    page.setDefaultTimeout(20000); page.on("pageerror", e => problems.add(`${name}: ${e.message}`)); page.on("dialog", d => { if (/[äöüß„]/.test(d.message())) problems.add(`${name}: ${d.message()}`); d.accept(); });
    await context.routeWebSocket(/peerjs/, ws => { setTimeout(() => ws.send(JSON.stringify({type: "OPEN"})), 20); ws.onMessage(() => {}); });
    const check = async what => { await wait(350); seen++; for (const p of await page.evaluate(look)) problems.add(`${name} ${what}: ${p}`); if (shots) await page.screenshot({path: path.join(shots, `${name}-${what}.png`)}); };
    const popup = async (open, what) => { await page.click(open); await check(what); await page.evaluate(() => { document.querySelectorAll("#guide .chapter").forEach(c => unroll(c, true)); const d = document.activeElement?.closest("dialog[open]") || document.querySelector("dialog[open]"); d.scrollTop = d.scrollHeight; }); await check(`${what}-unten`); await page.keyboard.press("Escape"); await wait(300); };
    const rules = async what => { const inside = !await page.locator("#help").isVisible(); if (inside) { await page.click("#settings-open"); await wait(380); } await popup("#help", what); if (inside) { await page.keyboard.press("Escape"); await wait(300); } }; // In Wortgarten stehen die Regeln im Menü
    const at = async stage => { await page.evaluate(([k, stage]) => { localStorage.setItem(k, JSON.stringify({stage, base: 777, tries: 0, game: null})); }, [KEYS[game][1], stage]); await page.reload(); await page.waitForFunction(() => !document.querySelector("#solo-go").disabled); await page.click("#solo-go"); await wait(500); };
    await page.goto(`${url}${game}/`);
    if (await page.locator("#setup").count()) { await check("aussehen"); await page.click("#setup-next"); await check("steine"); await page.click("#setup-next"); await wait(400); }
    await page.waitForFunction(() => !document.querySelector("#solo-go").disabled); await check("start"); await page.click("#multi-go"); await check("rolle"); await page.click("#be-guest"); await check("beitreten"); await page.click("#back"); await wait(400);
    await page.click("#be-host"); await wait(300); await page.fill("#name", "Екатерина"); await page.click("#create"); await page.waitForFunction(() => /^\d{4}$/.test(document.querySelector("#lobby-code").textContent.trim())); await check("lobby"); await page.evaluate(() => scrollTo(0, 1e5)); await check("lobby-unten"); await page.click("#leave-lobby"); await wait(400);
    for (const stage of [13, 20, 41]) { await at(stage); if (stage === 13) await check("weg"); await page.click("#level-go"); if (await page.locator("#news[open]").count()) { await wait(300); await check(`neu-${stage}`); await page.click("#news-skip"); } await page.locator("#board").waitFor(); await wait(300); await check(`level-${stage}`); }
    await rules("regeln"); await popup("#settings-open", "einstellungen"); await page.click("#menu"); await wait(500); await popup("#path [data-shop]", "shop"); await popup("#path [data-looks]", "aussehen-wahl");
    await page.click("#free-go"); await page.locator("#board").waitFor(); await check("frei"); await popup("#settings-open", "einstellungen-frei"); await rules("regeln-frei");
    await page.evaluate(() => explain(Object.keys(SCENES), () => {})); for (const key of [...Object.keys(T.basics), ...Object.keys(T.hurdles)]) { await check(`vorfuehrung-${key}`); assert.ok(await page.evaluate(() => document.querySelector("#news-next").getBoundingClientRect().bottom <= innerHeight), `${key}: Knopf ist ohne Rollen zu sehen`); await page.click("#news-next"); } assert.ok(await page.waitForFunction(() => !document.querySelector("#news").open));
    assert.ok(seen >= 20, `${seen} Ansichten`); await context.close();
  };
  const jobs = Object.keys(KEYS).filter(g => !only || g === only).flatMap(g => SIZES.map(s => [g, s])); await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) try { await run(...j); console.log(`ok  ${j[0]} ${j[1].join("x")}`); } catch (e) { problems.add(`${j}: ${e.message.slice(0, 500)}`); } }));
  for (const p of problems) console.error(p); console.log(problems.size ? `${problems.size} fehlgeschlagen` : "Alles bestanden"); process.exitCode = problems.size ? 1 : 0; await browser.close(); server.close();
})();
