/* Verbindung zwischen den Geräten im echten Browser prüfen: node tests/verbindung.browser.js [Ordner für Bilder] [Teil des Namens einer Prüfung]
   Geprüft wird an Blitzbirne, alle Spiele nutzen dieselbe Datei gemeinsam/verbindung.js. Nachgestellt ist, was echte Handys tun: Safari, das beim
   Abnehmen nicht nach Wegen sucht, ein Handy, das zwischendurch schläft, ein Code, der zu früh eingegeben wird. Dazu kommt die Einladung mit QR-Code und Link.
   Braucht Playwright mit Chromium. Der Vermittlungsserver wird nachgebaut, die Verbindung zwischen den Geräten ist echt. */
const {chromium} = require("playwright"), assert = require("node:assert/strict"), path = require("node:path"), {packOf, serve, broker} = require("./laden.js");
const shots = process.argv[2], only = process.argv[3] || "", textsOf = (game, lang) => packOf(["gemeinsam/sprache/*.js", `${game}/sprache/*.js`], lang).T, T = textsOf("blitzbirne", "de"), wait = ms => new Promise(done => setTimeout(done, ms));
async function until(test, what, ms = 15000) { for (const end = Date.now() + ms; Date.now() < end; await wait(50)) { const v = await test(); if (v) return v; } throw new Error(`Zeit abgelaufen: ${what}`); }

/* Läuft vor dem Spiel und zählt die Leitungen. kind: "safari" findet beim Abnehmen nur mit einem eigenen Kanal Wege, "deaf" nie, "wall" steht in einem Netz, das alles sperrt, wie Chrome auf Android 17 ohne „Geräte in der Nähe“. cutLines() kappt die direkte Leitung mitten im Spiel und sperrt danach neue */
const phone = kind => {
  const Real = RTCPeerConnection, strip = d => d && {type: d.type, sdp: d.sdp.replace(/a=candidate:[^\r\n]*\r\n/g, "")}; window.lines = {near: 0, far: 0}; const all = []; window.cutLines = () => { kind = "wall"; for (const pc of all) pc.close(); }; window.openWall = () => { kind = ""; }; window.muteLines = () => { kind = "wall"; for (const pc of all) pc.stuck = true; };
  window.RTCPeerConnection = class extends Real {
    constructor(o) { super({...o, iceServers: []}); lines[o.iceServers.length ? "far" : "near"]++; this.mute = kind === "wall"; all.push(this); }
    createDataChannel(...a) { this.own = true; const dc = super.createDataChannel(...a), send = dc.send.bind(dc); dc.send = m => { if (!this.stuck) send(m); }; dc.addEventListener("message", e => { if (this.stuck) e.stopImmediatePropagation(); }); return dc; }
    setRemoteDescription(d) { if (d.type === "offer" && (kind === "deaf" || kind === "safari" && !this.own)) this.mute = true; return super.setRemoteDescription(this.mute ? strip(d) : d); }
    addIceCandidate(c) { return this.mute ? Promise.resolve() : super.addIceCandidate(c); }
    get localDescription() { const d = super.localDescription; return this.mute ? strip(d) : d; }
    set onicecandidate(f) { super.onicecandidate = e => { if (!this.mute) f(e); }; }
  };
};

/* Zwei Handys und ihre Handgriffe. Jede Prüfung bekommt einen eigenen Vermittler. */
function tools(browser, url, name) {
  const office = broker(), problems = [];
  /* at: Adresse der Seite oder eine Einladung */
  const device = async (kind = "", {at = `${url}blitzbirne/`, locale = "de-DE", server = false, android} = {}) => {
    const context = await browser.newContext({viewport: {width: 390, height: 745}, hasTouch: true, locale, reducedMotion: "reduce"}), page = await context.newPage(); page.setDefaultTimeout(15000);
    page.on("pageerror", e => problems.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/favicon|WebSocket|Blocked autofocusing/.test(m.text())) problems.push(m.text()); });
    await page.addInitScript(phone, kind); if (server) await page.addInitScript(() => { for (const g of ["blitzbirne", "wortrennen", "steinrennen", "quatschkopf"]) localStorage.setItem(`${g}-server`, "an"); });
    if (android) await page.addInitScript(v => { window.fetched = []; window.fetch = (...a) => { fetched.push(a[0]); return Promise.reject(); }; Object.defineProperty(navigator, "userAgentData", {value: {getHighEntropyValues: async () => ({platform: "Android", platformVersion: v, brands: [{brand: "Chromium", version: "157"}, {brand: "Not(A:Brand", version: "8"}, {brand: "Google Chrome", version: "157"}]})}}); }, android);
    await office.attach(context); await page.goto(at); await loaded(page); return page;
  };
  const loaded = page => page.waitForFunction(() => document.querySelector("#create")?.disabled === false);
  /* Die Einladung, die der Spielleiter gerade zeigt */
  const invite = async page => { await page.click("#invite-open"); await page.locator("#qr svg").waitFor(); return page.evaluate(() => inviteLink()); };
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
  return {office, problems, url, device, loaded, invite, text, phase, lines, open, enter, asks, admit, hurry, sleep, shot, name};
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
    await until(async () => (await text(guest, "lobby-note")).startsWith(T.silent), "Hinweis beim Gast"); await shot(guest, "schlaeft"); await wait(4500); await wake(); await asks(guest, 7000); await admit(host, guest);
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
    for (let i = 0; i < 30; i++) office.seats.get(`blitzbirne-${code}`).send({type: "OFFER", src: `blitzbirne-gast-${String(i).padStart(24, "0")}`, dst: `blitzbirne-${code}`, payload: {type: "data", connectionId: `dc_${String(i).padStart(24, "0")}`, sdp, label: "rennen", reliable: true, serialization: "json"}});
    await enter(guest, code); await asks(guest); await admit(host, guest);
  },
  async "Falscher Code: Nach einer halben Minute steht der Grund auf der Startseite"({device, enter, hurry, text, shot}) {
    const guest = await device(); await enter(guest, "4711"); await until(async () => await text(guest, "lobby-note") === T.noLobby, "Hinweis"); await hurry(guest, 31);
    await guest.locator("#error").waitFor(); assert.equal(await text(guest, "error"), T.noLobby); assert.equal(await guest.inputValue("#code"), "4711"); await shot(guest, "falscher-code");
  },
  async "Kein Weg führt hin: Der Gast erfährt, woran es liegt"({office, device, open, enter, hurry, text, lines, shot}) {
    const [host, guest] = await Promise.all([device("wall"), device("wall")]), code = await open(host); await enter(guest, code); await until(async () => (await lines(guest)).far >= 2, "Zweiter Versuch von beiden Seiten"); await hurry(guest, 8);
    await until(async () => (await text(guest, "lobby-note")).startsWith(T.notFound), "Hinweis"); await shot(guest, "kein-weg"); await hurry(guest, 30); await guest.locator("#error").waitFor();
    const error = await text(guest, "error"); assert(error.startsWith(`${T.notFound} ${T.serverGuest[0][2]}`)); assert.match(error, /\(blitzbirne \d+.*: Vermittler ja, Antwort ja, direkt nein \d+\/\d+, über Server aus\)$/); await shot(guest, "kein-weg-ende");
  },
  async "Der Schalter ist von sich aus aus: Dann geht keine einzige Nachricht über einen Server, und der Vermittler erfährt nichts Persönliches"({office, device, open, enter, asks, admit, hurry, text}) {
    for (const wall of [false, true]) {
      const [host, guest] = await Promise.all([device(), device(wall ? "wall" : "")]); for (const page of [host, guest]) { assert.equal(await page.evaluate(() => viaServer), false); await page.evaluate(() => { const real = window.WebSocket; window.sockets = []; window.said = []; window.WebSocket = class extends real { constructor(u, p) { super(u, p); sockets.push(u); } send(d) { said.push(String(d)); super.send(d); } }; }); }
      const code = await open(host); await enter(guest, code); if (wall) { await wait(9000); await hurry(guest, 8); assert((await text(guest, "lobby-note")).startsWith(T.notFound)); assert.equal(await guest.locator("#server-card .need").textContent(), T.serverGuest[0][2]); } else { await asks(guest); await admit(host, guest); await guest.click("#ready"); await host.waitForFunction(() => !unready().length); await wait(1500); }
      for (const page of [host, guest]) { const {sockets, said, pass} = await page.evaluate(() => ({sockets, said, pass: room.pass})); assert(sockets.length && sockets.every(u => u.startsWith("wss://0.peerjs.com/")), sockets.join()); for (const m of said) { assert.doesNotMatch(m, /Anna|Ben|"key"|hello|players/); if (pass) assert(!m.includes(pass)); } }
      await host.close(); await guest.close();
    }
    assert.equal(office.mail.length, 0);
  },
  async "Der Schalter muss auf beiden Seiten an sein, das steht da, und er wirkt sofort"({office, device, open, enter, asks, admit, hurry, text, phase, shot}) {
    const [host, guest] = await Promise.all([device(), device("wall", {server: true})]), code = await open(host); await enter(guest, code); await until(async () => { await hurry(guest, 1); return /dort aus/.test(await text(guest, "lobby-note")) && await guest.locator("#server-card .need").textContent() === T.serverGuest[1][2]; }, "Der Gast sieht, was fehlt"); await until(async () => await host.locator("#code-card + #server-card.stuck").count() && await host.locator("#server-card .need").textContent() === T.serverHost[0][1], "Der Spielleiter sieht es auch, ganz oben"); await shot(host, "schalter-fehlt"); await host.click("#invite-open"); assert.equal(await host.locator("#invite-note + #server-invite.stuck .need").textContent(), T.serverHost[0][1]); await wait(400); await shot(host, "schalter-qr"); await host.click("#invite [data-close]"); await wait(400); assert.match(await text(guest, "lobby-note"), /über Server dort aus/); await shot(guest, "schalter-gast"); assert.equal(office.mail.length, 0);
    await host.locator(".card.server input").check(); await shot(host, "schalter-host"); await asks(guest, 12000); await admit(host, guest); assert.equal(await guest.evaluate(() => net.relay), true); assert.equal(await host.evaluate(() => localStorage.getItem("blitzbirne-server")), "an");
    await guest.locator(".card.server input").uncheck(); const from = office.mail.length; await until(() => host.evaluate(() => !net.ways().length), "Der Umweg endet", 25000); assert(office.mail.slice(from).every(m => m.room.endsWith("/1")), "Der Gast schickt sofort nichts mehr"); await wait(500); const n = office.mail.length; await wait(3000); assert.equal(office.mail.length, n, "Danach geht nichts mehr über den Server");
  },
  async "Der Schalter steht in jedem Spiel im Menü, ist aus und bleibt, wie man ihn stellt"({url, device, loaded, shot}) {
    for (const game of ["wortgarten", "sternreise", "blitzbirne", "quatschkopf", "wuerfeln", "rauswurf"]) {
      const page = await device("", {at: `${url}${game}/`}), box = page.locator("#settings .server input"); await page.evaluate(() => $("settings").showModal()); assert.equal(await box.isChecked(), false); await box.check(); await wait(400); await shot(page, `schalter-${game}`); await page.reload(); await loaded(page); assert.deepEqual(await page.evaluate(() => [viaServer, document.querySelector("#settings .server input").checked]), [true, true]);
      await page.evaluate(() => $("settings").showModal()); await box.uncheck(); assert.equal(await page.evaluate(() => Object.keys(localStorage).some(k => k.endsWith("-server"))), false); await page.close();
    }
  },
  async "Vor dem Verbinden steht schon da, wer welchen Schalter umstellen muss: beim Beitreten, in der Lobby und bei der Einladung"({device, invite, shot}) {
    const [host, guest] = await Promise.all([device(), device()]), need = (page, spot) => page.locator(`${spot} .need`).textContent(), sees = async (page, spot, text) => { assert.equal(await need(page, spot), text); await page.locator(`${spot} .need`).scrollIntoViewIfNeeded(); assert(await page.locator(`${spot} .need`).isVisible()); };
    await guest.click("#multi-go"); await guest.click("#be-guest"); await wait(500); await sees(guest, "#join", T.serverGuest[0][0]); await shot(guest, "schalter-beitreten"); await guest.locator("#join .server input").check(); await sees(guest, "#join", T.serverGuest[1][0]);
    await host.click("#multi-go"); await host.click("#be-host"); await wait(500); await sees(host, "#join", T.serverHost[0][0]); await host.fill("#name", "Anna"); await host.click("#create"); await host.waitForFunction(() => net?.ready); await sees(host, "#server-card", T.serverHost[0][0]);
    const off = await invite(host); assert.match(off, /#\d{4}-[\da-f]{6}$/); await sees(host, "#invite", T.serverHost[0][0]); await host.locator("#invite .server input").check(); await sees(host, "#invite", T.serverHost[1][0]); await shot(host, "schalter-einladung"); const on = await host.evaluate(() => inviteLink()); assert.equal(on, `${off}-s`);
    await host.evaluate(() => { window.sent = []; navigator.share = async d => { sent.push(d); }; }); await host.click("#invite-send"); assert.deepEqual(await host.evaluate(() => [sent[0].text, sent[0].url]), [`${T.inviteText} ${T.inviteServer}`, on]);
    const late = await device("", {at: on}); await sees(late, "#join", T.serverGuest[0][1]); await shot(late, "schalter-eingeladen"); await late.locator("#join .server input").check(); await sees(late, "#join", T.serverGuest[1][1]); await late.fill("#name", "Cleo"); await late.click("#enter"); await host.waitForFunction(() => room.players.length === 2);
  },
  async "Android 17: Chrome wird einmal nach Geräten in der Nähe gefragt, ältere und andere Geräte nicht"({device, open, enter, asks}) {
    const [host, guest, old] = await Promise.all([device("", {android: "17.0.0"}), device("", {android: "17.0.0"}), device("", {android: "16.0.0"})]), code = await open(host); await enter(guest, code); await asks(guest); await enter(old, code); await asks(old);
    for (const [page, n] of [[host, 3], [guest, 3], [old, 0]]) assert.deepEqual(await page.evaluate(() => fetched), ["https://192.168.255.253/", "https://172.31.255.253/", "https://10.255.255.253/"].slice(0, n)); assert.equal(await guest.evaluate(() => device), "Android 17 Google Chrome 157");
  },
  async "Kommt die Erlaubnis erst während der Suche, findet der Gast den Weg ohne Zutun"({device, open, enter, asks, admit}) {
    const [host, guest] = await Promise.all([device(), device("wall")]), code = await open(host); await enter(guest, code); await wait(5000); await guest.evaluate(() => openWall()); await asks(guest, 9000); await admit(host, guest); assert.equal(await guest.evaluate(() => net.relay), false);
  },
  async "Unsinn und Fluten beim Vermittler und in der Leitung stören niemanden"({office, device, open, enter, asks, admit, phase}) {
    const [host, guest, bad] = await Promise.all([device(), device(), device()]), code = await open(host); await enter(guest, code); await asks(guest); await admit(host, guest); await enter(bad, code); await asks(bad); await admit(host, bad); const seat = office.seats.get(`blitzbirne-${code}`), src = `blitzbirne-gast-${"a".repeat(24)}`, n = await host.evaluate(() => lines.near + lines.far);
    for (const m of [{type: "OFFER"}, {type: "OFFER", src, payload: {}}, {type: "OFFER", src: "fremd", payload: {connectionId: `dc_${"a".repeat(24)}`, sdp: {sdp: "v=0"}}}, {type: "OFFER", src, payload: {connectionId: `dc_${"b".repeat(24)}`, sdp: {sdp: "v".repeat(3e4)}}}, {type: "OFFER", src, payload: {connectionId: 7, sdp: {sdp: "v=0"}}}, {type: "CANDIDATE", src, payload: {connectionId: "x", candidate: 5}}]) seat.send(m);
    await wait(500); assert.equal(await host.evaluate(() => lines.near + lines.far), n);
    await bad.evaluate(() => { net.report({game: null, score: -5}); net.act({k: "x".repeat(9000)}); for (let i = 0; i < 400; i++) net.report({game: "x", score: 1e9}); }); await until(() => host.evaluate(() => net.ways().length === 1), "Wer flutet, fliegt aus der Leitung"); assert.deepEqual(await host.evaluate(() => room.players.map(p => p.score)), [0, 0, 0]); assert.equal(await phase(guest), "lobby");
  },
  async "Der direkte Weg ist gesperrt: Der Gast ist trotzdem in wenigen Sekunden drin, und der Server sieht nur Verschlüsseltes"({office, device, open, enter, asks, admit, text, shot}) {
    const [host, guest] = await Promise.all([device("", {server: true}), device("wall", {server: true})]), code = await open(host); await enter(guest, code); const start = Date.now(); await asks(guest); assert(Date.now() - start < 6000, `${Date.now() - start} ms`); await admit(host, guest);
    assert.equal(await text(guest, "people-card").then(t => t.includes(T.ways([T.way(true)]))), true); assert((await text(host, "people-card")).includes(T.ways([`Ben ${T.way(true)}`]))); await shot(host, "umweg-host"); await shot(guest, "umweg-gast");
    await guest.click("#ready"); await host.waitForFunction(() => !unready().length); assert(office.mail.length > 5); for (const m of office.mail) assert.doesNotMatch(m.data, /Ben|Anna|hello|state|players/); const n = office.mail.length; await wait(5000); assert(office.mail.length - n < 30, `${office.mail.length - n} Nachrichten in 5 s`);
    await guest.click("#leave-lobby"); await until(() => host.evaluate(() => room.players.length === 1), "Abgemeldet"); await wait(800); assert.equal(await guest.evaluate(() => detour.up()), false, "Danach bleibt keine Verbindung offen");
  },
  async "Fällt einer der Server aus oder reißen alle ab, geht es über den Umweg weiter"({office, device, open, enter, asks, admit, text}) {
    const [host, guest] = await Promise.all([device("wall", {server: true}), device("wall", {server: true})]), code = await open(host); office.relays.hivemq = false; await enter(guest, code); await asks(guest); await admit(host, guest);
    office.relays.hivemq = true; await wait(4000); office.relays.emqx = false; office.cut(); await until(async () => office.mail.at(-1).name === "hivemq", "Der andere übernimmt"); await guest.click("#ready"); await host.waitForFunction(() => !unready().length); assert.equal(await text(guest, "lobby-title"), T.youreIn); assert.equal(await host.evaluate(() => room.players[1].online), true);
  },
  async "Einer direkt, einer über den Server: Beide spielen dasselbe Rennen, und nichts kommt doppelt an"({device, open, invite, enter, asks, admit, phase}) {
    const [host, near, far] = await Promise.all([device("", {server: true}), device("", {server: true}), device("wall", {server: true})]), code = await open(host); await enter(near, code); await asks(near); await admit(host, near); await enter(far, code); await asks(far); await admit(host, far);
    assert.deepEqual(await host.evaluate(() => net.ways().map(([, relay]) => relay)), [false, true]); for (const page of [near, far]) await page.click("#ready"); await host.waitForFunction(() => !unready().length); await host.evaluate(() => net.start());
    for (const page of [near, far]) await until(async () => await phase(page) === "race", "Das Rennen beginnt"); const [a, b, c] = await Promise.all([host, near, far].map(page => page.evaluate(() => room.startsAt))); assert(Math.max(a, b, c) - Math.min(a, b, c) < 150, `Start: ${[b - a, c - a]} ms`);
    await far.evaluate(() => net.report({game: room.game.id, score: 3, count: 3})); await until(() => near.evaluate(() => room.players[2].score === 3), "Der Stand kommt an");
    await host.evaluate(() => { window.heardActs = []; GAME.act = (id, m) => heardActs.push([id, m.k]); }); await far.evaluate(() => { for (let k = 0; k < 5; k++) net.act({k}); }); await wait(2500); assert.deepEqual(await host.evaluate(() => heardActs), [0, 1, 2, 3, 4].map(k => [2, k]));
  },
  async "Die direkte Leitung reißt mitten im Rennen: Es geht über den Server weiter, mit Platz, Stand und allem, was dabei getippt wurde"({device, open, enter, asks, admit, phase}) {
    const [host, guest] = await Promise.all([device("", {server: true}), device("", {server: true})]), code = await open(host); await enter(guest, code); await asks(guest); await admit(host, guest); assert.deepEqual(await host.evaluate(() => net.ways().map(([, r]) => r)), [false]);
    await guest.click("#ready"); await host.waitForFunction(() => !unready().length); await host.evaluate(() => { window.heardActs = []; GAME.act = (id, m) => heardActs.push(m.k); net.start(); }); await until(async () => await phase(guest) === "race", "Das Rennen beginnt"); const began = await guest.evaluate(() => { net.report({game: room.game.id, score: 2, count: 2}); return room.startsAt; }); await wait(300);
    await guest.evaluate(() => { cutLines(); window.gone = 0; setInterval(() => { if (net.lost) gone++; }, 100); for (let k = 0; k < 4; k++) net.act({k}); }); await until(() => guest.evaluate(() => net.relay && !net.lost), "Über den Server"); await until(() => host.evaluate(() => heardActs.length >= 4), "Alles kommt an"); await wait(1500);
    assert.deepEqual(await host.evaluate(() => heardActs), [0, 1, 2, 3]); assert.equal(await guest.evaluate(() => gone), 0, "Niemand sieht den Abbruch"); assert.equal(await guest.evaluate(() => room.startsAt), began); assert.deepEqual(await host.evaluate(() => room.players.map(p => [p.id, p.score, p.online])), [[0, 0, true], [1, 2, true]]);
  },
  async "Die direkte Leitung verstummt, ohne zu reißen: Der Gast merkt es und wechselt"({device, open, enter, asks, admit}) {
    const [host, guest] = await Promise.all([device("", {server: true}), device("", {server: true})]), code = await open(host); await enter(guest, code); await asks(guest); await admit(host, guest);
    await guest.evaluate(() => muteLines()); await until(() => guest.evaluate(() => net.relay && !net.lost), "Über den Server", 12000); await guest.click("#ready"); await host.waitForFunction(() => !unready().length); assert.equal(await host.evaluate(() => room.players.length), 2);
  },
  async "Der Spielleiter ist im Hintergrund, alle hängen am Server: Danach geht es ohne Zutun weiter"({device, open, enter, asks, admit, sleep, text}) {
    const [host, guest] = await Promise.all([device("wall", {server: true}), device("wall", {server: true})]), code = await open(host); await enter(guest, code); await asks(guest); await admit(host, guest); const wake = await sleep(host, code);
    await until(async () => await text(guest, "lobby-title") === T.lost, "Der Gast merkt es"); await wait(6000); await wake(); await until(async () => await text(guest, "lobby-title") === T.youreIn, "Wieder da", 20000); await guest.click("#ready"); await host.waitForFunction(() => !unready().length && room.players.length === 2);
  },
  async "Alle vier Spiele kommen über den Umweg in ein Rennen, und ein Tippen kommt an"({url, device, loaded, asks, admit, phase}) {
    for (const game of ["wortgarten", "sternreise", "quatschkopf"]) {
      const [host, guest] = await Promise.all(["", "wall"].map(kind => device(kind, {at: `${url}${game}/`, server: true}))), T = textsOf(game, "de"); if (game === "wortgarten") for (const page of [host, guest]) { await page.click("#setup-next"); await page.click("#setup-next"); }
      await host.click("#multi-go"); await host.click("#be-host"); await host.fill("#name", "Anna"); await host.click("#create"); await host.waitForFunction(() => net?.ready); await guest.click("#multi-go"); await guest.click("#be-guest"); await guest.fill("#name", "Ben"); await guest.fill("#code", await host.evaluate(() => room.code)); await guest.click("#enter"); await asks(guest);
      await host.getByRole("button", {name: T.admit}).click(); await until(async () => await phase(guest) === "lobby", `${game}: in der Lobby`); assert.equal(await guest.evaluate(() => net.relay), true); await guest.click("#ready"); await host.waitForFunction(() => !unready().length); await host.click("#start-race"); await until(async () => await phase(guest) === "race", `${game}: im Rennen`);
      if (game === "quatschkopf") { // Der Gast sucht die Frage aus, und genau diese kommt an
        const asked = await host.evaluate(() => { const {g} = room.game.table; g.admin = 1; net.change(); return g.offer[1]; }); await guest.waitForFunction(() => seen?.phase === "ask" && seen.admin === 1); await guest.evaluate(() => act({do: "ask", n: 1}));
        await host.waitForFunction(() => room.game.table.g.phase !== "ask"); assert.equal(await host.evaluate(() => room.game.table.g.ask), asked);
        await host.evaluate(() => { const {g} = room.game.table; g.admin = 0; net.change(); }); await guest.waitForFunction(() => seen?.phase === "write" && seen.admin === 0); await guest.evaluate(() => { const v = lookNow(); act({do: "send", cards: v.hand.slice(0, Rules.needOf(v.ask))}); }); await host.waitForFunction(() => room.game.table.g.sent[1]?.length || room.game.table.g.phase !== "write");
      }
      else { await guest.evaluate(() => net.report({game: room.game.id, score: 7, count: 1})); await until(() => host.evaluate(() => room.players[1].score === 7), `${game}: Punkte kommen an`); }
      await host.close(); await guest.close();
    }
  },
  async "Einladung: Wer den QR-Code scannt, gibt keinen Code ein und ist ohne Rückfrage drin"({url, device, loaded, open, invite, text, phase, shot}) {
    const host = await device(), code = await open(host), link = await invite(host); assert.match(link, new RegExp(`^${url}blitzbirne/#${code}-[\\da-f]{6}$`)); assert.equal(await text(host, "guests"), T.nobodyYet); await shot(host, "einladen");
    const [wide, high, dot] = await host.evaluate(() => { const b = document.querySelector("#qr svg").getBoundingClientRect(); return [b.width, b.height, b.width / qr(inviteLink()).length]; }); assert.equal(wide, high); assert(dot >= 3 && Number.isInteger(dot), `${dot} Punkte je Kästchen`);
    const guest = await device("", {at: link}); assert.equal(await text(guest, "step-title"), T.invited); assert.equal(await guest.locator("#code").isVisible(), false); await shot(guest, "eingeladen"); await guest.fill("#name", "Ben"); await guest.click("#enter");
    await until(async () => await phase(guest) === "lobby", "Der Gast ist gleich drin"); await until(async () => await text(host, "guests") === T.joined(["Ben"]), "Der Spielleiter sieht ihn unter dem QR-Code"); assert.equal(await host.locator("#requests .card").count(), 0);
    assert.equal(guest.url(), `${url}blitzbirne/`); await guest.reload(); await loaded(guest); await guest.click("#resume-go"); await until(async () => await phase(guest) === "lobby", "Nach dem Neuladen geht es weiter"); assert.equal(await host.evaluate(() => room.players.length), 2);
  },
  async "Einladung: Wer den Code eintippt, klopft auch dort an. Nach dem Entfernen fragt auch der Eingeladene wieder"({device, open, enter, invite, asks, admit, text, phase, shot}) {
    const [host, other] = await Promise.all([device(), device()]), code = await open(host), link = await invite(host), guest = await device("", {at: link}); await guest.fill("#name", "Cem"); await guest.click("#enter"); await until(async () => await phase(guest) === "lobby", "Der Eingeladene ist drin");
    await enter(other, code); await asks(other); await host.locator("#invite #requests .card").waitFor(); await shot(host, "klopft"); await admit(host, other); await until(async () => await text(host, "guests") === T.joined(["Cem", "Ben"]), "Beide stehen da");
    await host.click("#invite [data-close]"); await host.locator("#invite").waitFor({state: "hidden"}); await host.waitForFunction(() => document.querySelector("#code-card").nextElementSibling.id === "requests");
    await host.getByRole("button", {name: T.kick("Cem")}).click(); await guest.locator("#error").waitFor(); assert.equal(await text(guest, "error"), T.reasons.removed); assert.equal(await guest.locator("#code").isVisible(), true); assert.equal(await text(guest, "step-title"), T.youGuest);
    await guest.click("#enter"); await asks(guest); assert.notEqual(await invite(host), link); await admit(host, guest);
  },
  async "Einladung: Nach dem Rennen wartet der Neue, bis die Lobby wieder offen ist, dann ist er drin"({device, open, enter, invite, asks, admit, phase}) {
    const [host, guest] = await Promise.all([device(), device()]), code = await open(host), link = await invite(host); await enter(guest, code); await asks(guest); await admit(host, guest); await guest.click("#ready"); await host.waitForFunction(() => !unready().length); await host.evaluate(() => net.start());
    await until(async () => await phase(guest) === "race", "Das Rennen beginnt"); assert.equal(await host.locator("#invite").isVisible(), false); await guest.evaluate(() => net.report({game: room.game.id, score: room.options.goal, count: 9})); await until(async () => await phase(host) === "done", "Das Rennen ist vorbei");
    const late = await device("", {at: link}); await late.fill("#name", "Dana"); await late.click("#enter"); await asks(late); await host.click("#again"); await until(async () => await phase(late) === "lobby", "Der Neue ist ohne Rückfrage drin");
  },
  async "Einladung zu Wortgarten: Alle bekommen dieselbe Sprache, auch nach dem Neuladen"({url, device, loaded, open, invite, phase}) {
    const host = await device("", {at: `${url}wortgarten/`, locale: "ru-RU"}); await host.click("#setup-next"); await host.click("#setup-next"); const code = await open(host), link = await invite(host); assert.match(link, new RegExp(`#${code}-[\\da-f]{6}-ru$`));
    const guest = await device("", {at: link}); assert.equal(await guest.evaluate(() => LANG), "ru"); assert.equal(await guest.textContent("#step-title"), textsOf("wortgarten", "ru").invited); await guest.fill("#name", "Ben"); await guest.click("#enter"); await until(async () => await phase(guest) === "lobby", "Der Gast ist drin");
    assert.equal(guest.url(), `${url}wortgarten/`); await guest.reload(); await loaded(guest); assert.equal(await guest.evaluate(() => LANG), "ru"); await guest.click("#resume-go"); await until(async () => await phase(guest) === "lobby", "Nach dem Neuladen geht es weiter");
  },
  async "Einladung verschicken: über das Menü des Handys, sonst kopiert, sonst steht der Link da"({device, open, invite, text}) {
    const host = await device(); await open(host); const link = await invite(host), send = () => host.click("#invite-send"), label = () => text(host, "invite-send"); assert.equal(await label(), T.copyLink);
    const fake = (share, copy) => host.evaluate(([share, copy]) => { window.sent = []; const out = (kind, trouble) => async what => { sent.push([kind, what]); if (trouble) throw new DOMException("", trouble); }; Object.defineProperty(navigator, "share", {configurable: true, value: share === null ? undefined : out("share", share)}); Object.defineProperty(navigator, "clipboard", {configurable: true, value: {writeText: out("copy", copy)}}); }, [share, copy]);
    const again = async () => { await host.click("#invite [data-close]"); await host.locator("#invite").waitFor({state: "hidden"}); await host.click("#invite-open"); }, sent = () => host.evaluate(() => window.sent);
    await fake("", ""); await again(); assert.equal(await label(), T.sendLink); await send(); assert.deepEqual(await sent(), [["share", {title: T.title, text: T.inviteText, url: link}]]);
    await fake("AbortError", ""); await send(); assert.equal((await sent()).length, 1); assert.equal(await label(), T.sendLink);
    await fake("NotAllowedError", ""); await send(); await until(async () => await label() === T.linkCopied, "kopiert"); assert.deepEqual((await sent())[1], ["copy", link]); await until(async () => await label() === T.copyLink, "Der Knopf ist wieder bereit");
    await fake(null, "NotAllowedError"); await send(); await until(async () => await text(host, "invite-note") === link, "Der Link steht da"); await again(); assert.equal(await text(host, "invite-note"), T.inviteNote);
  },
  async "Ohne Vermittler sagen es beide sofort"({office, device, enter, text}) {
    const [host, guest] = await Promise.all([device(), device()]); office.reachable = false; await enter(guest, "4711"); await host.click("#multi-go"); await host.click("#be-host"); await host.fill("#name", "Anna"); await host.click("#create");
    for (const page of [host, guest]) { await page.locator("#error").waitFor(); assert((await text(page, "error")).startsWith(T.noServer)); }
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
