/* Verbindung zwischen den Geräten im echten Browser prüfen: node tests/verbindung.browser.js [Ordner für Bilder] [Teil des Namens einer Prüfung]
   Geprüft wird an Blitzbirne, alle Spiele nutzen dieselbe Datei gemeinsam/verbindung.js. Nachgestellt ist, was echte Handys tun: Safari, das beim
   Abnehmen nicht nach Wegen sucht, ein Handy, das zwischendurch schläft, ein Code, der zu früh eingegeben wird.
   Braucht Playwright mit Chromium. Der Vermittlungsserver wird nachgebaut, die Verbindung zwischen den Geräten ist echt. */
const {chromium} = require("playwright"), assert = require("node:assert/strict"), path = require("node:path"), {packOf, serve, broker} = require("./laden.js");
const shots = process.argv[2], only = process.argv[3] || "", {T} = packOf(["gemeinsam/sprache/*.js", "blitzbirne/sprache/*.js"], "de"), wait = ms => new Promise(done => setTimeout(done, ms));
async function until(test, what, ms = 15000) { for (const end = Date.now() + ms; Date.now() < end; await wait(50)) { const v = await test(); if (v) return v; } throw new Error(`Zeit abgelaufen: ${what}`); }

/* Läuft vor dem Spiel und zählt die Leitungen. kind: "safari" findet beim Abnehmen nur mit einem eigenen Kanal Wege, "deaf" nie, "wall" steht in einem Netz, das alles sperrt */
const phone = kind => {
  const Real = RTCPeerConnection, strip = d => d && {type: d.type, sdp: d.sdp.replace(/a=candidate:[^\r\n]*\r\n/g, "")}; window.lines = {near: 0, far: 0};
  window.RTCPeerConnection = class extends Real {
    constructor(o) { super({...o, iceServers: []}); lines[o.iceServers.length ? "far" : "near"]++; this.mute = kind === "wall"; }
    createDataChannel(...a) { this.own = true; return super.createDataChannel(...a); }
    setRemoteDescription(d) { if (d.type === "offer" && (kind === "deaf" || kind === "safari" && !this.own)) this.mute = true; return super.setRemoteDescription(this.mute ? strip(d) : d); }
    addIceCandidate(c) { return this.mute ? Promise.resolve() : super.addIceCandidate(c); }
    get localDescription() { const d = super.localDescription; return this.mute ? strip(d) : d; }
    set onicecandidate(f) { super.onicecandidate = e => { if (!this.mute) f(e); }; }
  };
};

/* Zwei Handys und ihre Handgriffe. Jede Prüfung bekommt einen eigenen Vermittler. */
function tools(browser, url, name) {
  const office = broker(), problems = [];
  const device = async (kind = "") => {
    const context = await browser.newContext({viewport: {width: 390, height: 745}, hasTouch: true, locale: "de-DE", reducedMotion: "reduce"}), page = await context.newPage(); page.setDefaultTimeout(15000);
    page.on("pageerror", e => problems.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/favicon|WebSocket|Blocked autofocusing/.test(m.text())) problems.push(m.text()); });
    await page.addInitScript(phone, kind); await office.attach(context); await page.goto(`${url}blitzbirne/`); await page.waitForFunction(() => document.querySelector("#crowd").children.length); return page;
  };
  const text = (page, id) => page.textContent(`#${id}`).then(t => t.replaceAll("\u00a0", " ")), phase = page => page.evaluate(() => room?.phase), lines = page => page.evaluate(() => window.lines);
  const open = async page => { await page.click("#multi-go"); await page.click("#be-host"); await page.fill("#name", "Anna"); await page.click("#create"); await page.waitForFunction(() => net?.ready); return page.evaluate(() => room.code); };
  const enter = async (page, code) => { await page.click("#multi-go"); await page.click("#be-guest"); await page.fill("#name", "Ben"); await page.fill("#code", code); await page.click("#enter"); };
  const asks = (page, ms) => until(async () => await phase(page) === "ask", "Der Gast fragt an", ms);
  const admit = async (host, guest) => { await host.getByRole("button", {name: T.admit}).click(); await until(async () => await phase(guest) === "lobby", "Der Gast ist in der Lobby"); };
  /* Jeder Besuch der Seite zählt wie eine verstrichene Sekunde, so muss niemand warten. */
  const hurry = (page, seconds) => page.evaluate(n => { for (let i = 0; i < n; i++) document.dispatchEvent(new Event("visibilitychange")); }, seconds);
  /* Schläft wie ein Handy, dessen Browser im Hintergrund liegt: Nichts läuft mehr, der Vermittler hält den Platz aber noch für besetzt. */
  const sleep = async (page, code) => { const cdp = await page.context().newCDPSession(page); office.asleep.add(`blitzbirne-${code}`); await cdp.send("Debugger.enable"); await cdp.send("Debugger.pause"); return () => cdp.send("Debugger.disable"); };
  const shot = async (page, what) => { if (shots) await page.screenshot({path: path.join(shots, `verbindung-${what}.png`)}); };
  return {office, problems, device, text, phase, lines, open, enter, asks, admit, hurry, sleep, shot, name};
}

const CHECKS = {
  async "Beitreten geht schnell, über eine einzige Leitung und ohne fremde Hilfe"({device, open, enter, asks, admit, lines}) {
    const [host, guest] = await Promise.all([device(), device()]), code = await open(host); await enter(guest, code); const start = Date.now(); await asks(guest); const took = Date.now() - start; assert(took < 3000, `${took} ms`);
    await admit(host, guest); await wait(3000); for (const page of [host, guest]) assert.deepEqual(await lines(page), {near: 1, far: 0});
  },
  async "Safari nimmt ab: Der eigene Kanal bringt es zum Suchen"({device, open, enter, asks, admit, lines}) {
    const [host, guest] = await Promise.all([device("safari"), device()]), code = await open(host); await enter(guest, code); await asks(guest); await admit(host, guest); assert.deepEqual(await lines(host), {near: 1, far: 0});
  },
  async "Ein Handy findet beim Abnehmen nie einen Weg: Es ruft selbst zurück"({device, open, enter, asks, admit, lines}) {
    const [host, guest] = await Promise.all([device("deaf"), device()]), code = await open(host); await enter(guest, code); await asks(guest); await admit(host, guest); assert((await lines(host)).far >= 1);
    await wait(1500); assert.equal(await host.evaluate(() => room.players.length), 2); assert.equal(await host.evaluate(() => room.players[1].online), true);
  },
  async "Der Code kommt zu früh: Der Gast sieht einen Hinweis und ist drin, sobald die Lobby offen ist"({device, open, enter, asks, admit, text, phase, shot}) {
    const [host, guest] = await Promise.all([device(), device()]), code = await open(host); await host.reload(); await enter(guest, code);
    await until(async () => await text(guest, "lobby-note") === T.noLobby, "Hinweis beim Gast"); assert.equal(await phase(guest), "connect"); await shot(guest, "keine-lobby"); await wait(1500);
    await host.click("#resume-go"); await asks(guest, 9000); assert.equal(await text(guest, "lobby-note"), ""); await admit(host, guest);
  },
  async "Der Spielleiter verschickt den Code und kommt zurück: Die Lobby ist sofort wieder da"({device, open, enter, asks, admit, hurry, sleep, text, shot}) {
    const [host, guest] = await Promise.all([device(), device()]), code = await open(host), wake = await sleep(host, code); await enter(guest, code); await wait(1500); await hurry(guest, 7);
    await until(async () => await text(guest, "lobby-note") === T.silent, "Hinweis beim Gast"); await shot(guest, "schlaeft"); await wait(4500); await wake(); await asks(guest, 7000); await admit(host, guest);
  },
  async "Reißt die Leitung beim Warten, fragt der Gast nicht zweimal"({device, open, enter, asks, admit, sleep, text}) {
    const [host, guest] = await Promise.all([device(), device()]), code = await open(host); await enter(guest, code); await asks(guest); const wake = await sleep(host, code);
    await until(async () => await text(guest, "lobby-title") === T.lost, "Der Gast merkt es"); await wake(); await until(async () => await text(guest, "lobby-title") === T.asked, "Der Gast wartet wieder"); await wait(800);
    assert.equal(await host.getByRole("button", {name: T.admit}).count(), 1); await admit(host, guest);
  },
  async "Neu laden: Der alte Platz beim Vermittler gilt noch und zieht trotzdem sofort um"({office, device, open, enter, asks, admit}) {
    const [host, guest] = await Promise.all([device(), device()]), code = await open(host), id = `blitzbirne-${code}`, {token} = office.seats.get(id); await host.reload(); office.seats.set(id, {token, send() {}, close() {}});
    const start = Date.now(); await host.click("#resume-go"); await host.waitForFunction(() => net?.ready); assert(Date.now() - start < 2500); await enter(guest, code); await asks(guest); await admit(host, guest);
  },
  async "Der Platz des Gastes fällt beim Suchen weg: Er sucht weiter"({office, device, open, enter, asks, admit, text}) {
    const [host, guest] = await Promise.all([device(), device()]), code = await open(host); await host.reload(); await enter(guest, code); await until(async () => await text(guest, "lobby-note") === T.noLobby, "Hinweis beim Gast");
    for (const [id, seat] of [...office.seats]) if (/gast/.test(id)) seat.close(); await host.click("#resume-go"); await asks(guest, 9000); await admit(host, guest);
  },
  async "Viele Anrufe von längst Gegangenen halten niemanden auf"({office, device, open, enter, asks, admit}) {
    const [host, guest] = await Promise.all([device(), device()]), code = await open(host), sdp = await guest.evaluate(async () => { const pc = new RTCPeerConnection({iceServers: []}); pc.createDataChannel("x"); const {type, sdp} = await pc.createOffer(); pc.close(); return {type, sdp}; });
    for (let i = 0; i < 30; i++) office.seats.get(`blitzbirne-${code}`).send({type: "OFFER", src: `blitzbirne-gast-alt${i}`, dst: `blitzbirne-${code}`, payload: {type: "data", connectionId: `dc_${i}`, sdp, label: "rennen", reliable: true, serialization: "json"}});
    await enter(guest, code); await asks(guest); await admit(host, guest);
  },
  async "Falscher Code: Nach einer halben Minute steht der Grund auf der Startseite"({device, enter, hurry, text, shot}) {
    const guest = await device(); await enter(guest, "4711"); await until(async () => await text(guest, "lobby-note") === T.noLobby, "Hinweis"); await hurry(guest, 31);
    await guest.locator("#error").waitFor(); assert.equal(await text(guest, "error"), T.noLobby); assert.equal(await guest.inputValue("#code"), "4711"); await shot(guest, "falscher-code");
  },
  async "Kein Weg führt hin: Der Gast erfährt, woran es liegt"({device, open, enter, hurry, text, lines, shot}) {
    const [host, guest] = await Promise.all([device("wall"), device("wall")]), code = await open(host); await enter(guest, code); await until(async () => (await lines(guest)).far >= 2, "Zweiter Versuch von beiden Seiten"); await hurry(guest, 8);
    await until(async () => await text(guest, "lobby-note") === T.notFound, "Hinweis"); await shot(guest, "kein-weg"); await hurry(guest, 30); await guest.locator("#error").waitFor(); assert.equal(await text(guest, "error"), T.notFound);
  },
  async "Ohne Vermittler sagen es beide sofort"({office, device, enter, text}) {
    const [host, guest] = await Promise.all([device(), device()]); office.reachable = false; await enter(guest, "4711"); await host.click("#multi-go"); await host.click("#be-host"); await host.fill("#name", "Anna"); await host.click("#create");
    for (const page of [host, guest]) { await page.locator("#error").waitFor(); assert.equal(await text(page, "error"), T.noServer); }
  },
};

(async () => {
  const {server, url} = await serve(), browser = await chromium.launch({args: ["--disable-features=WebRtcHideLocalIpsWithMdns"]}), list = Object.entries(CHECKS).filter(([name]) => name.includes(only)); let failed = 0;
  const lane = async () => {
    for (let next; next = list.shift();) {
      const [name, check] = next, t = tools(browser, url, name), start = Date.now();
      try { await check(t); assert.deepEqual(t.problems, []); assert.deepEqual(t.office.refused, [], "Der echte Server hätte getrennt"); console.log(`ok  ${name} (${((Date.now() - start) / 1000).toFixed(1)} s)`); }
      catch (e) { failed++; console.log(`FEHLER  ${name}\n${e.stack}`, t.problems); }
    }
  };
  await Promise.all([lane(), lane(), lane()]); await browser.close(); server.close(); console.log(failed ? `${failed} fehlgeschlagen` : "Alles bestanden"); process.exitCode = failed ? 1 : 0;
})();
