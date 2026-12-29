/* „Um die Ecke“ im echten Browser prüfen: node tests/umdieecke.browser.js [Ordner für Bilder]
   Braucht Playwright mit Chromium. Die Dienste sind nur nachgestellt, keine Anfrage verlässt diesen Rechner. */
const {chromium} = require("playwright"), assert = require("node:assert/strict"), path = require("node:path"), {serve} = require("./laden.js");
const shots = process.argv[2];
const HERE = {latitude: 52.52, longitude: 13.405}, KEY = "AIza-Testschluessel_0123456789", ADDRESS = "Alexanderplatz 1, Berlin";
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
/* Ein Ort, zu dem der Fußweg walk Meter lang ist */
const north = walk => HERE.latitude + walk / 1.3 / 111195;
const osm = (id, amenity, name, walk) => ({type: "node", id, lat: north(walk), lon: HERE.longitude, tags: {amenity, name, opening_hours: "24/7"}});
const ELEMENTS = [osm(1, "restaurant", "Fern 520", 520), osm(2, "restaurant", "Mittel 390", 390), osm(3, "restaurant", "Nah 150", 150), osm(4, "cafe", "Café Eins", 200), osm(5, "cafe", "Café Zwei", 700), osm(6, "fast_food", "Imbiss Eins", 300)];
const google = (id, name, walk, count) => ({id, displayName: {text: name}, location: {latitude: north(walk), longitude: HERE.longitude}, rating: 4.5, userRatingCount: count});

/* Googles Baustein, soweit die App ihn nutzt: fragt nach den Einzelheiten und zeigt Foto und Bewertung in verschlossenem Schatten, in der kleinen Fassung nur das Foto. g2 hat keins. Mit WRONG lehnt er ab, wie das echte Skript bei einem falschen Schlüssel */
const WRONG = "AIza-Falscher_Schluessel_012345";
const KIT = `const key = new URL(document.currentScript.src).searchParams.get("key"); window.google = {maps: {importLibrary: async () => {
  customElements.define("gmp-place-details", class extends HTMLElement { async connectedCallback() {
    if (this.shown) return; this.shown = true; const id = this.querySelector("gmp-place-details-place-request").getAttribute("place"), has = k => this.querySelector("gmp-place-" + k);
    await fetch("https://places.googleapis.com/$rpc/google.maps.places.v1.Places/GetPlace", {method: "POST", headers: {"X-Goog-Api-Key": key}, body: id}); if (key === "${WRONG}") return this.dispatchEvent(new Event("gmp-error"));
    this.attachShadow({mode: "closed"}).innerHTML = (has("media") ? '<img src="https://lh3.googleusercontent.com/bild">' : "") + (has("reviews") ? '<article>Sehr gut</article><a href="https://maps.google.com/?cid=1" target="_blank">Google</a>' : ""); this.dispatchEvent(new Event("gmp-load"));
  } });
  customElements.define("gmp-place-details-compact", class extends HTMLElement { async connectedCallback() {
    if (this.shown) return; this.shown = true; const id = this.querySelector("gmp-place-details-place-request").getAttribute("place");
    await fetch("https://places.googleapis.com/$rpc/google.maps.places.v1.Places/GetPlace", {method: "POST", headers: {"X-Goog-Api-Key": key}, body: "klein " + id}); if (key === "${WRONG}") return this.dispatchEvent(new Event("gmp-error"));
    const inner = this.querySelector("gmp-place-media").attachShadow({mode: "closed"}).appendChild(document.createElement("gmp-internal-collage")).attachShadow({mode: "closed"}); inner.innerHTML = id === "g2" ? '<svg class="default-image"></svg>' : '<img src="https://lh3.googleusercontent.com/bild" style="display: block; width: 112px; height: 75px">';
    this.attachShadow({mode: "closed"}).innerHTML = '<slot></slot><div class="actions-main"><a href="https://maps.google.com/?cid=1">Maps</a></div><gmp-internal-attribution><span>Google Maps</span><button>i</button></gmp-internal-attribution>'; this.dispatchEvent(new Event("gmp-load"));
  } });
}}}; window[new URL(document.currentScript.src).searchParams.get("callback")]();`;

/* Beantwortet, was an fremde Server ginge */
function answer(request) {
  const url = new URL(request.url()), json = data => ({status: 200, headers: {"access-control-allow-origin": "*"}, contentType: "application/json", body: JSON.stringify(data)});
  if (url.host === "overpass.private.coffee") return json({elements: ELEMENTS});
  if (url.host === "nominatim.openstreetmap.org") return json([{lat: String(HERE.latitude), lon: String(HERE.longitude)}]);
  if (url.host === "lh3.googleusercontent.com") return {status: 200, headers: {"access-control-allow-origin": "*"}, contentType: "image/png", body: PIXEL};
  if (url.host === "maps.googleapis.com") return {status: 200, contentType: "text/javascript", body: KIT};
  if (url.host !== "places.googleapis.com") return {status: 404, body: ""};
  if (!url.pathname.endsWith(":searchNearby")) return json({});
  const {includedTypes} = request.postDataJSON(); return json({places: includedTypes ? [google("g1", "Beliebt 400", 400, 900), google("g2", "Nahe 100", 100, 10)] : []});
}

(async () => {
  const {server, asked, url} = await serve();
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
  /* Was trotz allem an context.route vorbeiginge, findet keinen Server */
  const browser = await chromium.launch({env, args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost"]}), problems = [], downloads = [];

  async function device(more = {}, start = "umdieecke/") {
    const context = await browser.newContext({viewport: {width: 390, height: 745}, hasTouch: true, locale: "de-DE", geolocation: HERE, permissions: ["geolocation"], ...more}), sent = [];
    await context.route(u => u.hostname !== "localhost", route => { const r = route.request(); sent.push({method: r.method(), url: r.url(), headers: r.headers(), body: r.postData() || ""}); return route.fulfill(answer(r)); });
    const page = await context.newPage(); page.setDefaultTimeout(8000); page.on("pageerror", e => problems.push(e.message)); page.on("download", d => downloads.push(d.url())); await page.goto(url + start);
    const to = host => sent.filter(r => new URL(r.url).host === host);
    return {context, page, sent, overpass: () => to("overpass.private.coffee"), nominatim: () => to("nominatim.openstreetmap.org"), google: () => to("places.googleapis.com").filter(r => r.url.endsWith(":searchNearby")), details: () => to("places.googleapis.com").filter(r => r.url.endsWith("/GetPlace")).map(r => r.body), kit: () => to("maps.googleapis.com")};
  }
  const shot = async (page, name) => { if (shots) await page.screenshot({path: path.join(shots, `${name}.png`)}); };
  const flip = async (app, ...ids) => { await app.locator("#open-settings").click(); for (const id of ids) await app.locator("label.switch", {has: app.locator(`#${id}`)}).click(); };
  const shut = async app => { await app.locator("#settings [data-close]").click(); await app.locator("#settings").waitFor({state: "hidden"}); };
  const names = app => app.locator("#list .card b").allTextContents();
  const listed = app => app.locator("#list .card").first().waitFor();
  const text = async (app, id) => (await app.locator(id).textContent()).trim();
  const fits = async (page, what) => assert.ok(await page.evaluate(() => [document.documentElement, ...document.querySelectorAll("dialog[open]")].every(e => e.scrollWidth <= e.clientWidth)), `Seitliches Scrollen: ${what}`);
  const until = async check => { for (let i = 0; !await check(); i++) { assert.ok(i < 50, "Bild fehlt"); await new Promise(done => setTimeout(done, 100)); } };
  const settle = page => page.waitForTimeout(400);

  const parts = {
    async "A1: Ohne Schalter nennt ein Hinweis den OpenStreetMap-Schalter"() {
      const {page, sent} = await device(); await page.click("#locate"); await page.locator("#need").waitFor(); assert.match(await text(page, "#need p"), /„Lokale über OpenStreetMap suchen“/); await settle(page); assert.equal(sent.length, 0); await shot(page, "hinweis");
    },
    async "A2, A7 bis A10: eine Anfrage mit gerundetem Standort, Filtern auf dem Gerät"() {
      const {page, sent, overpass} = await device(); await flip(page, "osm"); await shut(page); await page.click("#locate"); await listed(page);
      assert.equal(sent.length, 1); const [r] = overpass(), query = new URLSearchParams(r.body).get("data");
      assert.equal(r.method, "POST"); assert.match(query, /\(around:2647,52\.52,13\.41\)/); assert.doesNotMatch(query, /13\.405/); assert.deepEqual([...new URLSearchParams(r.body).keys()], ["data"]); assert.equal(r.headers.referer, undefined); assert.equal(r.headers.cookie, undefined);
      assert.deepEqual(await names(page), ["Nah 150", "Mittel 390", "Fern 520"]); assert.ok(await page.locator("#rank").isHidden()); await shot(page, "liste-hell"); await fits(page, "Ergebnisse");
      await page.locator("#minutes button", {hasText: "5 Min."}).first().click(); assert.deepEqual(await names(page), ["Nah 150", "Mittel 390"]);
      await page.locator("#types button", {hasText: "Cafés"}).click(); assert.deepEqual(await names(page), ["Café Eins"]);
      await page.locator("#minutes button", {hasText: "10 Min."}).click(); assert.deepEqual(await names(page), ["Café Eins", "Café Zwei"]);
      for (const [row, label] of [["types", "Imbisse"], ["minutes", "30 Min."], ["types", "Restaurants"], ["minutes", "15 Min."], ["types", "Cafés"]]) await page.locator(`#${row} button`, {hasText: label}).click();
      await listed(page); await settle(page); assert.equal(sent.length, 1, "Filtern fragt nicht neu");
      const stored = await page.evaluate(() => JSON.stringify([{...localStorage}, {...sessionStorage}, document.cookie])); assert.doesNotMatch(stored, /52\.5|13\.4|Alexander/);
      await page.click("#list .card"); await page.locator("#details[open]").waitFor(); await settle(page); await shot(page, "einzelheiten"); assert.equal(sent.length, 1);
    },
    async "A3, A4: Adresse nur mit eigenem Schalter an Nominatim"() {
      const {page, sent, overpass, nominatim} = await device(); await flip(page, "osm"); await shut(page);
      await page.fill("#address", ADDRESS); await page.press("#address", "Enter"); await page.locator("#need").waitFor(); assert.match(await text(page, "#need p"), /„Adressen suchen“/); await settle(page); assert.equal(sent.length, 0);
      await flip(page, "nominatim"); await shut(page); await listed(page); // Nach dem Schalter geht es von selbst weiter
      assert.equal(nominatim().length, 1); const [r] = nominatim(), q = new URL(r.url).searchParams; assert.equal(q.get("q"), ADDRESS); assert.deepEqual([...q.keys()].sort(), ["accept-language", "format", "limit", "q"]); assert.equal(r.headers.referer, url); assert.equal(r.headers.cookie, undefined);
      assert.equal(overpass().length, 1); assert.equal(sent.length, 2); assert.deepEqual(await names(page), ["Nah 150", "Mittel 390", "Fern 520"]);
      assert.doesNotMatch(overpass()[0].body, /Alexander|13\.405/); assert.equal(overpass()[0].headers.referer, undefined);
      const stored = await page.evaluate(() => JSON.stringify([{...localStorage}, {...sessionStorage}])); assert.doesNotMatch(stored, /52\.5|13\.4|Alexander/);
    },
    async "A5: Google ohne Schlüssel verlangt einen, auch wenn OpenStreetMap an ist"() {
      const {page, sent} = await device(); await flip(page, "osm", "google"); await shut(page); assert.match(await text(page, "#privacy"), /Google-Schlüssel/);
      await page.click("#locate"); await page.locator("#need").waitFor(); assert.match(await text(page, "#need p"), /Google-Schlüssel ein oder schalte „Über Google suchen“ aus/); await settle(page); assert.equal(sent.length, 0);
    },
    async "A6, A9: Google nur an und nur mit dem eigenen Schlüssel"() {
      const {page, sent, google, overpass} = await device(); await flip(page, "google"); assert.equal(await page.getAttribute("#key", "type"), "password"); await page.fill("#key", KEY); await page.press("#key", "Enter"); await page.locator("label.switch", {has: page.locator("#google")}).click(); await shut(page);
      await page.click("#locate"); await page.locator("#need").waitFor(); await settle(page); assert.equal(sent.length, 0, "Google aus: keine Anfrage");
      await flip(page, "google"); await shut(page); await listed(page); assert.equal(google().length, 6); assert.equal(overpass().length, 0);
      for (const r of google()) { assert.equal(r.headers["x-goog-api-key"], KEY); assert.match(r.body, /"latitude":52\.52,"longitude":13\.41\}/); assert.doesNotMatch(r.url + r.body, /13\.405/); }
      assert.deepEqual(await names(page), ["Beliebt 400", "Nahe 100"]); await page.selectOption("#rank", "DISTANCE"); assert.deepEqual(await names(page), ["Nahe 100", "Beliebt 400"]);
      for (const value of ["POPULARITY", "DISTANCE", "POPULARITY"]) await page.selectOption("#rank", value);
      await page.locator("#types button", {hasText: "Cafés"}).click(); await page.locator("#types button", {hasText: "Restaurants"}).click(); await page.locator("#minutes button", {hasText: "5 Min."}).first().click(); await listed(page); await settle(page); assert.equal(google().length, 6, "Filter und Sortierung fragen nicht neu");
      assert.ok(google().every(r => r.headers["x-goog-api-key"] === KEY && !r.url.includes(KEY)));
    },
    async "Vorschaubilder: je Lokal eine Abfrage, ohne Foto das Symbol, ein Tipp öffnet die Einzelheiten"() {
      const {page, details, kit} = await device(); await flip(page, "google"); await page.fill("#key", KEY); await page.press("#key", "Enter"); await shut(page); await page.click("#locate"); await listed(page);
      const view = page.locator("#list gmp-place-details-compact"); await page.locator("#list .ready").waitFor(); await until(() => details().length === 2); await settle(page); assert.deepEqual(details().sort(), ["klein g1", "klein g2"]); assert.equal(kit().length, 1);
      assert.equal(await page.locator("#list .ready").count(), 1); assert.ok(await page.locator("#list .pic").nth(1).isVisible(), "Ohne Foto bleibt das Symbol"); assert.ok(await view.first().locator("gmp-internal-attribution").isVisible()); assert.ok(await view.first().locator("a").isHidden()); await shot(page, "vorschaubilder"); await fits(page, "Vorschaubilder");
      await view.first().locator("img").click(); await page.locator("#details[open]").waitFor(); assert.equal(await text(page, "#details-title"), "Beliebt 400"); await page.click("#details [data-close]"); await page.locator("#details").waitFor({state: "hidden"});
      await view.first().locator("button").click(); await settle(page); assert.ok(await page.locator("#details").isHidden(), "Googles Knopf gehört Google");
      await page.selectOption("#rank", "DISTANCE"); await page.locator("#types button", {hasText: "Cafés"}).click(); await page.locator("#types button", {hasText: "Restaurants"}).click(); await page.locator("#list .ready").waitFor(); await page.waitForTimeout(800); assert.equal(details().length, 2, "Filter und Sortierung laden keine Bilder neu");
      await page.click("#back"); await page.click("#locate"); await until(() => details().length === 4);
    },
    async "Vorschaubilder erst beim Hinscrollen, nach einer Ablehnung keine weiteren und nur eine Meldung"() {
      for (const [key, seen] of [[KEY, 20], [WRONG, 0]]) {
        const {context, page, details} = await device(); await context.route(/searchNearby/, r => r.fulfill({status: 200, headers: {"access-control-allow-origin": "*"}, contentType: "application/json", body: JSON.stringify({places: r.request().postDataJSON().includedTypes ? Array.from({length: 20}, (_, i) => google(`p${i}`, `Lokal ${i}`, 100 + i, 99 - i)) : []})}));
        await flip(page, "google"); await page.fill("#key", key); await page.press("#key", "Enter"); await shut(page); await page.click("#locate"); await listed(page); await page.waitForTimeout(1200); const first = details().length; assert.ok(first > 0 && first < 7, `Zuerst nur, was zu sehen ist: ${first}`);
        if (!seen) { assert.match(await text(page, "#toast"), /Tageslimit/); await page.evaluate(() => { document.getElementById("toast").hidden = true; }); }
        for (let i = 0; i < 20; i++) { await page.locator("#list .item").nth(i).scrollIntoViewIfNeeded(); await page.waitForTimeout(400); } assert.equal(details().length, seen || first);
        if (!seen) { assert.ok(await page.locator("#toast").isHidden(), "Nur eine Meldung"); assert.ok(await page.locator("#list .pic").last().isVisible()); }
      }
    },
    async "Mehr Fotos und Bewertungen kommen auf Wunsch aus Googles Baustein"() {
      const {page, details, kit} = await device(), large = () => details().filter(b => !b.startsWith("klein")); await flip(page, "google"); await page.fill("#key", WRONG); await page.press("#key", "Enter"); await shut(page); await page.click("#locate"); await listed(page); const card = page.locator("#list .card").first();
      await card.click(); await settle(page); assert.equal(large().length, 0, "Erst auf Wunsch"); await page.click("#extra button"); await page.locator("#extra .error").waitFor(); assert.match(await text(page, "#extra .error"), /Schlüssel stimmt/); await shot(page, "baustein-abgelehnt");
      await page.click("#details [data-close]"); await page.locator("#details").waitFor({state: "hidden"}); await flip(page); await page.fill("#key", KEY); await page.press("#key", "Enter"); await page.click("#settings [data-close]"); await page.locator("#start").waitFor(); // Ein neuer Schlüssel gilt erst nach dem Neuladen
      await page.click("#locate"); await card.click(); await page.click("#extra button"); await page.locator("#extra article").waitFor(); await page.waitForFunction(() => document.querySelector("#extra gmp-place-details").shadowRoot.querySelector("img").naturalWidth); await shot(page, "baustein");
      assert.equal(kit().length, 2); const q = new URL(kit()[1].url).searchParams; assert.equal(q.get("key"), KEY); assert.equal(q.get("language"), "de"); assert.equal(kit()[1].headers.referer, undefined); assert.equal(large().at(-1), "g1"); const n = large().length;
      await page.click("#details [data-close]"); await page.locator("#details").waitFor({state: "hidden"}); await card.click(); await page.locator("#extra article").waitFor(); await settle(page); assert.equal(large().length, n, "Einmal geladen, bleibt es da");
    },
    async "Lädt Googles Skript nicht, steht da warum"() {
      const {context, page} = await device(); await context.route(/maps\.googleapis/, r => r.abort()); await flip(page, "google"); await page.fill("#key", KEY); await page.press("#key", "Enter"); await shut(page); await page.click("#locate"); await listed(page); await page.locator("#toast").waitFor(); assert.match(await text(page, "#toast"), /Baustein von Google lädt nicht/);
      await page.click("#list .card"); await page.click("#extra button"); await page.locator("#extra .error").waitFor(); assert.match(await text(page, "#extra .error"), /Baustein von Google lädt nicht/); assert.ok(await page.locator("#extra button").isEnabled());
    },
    async "A11: Russisch und Deutsch nach der Gerätesprache"() {
      for (const [locale, title, button] of [["ru-RU", "За углом", "Искать рядом со мной"], ["de-DE", "Um die Ecke", "Meinen Standort nutzen"]]) {
        const {page} = await device({locale}); assert.equal(await text(page, "h1"), title); assert.equal(await text(page, "#locate"), button); assert.doesNotMatch(await page.locator("body").innerHTML(), /\{\{|undefined/); if (locale === "ru-RU") await shot(page, "start-ru");
      }
    },
    async "A12: Das Beispiel braucht keinen Dienst"() {
      const {page, sent} = await device(); await shot(page, "start-hell"); await page.click("#demo"); await listed(page); assert.ok((await names(page)).length > 1); await page.selectOption("#rank", "DISTANCE"); await page.locator("#types button", {hasText: "Cafés"}).click(); assert.deepEqual(await names(page), ["Café Probe"]); await settle(page); assert.equal(sent.length, 0); await shot(page, "beispiel");
    },
    async "Dunkel und 320 Pixel breit, ohne seitliches Scrollen"() {
      const {page} = await device({colorScheme: "dark"}); await shot(page, "start-dunkel"); await flip(page, "osm"); await settle(page); await shot(page, "einstellungen-dunkel"); await shut(page); await page.click("#locate"); await listed(page); await shot(page, "liste-dunkel");
      const narrow = await device({viewport: {width: 320, height: 568}, colorScheme: "dark"}), p = narrow.page; await fits(p, "Start"); await flip(p, "google"); await settle(p); await p.locator("#settings summary").click(); await fits(p, "Einstellungen"); await p.locator("label.switch", {has: p.locator("#google")}).click(); await shut(p);
      for (const lang of ["de-DE", "ru-RU"]) { const d = await device({viewport: {width: 320, height: 568}, locale: lang}); await fits(d.page, `Start ${lang}`); await d.page.click("#demo"); await listed(d.page); await fits(d.page, `Liste ${lang}`); await d.page.click("#list .card"); await settle(d.page); await fits(d.page, `Einzelheiten ${lang}`); }
    },
    async "Im Launcher: antippen, Beispiel, OpenStreetMap einschalten, Standort"() {
      const {page, sent, overpass} = await device({}, ""), app = page.frameLocator("#frame iframe").frameLocator("iframe");
      await page.locator("#offers .standard", {hasText: "Um die Ecke"}).click(); await page.locator("#frame.ready").waitFor(); await app.locator("#demo").click(); await listed(app); assert.equal(sent.length, 0); await shot(page, "launcher-beispiel");
      await app.locator("#back").click(); await flip(app, "osm"); await shut(app); await app.locator("#locate").click();
      await page.locator("#ask[open]").waitFor(); await page.waitForTimeout(600); await page.click("#ask-yes"); await listed(app);
      assert.equal(overpass().length, 1); assert.equal(sent.length, 1); assert.match(new URLSearchParams(overpass()[0].body).get("data"), /,52\.52,13\.41\)/); assert.deepEqual(await names(app), ["Nah 150", "Mittel 390", "Fern 520"]); await shot(page, "launcher-liste");
      await flip(app, "google"); await app.locator("#key").fill(KEY); await app.locator("#key").press("Enter"); await shut(app); await app.locator("#list .card", {hasText: "Beliebt 400"}).click(); await app.locator("#extra button").click(); await app.locator("#extra article").waitFor();
      await until(() => app.locator("#extra img").evaluate(i => i.naturalWidth > 0)); await app.locator("#extra a").click(); await page.locator("#ask[open]").waitFor(); assert.match(await page.textContent("#ask"), /maps\.google\.com/); await shot(page, "launcher-baustein");
    },
  };

  let failed = 0;
  for (const [name, run] of Object.entries(parts)) { try { await run(); console.log(`ok  ${name}`); } catch (e) { failed++; console.error(`FEHLER  ${name}\n${e.stack.slice(0, 1500)}`); } }
  try { assert.deepEqual(asked.filter(a => !a.startsWith("GET ")), [], "Nichts wird hochgeladen"); assert.deepEqual(downloads, [], "Nichts wird gesichert"); } catch (e) { failed++; console.error(e.message); }
  if (problems.length) { failed++; console.error("Fehler auf der Seite:", [...new Set(problems)]); }
  console.log(failed ? `${failed} fehlgeschlagen` : "Alles bestanden"); process.exitCode = failed ? 1 : 0;
  await browser.close(); server.close();
})();
