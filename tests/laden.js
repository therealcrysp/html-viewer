/* Hilfen für alle Tests: Quelltexte lesen und die Seiten wie GitHub Pages ausliefern */
const fs = require("fs"), path = require("path"), http = require("http"), zlib = require("zlib"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"), LANGS = ["de", "ru"];
const TYPES = {html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", svg: "image/svg+xml", png: "image/png"};
/* Die Regeln eines Spiels ohne Anzeige. pack: Sprachpaket, aus dem Wortgarten seine Buchstaben nimmt */
const rulesOf = (game, names, lang) => new Function(`"use strict"; const T = {}; ${lang ? read(`${game}/sprache/${lang}.js`).replace('"use strict";', "") : ""}; ${read(`${game}/regeln.js`)}; ${read(`${game}/level.js`)}; return {${names}}`)();
function wordsOf(lang) {
  const w = new Function(`${read(`wortgarten/woerter/${lang}.js`)}; return WORDS`)(), list = []; let last = "";
  for (const [, n, rest] of new TextDecoder(w.charset || "utf-8").decode(zlib.inflateRawSync(Buffer.from(w.all, "base64"))).matchAll(/([A-P])([^A-P]*)/g)) list.push(last = last.slice(0, n.charCodeAt(0) - 65) + rest);
  return {list, ...Object.fromEntries(["easy", "common", "hard"].map(k => [k, w[k].split(" ")]))};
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
module.exports = {root, read, rulesOf, wordsOf, versionOf, serve, LANGS};
