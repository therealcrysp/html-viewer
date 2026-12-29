/* Hilfen für alle Tests: Quelltexte lesen und die Seiten wie GitHub Pages ausliefern */
const fs = require("fs"), path = require("path"), http = require("http"), zlib = require("zlib"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"), LANGS = ["de", "ru"];
const TYPES = {html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", webmanifest: "application/manifest+json"};
/* Lädt Sprachpakete zusammen mit den Helfern aus gemeinsam/sprache.js. files: ihre Pfade, der Stern steht für die Sprache */
const packOf = (files, lang) => new Function("document", "localStorage", "navigator", `${read("gemeinsam/sprache.js")}; ${files.map(f => read(f.replace("*", lang)).replace('"use strict";', "")).join(";")}; return {T, many, listed, paragraph}`)({currentScript: {dataset: {sprache: lang}}, documentElement: {}, querySelector: () => null}, {}, {language: lang});
/* Die Regeln eines Spiels ohne Anzeige. lang: Sprache, aus deren Paket Wortgarten seine Buchstaben nimmt */
const rulesOf = (game, names, lang) => new Function("T", `"use strict"; ${read("gemeinsam/baukasten.js")}; ${read("gemeinsam/reise.js")}; ${read(`${game}/regeln.js`)}; ${fs.existsSync(path.join(root, game, "bauplaene.js")) ? read(`${game}/bauplaene.js`) : ""}; ${read(`${game}/level.js`)}; return {${names}}`)(lang ? packOf([`${game}/sprache/*.js`], lang).T : {});
/* list: alle gültigen Wörter, dazu die drei lesbaren Listen, von Hand ergänzte gelten auch. dropped: was darin steht, sich aber nicht legen lässt */
function wordsOf(lang) {
  const w = new Function(`${read(`wortgarten/woerter/${lang}.js`)}; ${read(`wortgarten/woerter/${lang}-alle.js`)}; return WORDS`)(), {readWords} = rulesOf("wortgarten", "readWords", lang), list = []; let last = "";
  for (const [, n, rest] of new TextDecoder(w.charset || "utf-8").decode(zlib.inflateRawSync(Buffer.from(w.all, "base64"))).matchAll(/([A-P])([^A-P]*)/g)) list.push(last = last.slice(0, n.charCodeAt(0) - 65) + rest);
  const mine = Object.fromEntries(["easy", "common", "hard"].map(k => [k, readWords(w[k])])), known = new Set(list), extra = Object.values(mine).flat().filter(x => !known.has(x));
  return {list: extra.length ? [...new Set([...list, ...extra])].sort() : list, ...mine, dropped: [w.easy, w.common, w.hard].join(" ").trim().split(/\s+/).filter(x => !readWords(x).length)};
}
/* Für Fragen zur Schwierigkeit von Wortgarten: rate liefert den Anteil der Probespiele eines Anfängers, die mit den Tropfen des Levels gelingen. Dazu die Regeln des Generators */
function beginner(games = 4) {
  const rules = rulesOf("wortgarten", "createRules, makeStage, rehearse, softer, trend, rise, hardOf, isPuzzle", "de"), {createRules, makeStage, rehearse, softer, isPuzzle} = rules, w = wordsOf("de"), words = createRules(8, "mittel").lexicon(w.list, w.common, w.hard, w.easy), made = {};
  const rate = (bases, stages, tries = 0) => { let won = 0, all = 0; for (const base of bases) for (const stage of stages) { if (isPuzzle(base, stage)) continue; const plan = softer(made[`${base} ${stage}`] ??= makeStage(words, base, stage), tries); for (let i = 0; i < games; i++, all++) { const n = rehearse(words, plan, 700 + i, 45, 2); won += n > 0 && n <= plan.fuel; } } return won / all; };
  return {...rules, made, rate};
}
const versionOf = game => +read(`${game}/angaben.js`).match(/version: (\d+)/)[1];
/* asked: Methode und Adresse jeder Anfrage, damit ein Test sieht, dass nichts hochgeladen wird */
async function serve() {
  const asked = [], server = http.createServer((q, a) => {
    asked.push(`${q.method} ${q.url}`); let f = path.join(root, path.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
    if (!f.startsWith(root) || f.includes(".git")) { a.statusCode = 403; return a.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    if (!fs.existsSync(f)) { a.statusCode = 404; return a.end(); }
    a.setHeader("content-type", TYPES[path.extname(f).slice(1)] || "application/octet-stream"); a.end(fs.readFileSync(f));
  });
  await new Promise(done => server.listen(0, done)); return {server, asked, url: `http://localhost:${server.address().port}/`};
}
/* Nachbau des öffentlichen PeerJS-Servers für alle Browsertests. Wie das Vorbild reicht er Nachrichten weiter, hebt sie kurz auf, solange das Ziel fehlt,
   lässt einen Platz nur mit demselben Schlüssel umziehen und trennt jeden, dessen Nachricht nicht die richtige Form hat.
   reachable: false schaltet ihn ab. hold: so lange hebt er auf. asleep: Plätze, deren Gerät schläft, Nachrichten an sie gehen verloren. refused: was die falsche Form hatte
   Dazu die beiden MQTT-Server für den Umweg. relays: welche davon erreichbar sind, mail: alles, was sie zu sehen bekamen, cut() trennt alle Geräte von ihnen */
function broker() {
  const seats = new Map(), waiting = [], self = {reachable: true, hold: 200, asleep: new Set(), refused: [], seats, attach, relays: {hivemq: true, emqx: true}, mail: [], cut() { for (const c of [...clients]) c.close(); }}, clients = new Set();
  const proper = ({type, dst, payload: p}) => typeof dst === "string" && p?.type === "data" && typeof p.connectionId === "string" &&
    (type === "CANDIDATE" ? typeof p.candidate?.candidate === "string" : /^(OFFER|ANSWER)$/.test(type) && /^v=0/.test(p.sdp?.sdp) && (type === "ANSWER" || !!p.label && p.reliable === true && !!p.serialization));
  async function attach(context) {
    await context.routeWebSocket(/hivemq|emqx/, ws => {
      const name = ws.url().match(/hivemq|emqx/)[0], rooms = new Set(), send = (...bytes) => ws.send(Buffer.from(bytes)), client = {name, rooms, ws, close() { clients.delete(client); ws.close(); }}, text = (b, at) => b.toString("utf8", at + 2, at + 2 + b.readUInt16BE(at));
      if (!self.relays[name]) return ws.close(); ws.onClose(() => clients.delete(client));
      ws.onMessage(b => {
        let i = 1, size = 0, shift = 0; do { size |= (b[i] & 127) << shift; shift += 7; } while (b[i++] > 127); const body = b.subarray(i); if (body.length !== size) return self.refused.push(`Länge ${size} statt ${body.length}`);
        if (b[0] === 0x10) { if (text(body, 0) !== "MQTT" || body[7] !== 2) self.refused.push("CONNECT"); clients.add(client); send(0x20, 2, 0, 0); }
        else if (!clients.has(client)) self.refused.push("vor CONNECT");
        else if (b[0] === 0x82) { rooms.add(text(body, 2)); send(0x90, 3, body[0], body[1], 0); }
        else if (b[0] === 0xa2) { rooms.delete(text(body, 2)); send(0xb0, 2, body[0], body[1]); }
        else if (b[0] === 0x30) { const room = text(body, 0); self.mail.push({name, room, data: body.toString("latin1")}); for (const c of clients) if (c.name === name && c.rooms.has(room)) c.ws.send(b); }
        else if (b[0] === 0xc0) send(0xd0, 0); else self.refused.push(`Art ${b[0]}`); // Mit Aufheben (retain) oder Quittung wäre es eine andere Zahl
      });
    });
    return context.routeWebSocket(/peerjs/, ws => {
      const q = new URL(ws.url()).searchParams, id = q.get("id"), token = q.get("token"), send = m => ws.send(JSON.stringify(m)), old = seats.get(id), leave = () => { if (seats.get(id) === seat) seats.delete(id); }, seat = {token, send, close() { leave(); ws.close(); }};
      if (!self.reachable) return ws.close(); if (old && old.token !== token) { send({type: "ID-TAKEN"}); return ws.close(); }
      if (old) { old.send({type: "ID-TAKEOVER"}); old.close(); } seats.set(id, seat); self.asleep.delete(id); ws.onClose(leave);
      setTimeout(() => { send({type: "OPEN"}); for (const m of waiting.filter(m => m.dst === id)) { waiting.splice(waiting.indexOf(m), 1); send(m); } }, 20);
      ws.onMessage(t => {
        const m = {...JSON.parse(t), src: id}, to = seats.get(m.dst); if (m.type === "HEARTBEAT") return; if (!proper(m)) { self.refused.push(m); return seat.close(); }
        if (to) { if (!self.asleep.has(m.dst)) to.send(m); return; }
        waiting.push(m); setTimeout(() => { if (!waiting.includes(m)) return; for (const x of waiting.filter(x => x.src === id && x.dst === m.dst)) waiting.splice(waiting.indexOf(x), 1); send({type: "EXPIRE", src: m.dst, dst: id}); }, self.hold);
      });
    });
  }
  return self;
}
/* Tippt den Griff des App-Launchers an. Er ist breiter, solange er wach ist, deshalb trifft der Tipp den Rand, der immer dazugehört. */
async function grip(page) {
  await page.locator("#handle").waitFor(); const r = await page.locator("#handle").boundingBox(); await page.mouse.click(r.x < 99 ? r.x + 8 : r.x + r.width - 8, r.y + r.height / 2); await page.locator("#menu[open]").waitFor();
}
module.exports = {root, read, packOf, rulesOf, wordsOf, beginner, versionOf, serve, broker, grip, LANGS};
