/* Alle Spiele auf Russisch in allen Ansichten und Bildschirmgrößen: node tests/sprachen.browser.js [Ordner für Bilder] [wortgarten, sternreise oder blitzbirne]
   Quatschkopf fehlt hier, es ist nur deutsch.
   Geprüft wird, ob jeder Text ins Bild und in sein Feld passt und nirgends Deutsch übrig ist. */
const {chromium} = require("playwright"), assert = require("node:assert/strict"), path = require("node:path"), {packOf, serve} = require("./laden.js");
const shots = process.argv[2], only = process.argv[3], wait = ms => new Promise(done => setTimeout(done, ms));
const SIZES = [[320, 568], [375, 667], [390, 745], [430, 932], [740, 340]], KEYS = {wortgarten: ["wortregen", "wortregen-weg", "wortregen-eingerichtet"], sternreise: ["steinrennen", "steinrennen-weg", "steinrennen-eingerichtet"], blitzbirne: []};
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
/* Blitzbirne: jede Karte, jedes Minispiel, das Ende einer Runde und ein nachgestelltes Rennen mit sechs langen Namen */
async function party(page, check, popup) {
  const card = () => page.waitForFunction(() => run?.on && !document.querySelector("#card").hidden);
  await page.click("#solo-go"); await wait(400); await check("allein"); await page.evaluate(() => scrollTo(0, 1e5)); await check("allein-unten"); await page.evaluate(() => scrollTo(0, 0)); await popup("#path [data-rules]", "regeln"); await page.click("#solo-start"); await check("zaehlung"); await popup("#settings-open", "menue");
  for (const key of await page.evaluate(() => Object.keys(GAMES))) { await page.evaluate(key => startSolo({only: key, goal: Infinity, seed: 5}), key); await card(); await check(`karte-${key}`); await wait(300); await page.evaluate(() => document.querySelector("#card").click()); await page.waitForFunction(() => stage?.open); await wait(key === "cups" ? 0 : 250); await check(`spiel-${key}`); }
  await page.evaluate(() => { startSolo({goal: 5}); Object.assign(run, {on: true, score: 5, time: 754, count: 12}); document.querySelector("#over").hidden = true; drawRun(); soloDone(); }); await check("geschafft");
  await page.evaluate(() => { const pets = Object.keys(PETS); stopRun(); solo = false; me = 0; room = {phase: "race", code: "1234", options: {goal: 15, pranks: true, minutes: 15}, winners: [], game: {id: "probe", seed: 5}, startsAt: Date.now() - 10, endsAt: Date.now() + 9e5, players: pets.map((pet, id) => ({id, name: `Александрин${"аыеуюя"[id]}`, pet, score: id * 2, count: 3 * id, time: 0, throws: 0, aim: 0, prank: 0, online: id !== 4, gone: false, ready: true, finish: 0}))}; net = {host: true, stuck() {}, report() {}, close() {}}; GAME.enter(); GAME.render(); }); await card(); await check("rennen");
  for (const kind of await page.evaluate(() => PRANKS)) { await page.evaluate(kind => { clearMess(); struck = {moves: []}; notice(T.hitBy[kind](room.players[3].name), true); }, kind); await check(`streich-${kind}`); } await page.evaluate(() => { clearMess(); run.streak = STREAK; net.lost = true; GAME.render(); }); await check("streich-bereit");
  await page.evaluate(() => { run.score = run.goal; run.time = 700; room.players[0].finish = 2; nextGame(); }); await check("im-ziel"); await page.evaluate(() => { net.lost = false; room.players.forEach((p, i) => { p.score = i < 3 ? 15 : 9 - i; p.time = i < 3 ? 700 + i : 0; p.finish = i < 3 ? 3 - i : 0; }); room.phase = "done"; room.winners = [2]; room.why = "goal"; apply(); }); await wait(300); await check("ergebnis"); await page.evaluate(() => { document.querySelector("#result").scrollTop = 1e5; }); await check("ergebnis-unten");
}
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
    await page.waitForFunction(() => !document.querySelector("#solo-go").disabled); await check("start");
    if (game === "wortgarten") {
      await page.click("#garden-go"); await wait(400); await check("garten"); await popup("#garden-shop", "gaertnerei");
      await page.click("#garden-back"); await wait(400);
    }
    await page.click("#multi-go"); await check("rolle"); await page.click("#be-guest"); await check("beitreten"); await page.click("#back"); await wait(400);
    await page.click("#be-host"); await wait(300); await page.fill("#name", "Екатерина"); await page.click("#create"); await page.waitForFunction(() => /^\d{4}$/.test(document.querySelector("#lobby-code").textContent.trim())); await check("lobby"); await page.evaluate(() => scrollTo(0, 1e5)); await check("lobby-unten"); await popup("#invite-open", "einladen"); await page.click("#leave-lobby"); await wait(400);
    await page.click("#multi-go"); await page.click("#be-guest"); await page.fill("#name", "Екатерина"); await page.fill("#code", "4711"); await page.click("#enter"); await wait(300); for (const key of ["noLobby", "silent", "notFound"]) { await page.evaluate(k => { room.hint = T[k]; apply(); }, key); await check(`suche-${key}`); } await page.click("#leave-lobby"); await wait(400);
    await page.evaluate(() => { location.hash = "#4711-a1b2c3"; }); await page.waitForFunction(() => typeof INVITED !== "undefined" && INVITED[1] && !document.querySelector("#create").disabled); await check("eingeladen"); await page.evaluate(() => history.replaceState(null, "", location.pathname)); await page.reload(); await page.waitForFunction(() => !document.querySelector("#solo-go").disabled);
    if (game === "blitzbirne") { await party(page, check, popup); assert.ok(seen > 60, `${seen} Ansichten`); return context.close(); }
    for (const stage of [13, 20, 41]) { await at(stage); if (stage === 13) await check("weg"); await page.click("#level-go"); if (await page.locator("#news[open]").count()) { await wait(300); await check(`neu-${stage}`); await page.click("#news-skip"); } await page.locator("#board").waitFor(); await wait(300); await check(`level-${stage}`); }
    await rules("regeln"); await popup("#settings-open", "einstellungen"); await page.click("#menu"); await wait(500); await popup("#path [data-shop]", "shop"); await popup("#path [data-looks]", "aussehen-wahl");
    await page.click("#free-go"); await page.locator("#board").waitFor(); await check("frei"); await popup("#settings-open", "einstellungen-frei"); await rules("regeln-frei");
    await page.evaluate(() => explain(Object.keys(SCENES), () => {})); for (const key of [...Object.keys(T.basics), ...Object.keys(T.hurdles)]) { await check(`vorfuehrung-${key}`); assert.ok(await page.evaluate(() => document.querySelector("#news-next").getBoundingClientRect().bottom <= innerHeight), `${key}: Knopf ist ohne Rollen zu sehen`); await page.click("#news-next"); } assert.ok(await page.waitForFunction(() => !document.querySelector("#news").open));
    assert.ok(seen >= 20, `${seen} Ansichten`); await context.close();
  };
  const jobs = Object.keys(KEYS).filter(g => !only || g === only).flatMap(g => SIZES.map(s => [g, s])); await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) try { await run(...j); console.log(`ok  ${j[0]} ${j[1].join("x")}`); } catch (e) { problems.add(`${j}: ${e.message.slice(0, 500)}`); } }));
  for (const p of problems) console.error(p); console.log(problems.size ? `${problems.size} fehlgeschlagen` : "Alles bestanden"); process.exitCode = problems.size ? 1 : 0; await browser.close(); server.close();
})();
