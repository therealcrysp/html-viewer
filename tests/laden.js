/* Hilfen für alle Tests: Quelltexte lesen und die Seiten wie GitHub Pages ausliefern */
const fs = require("fs"), path = require("path"), http = require("http"), zlib = require("zlib"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"), LANGS = ["de", "ru"];
const TYPES = {html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", svg: "image/svg+xml", png: "image/png"};
/* Lädt Sprachpakete zusammen mit den Helfern aus gemeinsam/sprache.js. files: ihre Pfade, der Stern steht für die Sprache */
const packOf = (files, lang) => new Function("document", "localStorage", "navigator", `${read("gemeinsam/sprache.js")}; ${files.map(f => read(f.replace("*", lang)).replace('"use strict";', "")).join(";")}; return {T, many, listed, paragraph}`)({currentScript: {dataset: {sprache: lang}}, documentElement: {}}, {}, {language: lang});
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
module.exports = {root, read, packOf, rulesOf, wordsOf, beginner, versionOf, serve, LANGS};
