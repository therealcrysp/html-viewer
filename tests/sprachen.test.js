/* Sprachpakete ohne Browser prüfen: node --test tests/sprachen.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), {root, read, rulesOf, wordsOf, LANGS} = require("./laden.js");
const GROUPS = {oeffner: [""], wortgarten: ["gemeinsam", "wortgarten"], sternreise: ["gemeinsam", "sternreise"]};
const fileOf = (part, lang) => part ? `${part}/sprache/${lang}.js` : `oeffner/${lang}.js`;
/* Lädt Pakete zusammen mit den Helfern aus gemeinsam/sprache.js */
const load = (parts, lang) => new Function("document", "localStorage", "navigator", `${read("gemeinsam/sprache.js")}; ${parts.map(p => read(fileOf(p, lang)).replace('"use strict";', "")).join(";")}; return {T, many, listed}`)({currentScript: {dataset: {sprache: lang}}, documentElement: {}}, {}, {language: lang});
const packs = Object.fromEntries(Object.entries(GROUPS).map(([g, parts]) => [g, Object.fromEntries(LANGS.map(l => [l, load(parts, l).T]))]));
/* Alle Texte eines Pakets mit ihrem Weg. Funktionen werden mit Beispielen aufgerufen. */
function* texts(value, way = "") {
  if (typeof value === "string") yield [way, value];
  else if (typeof value === "function") { for (const args of [[3, 5, 2], ["Anna", "Ben", 4], [["Anna", "Ben"], 2]]) { let r; try { r = value(...args); } catch (e) { continue; } if (typeof r === "string") yield [`${way}()`, r]; else yield* texts(r, `${way}()`); } }
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) yield* texts(v, `${way}.${k}`);
}
const shape = v => typeof v === "function" ? "function" : Array.isArray(v) ? "array" : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map(k => [k, shape(v[k])])) : typeof v;

// Mehrzahlformen dürfen in einer Sprache fehlen: "Eis" bleibt Eis
const loose = s => typeof s === "object" ? Object.fromEntries(Object.entries(s).map(([k, v]) => [k, loose(v)])) : s === "array" ? "string" : s;
test("Jede Sprache hat dieselben Schlüssel", () => {
  for (const [name, p] of Object.entries(packs)) { const strip = T => { const s = shape(T); if (s.letters) for (const k of ["values", "weights", "codes", "goals"]) s.letters[k] = "object"; return s; }; assert.deepEqual(loose(strip(p.ru)), loose(strip(p.de)), name); }
});

test("Russisch enthält kein Deutsch und Deutsch kein Russisch", () => {
  const known = /^(?:HTML|CSS|JavaScript|localStorage|GitHub|Pages|Safari|Creative|Commons|Wi|Fi|IP|Internet|Android|iPhone|peerjs|com|therealcrysp|iOS|Anna|Ben|undefined)$/i; // Die letzten drei kommen aus den Beispielen
  for (const [name, p] of Object.entries(packs)) {
    let n = 0; for (const [way, text] of texts(p.ru)) { if (/^\.(?:letters\.codes|licenceNote)/.test(way)) continue; n++; const plain = text.replace(/<[^>]*>/g, " ").replace(/&\w+;/g, " "); for (const w of plain.match(/[A-Za-zÄÖÜäöüß]{2,}/g) || []) assert.match(w, known, `${name}${way}: ${text.slice(0, 120)}`); assert.doesNotMatch(plain, way.endsWith("()") ? /[„ß]/ : /[„ß]|undefined|NaN|\[object/, `${name}${way}`); }
    for (const [way, text] of texts(p.de)) { assert.doesNotMatch(text, /[А-Яа-яЁё]/, `${name}${way}`); if (!way.endsWith("()")) assert.doesNotMatch(text, /undefined|NaN|\[object/, `${name}${way}`); }
    assert.ok(n > 40, name);
  }
});

test("Jeder verwendete Text steht in den Paketen", () => {
  const js = dir => fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith(".js")).map(f => [`${dir}/${f}`, read(`${dir}/${f}`)]);
  for (const [name, files] of [["oeffner", [["index.html", read("index.html")]]], ...["wortgarten", "sternreise"].map(g => [g, [[`${g}/index.html`, read(`${g}/index.html`)], ...js(g)]]), ["gemeinsam", js("gemeinsam").filter(([f]) => !f.endsWith("sprache.js"))]]) for (const [file, text] of files) {
    const keys = [...text.matchAll(/\{\{(\w+)\}\}/g), ...text.matchAll(/(?<![\w$.])T\.(\w+)/g)].map(m => m[1]);
    for (const k of keys) for (const l of LANGS) for (const T of name === "gemeinsam" ? [packs.wortgarten[l], packs.sternreise[l]] : [packs[name][l]]) assert.ok(k in T, `${file}: ${k} fehlt auf ${l}`);
    // Was zu sehen ist, steht in den Paketen und nicht im Quelltext
    const code = text.replace(/<!--[\s\S]*?-->|<(?:meta|title)[^>]*>/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[\s;{}])\/\/.*$/gm, "$1"); for (const m of code.matchAll(/"[^"\n]*"|`[^`\n]*`/g)) if (!["\"schräg\"", "\"rückwärts\""].includes(m[0])) /* Kennungen im Speicher */ assert.doesNotMatch(m[0], /[äöüÄÖÜß„][a-zäöüß]/, `${file}: ${m[0].slice(0, 100)}`);
  }
});

test("Russische Mehrzahl", () => {
  const {many, listed} = load(["gemeinsam"], "ru"), forms = ["слово", "слова", "слов"]; assert.deepEqual([1, 2, 5, 11, 21, 22, 25, 112].map(n => many(n, forms)), ["1 слово", "2 слова", "5 слов", "11 слов", "21 слово", "22 слова", "25 слов", "112 слов"]); assert.equal(listed(["А", "Б", "В"]), "А, Б и В");
  assert.equal(load(["gemeinsam"], "de").many(1000, ["Wort", "Wörter"]), "1.000 Wörter");
});

for (const lang of LANGS) test(`Wortgarten auf ${lang}: Buchstaben, Wörter und Level passen zusammen`, () => {
  const L = packs.wortgarten[lang].letters, w = wordsOf(lang), {createRules, makeStage, rehearse} = rulesOf("wortgarten", "createRules, makeStage, rehearse", lang), R = createRules(8, "leicht"), lex = createRules(8, "mittel").lexicon(w.list, w.common, w.hard, w.easy), all = new Set(w.list);
  const plain = Object.fromEntries(Object.entries(L.codes).map(([a, b]) => [b, a])), alphabet = new Set(Object.keys(L.values).map(l => L.codes[l] || l.toLowerCase())); assert.deepEqual(Object.keys(L.weights).sort(), Object.keys(L.values).sort());
  assert.ok(w.list.length > 1e5); for (const x of w.list) for (const l of x) if (!alphabet.has(l)) assert.fail(`${x}: Buchstabe ${l} gibt es im Spiel nicht`);
  for (const [k, least] of [["easy", 1500], ["common", 4000], ["hard", 5000]]) { assert.ok(w[k].length > least, k); assert.equal(new Set(w[k]).size, w[k].length, `${k}: doppelt`); for (const x of w[k]) assert.ok(all.has(x), `${k}: ${x} gilt nicht`); }
  for (const l of [...L.vowels, ...L.hard, ...L.rare, ...L.rarest, ...Object.keys(L.goals)]) assert.ok(l in L.values, l);
  for (const [n, words] of Object.entries(L.mottos)) for (const x of words) { assert.equal(x.length, +n); for (const l of x) assert.ok(lex.deal.leicht.first[(L.codes[l] || l.toLowerCase())]?.length > 25, `Zu wenige Wörter mit ${l}`); }
  const sample = packs.wortgarten[lang].sample; assert.ok([...(Array.isArray(sample) ? sample.join("") : sample)].every(l => l in L.values || !/\p{L}/u.test(l)), "Beispielfeld");
  for (const stage of [1, 4, 9, 10]) { const p = makeStage(lex, 5, stage); assert.ok(p.goals.length && p.fuel > 3); assert.ok([0, 1, 2, 3].some(i => { const n = rehearse(lex, p, 40 + i, 60); return n && n <= p.fuel + 6; }), `Stufe ${stage} zu schaffen`); }
});

test("Öffner: Wer offline ist, findet alle Dateien im Speicher des Browsers", () => {
  const sw = read("sw.js"), kept = JSON.parse(sw.match(/addAll\((\[[^\]]*\])\)/)[1]); for (const f of kept) assert.ok(fs.existsSync(path.join(root, f)), f);
  const page = read("index.html"); for (const f of [page.match(/<script src="([^"]+)"/)[1], ...LANGS.map(l => page.match(/data-pakete="([^"]+)"/)[1].replace("*", l))]) assert.ok(kept.includes(f), f);
});
