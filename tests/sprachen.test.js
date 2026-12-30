/* Sprachpakete ohne Browser prüfen: node --test tests/sprachen.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), {root, read, packOf, rulesOf, wordsOf, LANGS} = require("./laden.js");
const APPS = ["wortgarten", "sternreise", "blitzbirne", "quatschkopf", "wuerfeln", "rauswurf", "umdieecke"], GROUPS = {launcher: [""], ...Object.fromEntries(APPS.map(g => [g, g === "umdieecke" ? [g] : ["gemeinsam", g]]))} /* Um die Ecke ist kein Spiel und hat nur eigene Texte */;
/* Alle Skripte eines Spiels, so wie seine Seite sie lädt */
const scriptsOf = game => [...read(`${game}/index.html`).matchAll(/<script src="([^"]+)"/g)].map(m => path.join(game, m[1])).filter(f => !f.endsWith("sprache.js"));
const fileOf = (part, lang) => part ? `${part}/sprache/${lang}.js` : `launcher/${lang}.js`;
/* Nicht jedes Spiel gibt es in allen Sprachen, das steht an seinem Skript */
const tongues = game => APPS.includes(game) && read(`${game}/index.html`).match(/data-sprachen="([^"]+)"/)?.[1].split(" ") || LANGS;
/* Dazu die Karten, wenn ein Spiel welche hat */
const filesOf = (part, lang) => [fileOf(part, lang), `${part}/karten/${lang}.js`].filter((f, i) => !i || fs.existsSync(path.join(root, f)));
const load = (parts, lang) => packOf(parts.flatMap(p => filesOf(p, lang)), lang);
const packs = Object.fromEntries(Object.entries(GROUPS).map(([g, parts]) => [g, Object.fromEntries(tongues(g).map(l => [l, load(parts, l).T]))]));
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
  for (const [name, p] of Object.entries(packs)) { if (!p.ru) continue; const strip = T => { const s = shape(T); if (s.letters) for (const k of ["values", "weights", "codes", "goals"]) s.letters[k] = "object"; return s; }; assert.deepEqual(loose(strip(p.ru)), loose(strip(p.de)), name); }
});

test("Die Pakete sind zum Vergleichen gleich aufgebaut: dieselbe Reihenfolge, lange Texte auf mehreren Zeilen", () => {
  const order = (v, way = "") => v && typeof v === "object" && !Array.isArray(v) && way !== ".letters" ? Object.keys(v).flatMap(k => [`${way}.${k}`, ...(Object.getOwnPropertyDescriptor(v, k).get ? [] : order(v[k], `${way}.${k}`))]) : [];
  for (const part of ["", "gemeinsam", ...APPS]) { if (tongues(part).length > 1) { const [de, ru] = LANGS.map(l => order(load([part], l).T)); assert.deepEqual(ru, de, part || "launcher"); } for (const l of tongues(part)) for (const [i, line] of read(fileOf(part, l)).split("\n").entries()) assert.ok(line.length < 150, `${fileOf(part, l)}:${i + 1} ist zu lang`); }
});

test("Lange Texte: Umbrüche fallen weg, eine leere Zeile bleibt, Eingesetztes bleibt, wie es ist", () => {
  const {paragraph} = load([], "de"); assert.equal(paragraph`
    Eins, ${"zwei\n  drei"}
    und vier.${" "}Fünf.

    Sechs ${0}
  `, "Eins, zwei\n  drei und vier. Fünf.\n\nSechs 0");
});

test("Wortlisten vertragen Änderungen von Hand", () => {
  const {readWords} = rulesOf("wortgarten", "readWords", "de"), ru = rulesOf("wortgarten", "readWords", "ru").readWords; assert.deepEqual(readWords("\n  Straße  ofen\n  Öl  ei Käse ofen\n\n e-mail, Öle "), ["k{se", "ofen", "strasse", "|le"]);
  assert.deepEqual(ru("Ёжик ёлка\n  дом да word"), ["дом", "ежик", "елка"]);
});

test("Russisch enthält kein Deutsch und Deutsch kein Russisch", () => {
  const known = /^(?:HTML|CSS|JavaScript|localStorage|GitHub|Pages|Safari|Creative|Commons|Wi|Fi|IP|QR|Internet|Android|iPhone|peerjs|Cloudflare|HiveMQ|EMQX|Chrome|VPN|DNS|com|therealcrysp|Quatschkopf|Würfeln|Rauswurf|OpenStreetMap|Nominatim|Private|coffee|Google|Places|API|New|Maps|UI|Kit|Cloud|Console|Apple|iOS|Anna|Ben|undefined|NaN)$/i; // Die letzten vier kommen aus den Beispielen
  for (const [name, p] of Object.entries(packs)) {
    let n = 0; for (const [way, text] of texts(p.ru || {})) { if (/^\.(?:letters\.codes|licenceNote)/.test(way)) continue; n++; const plain = text.replace(/<[^>]*>/g, " ").replace(/&\w+;/g, " "); for (const w of plain.match(/[A-Za-zÄÖÜäöüß]{2,}/g) || []) assert.match(w, known, `${name}${way}: ${text.slice(0, 120)}`); assert.doesNotMatch(plain, way.endsWith("()") ? /[„ß]/ : /[„ß]|undefined|NaN|\[object/, `${name}${way}`); }
    for (const [way, text] of texts(p.de)) { assert.doesNotMatch(text, /[А-Яа-яЁё]/, `${name}${way}`); if (!way.endsWith("()")) assert.doesNotMatch(text, /undefined|NaN|\[object/, `${name}${way}`); }
    assert.ok(!p.ru || n > 40, name);
  }
});

test("Jeder verwendete Text steht in den Paketen", () => {
  for (const name of ["launcher", ...APPS]) for (const file of name === "launcher" ? ["index.html"] : [`${name}/index.html`, ...scriptsOf(name).filter(f => !/(?:bauplaene|tiles\/liste)\.js$/.test(f))]) {
    const text = read(file);
    const keys = [...text.matchAll(/\{\{(\w+)\}\}/g), ...text.matchAll(/(?<![\w$.])T\.(\w+)/g)].map(m => m[1]);
    for (const k of keys) for (const l of Object.keys(packs[name])) assert.ok(k in packs[name][l], `${name}: ${k} aus ${file} fehlt auf ${l}`);
    // Was zu sehen ist, steht in den Paketen und nicht im Quelltext
    const code = text.replace(/<!--[\s\S]*?-->|<(?:meta|title)[^>]*>/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[\s;{}])\/\/.*$/gm, "$1"); for (const m of code.matchAll(/"[^"\n]*"|`[^`\n]*`/g)) if (!["\"schräg\"", "\"rückwärts\""].includes(m[0])) /* Kennungen im Speicher */ assert.doesNotMatch(m[0], /[äöüÄÖÜß„][a-zäöüß]/, `${file}: ${m[0].slice(0, 100)}`);
  }
});

test("Kein Text im Paket ist übrig geblieben", () => {
  const always = read("gemeinsam/sprache.js"), used = (files, k) => [always, ...files].some(f => new RegExp(`\\bT\\.${k}\\b|\\{\\{${k}\\}\\}`).test(f)), sourcesOf = game => [...(game ? [`${game}/index.html`, ...scriptsOf(game), `${game}/sprache/de.js`, "gemeinsam/sprache/de.js"] : ["index.html", "launcher/de.js"])].map(read);
  const base = load(["gemeinsam"], "de").T; // Ein Spiel darf gemeinsame Texte überschreiben, sein Paket braucht sie deshalb als Grundlage
  for (const game of ["", ...APPS]) assert.deepEqual(Object.keys(load(game ? ["gemeinsam", game] : [game], "de").T).filter(k => !(game && k in base)).filter(k => !used(sourcesOf(game), k)), [], game || "launcher"); assert.deepEqual(Object.keys(load(["gemeinsam"], "de").T).filter(k => !APPS.some(g => used(sourcesOf(g), k))), [], "gemeinsam");
});

/* Alle Dateien eines Spiels teilen sich ihre Namen. Zwei gleichnamige Funktionen fallen sonst erst im Spiel auf. Im Block sind sie ein Fehler, ausgeführt wird hier nichts. */
test("Kein Name kommt in zwei Dateien eines Spiels vor", () => {
  for (const game of APPS) {
    const files = scriptsOf(game); assert.ok(files.length > (game === "umdieecke" ? 5 : 9));
    assert.doesNotThrow(() => new Function(`"use strict"; {${files.map(f => read(f)).join("\n")}\n}`), game);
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
  assert.deepEqual(w.dropped, [], "Diese Wörter lassen sich nicht legen");
  for (const l of [...L.vowels, ...L.hard, ...L.rare, ...L.rarest, ...Object.keys(L.goals)]) assert.ok(l in L.values, l);
  for (const [n, words] of Object.entries(L.mottos)) for (const x of words) { assert.equal(x.length, +n); for (const l of x) assert.ok(lex.deal.leicht.first[(L.codes[l] || l.toLowerCase())]?.length > 25, `Zu wenige Wörter mit ${l}`); }
  const sample = packs.wortgarten[lang].sample; assert.ok([...(Array.isArray(sample) ? sample.join("") : sample)].every(l => l in L.values || !/\p{L}/u.test(l)), "Beispielfeld");
  for (const stage of [1, 4, 9, 10]) { const p = makeStage(lex, 5, stage); assert.ok(p.goals.length && p.fuel > 3); assert.ok([0, 1, 2, 3].some(i => { const n = rehearse(lex, p, 40 + i, 60); return n && n <= p.fuel + 6; }), `Stufe ${stage} zu schaffen`); }
});

test("Launcher: Wer offline ist, findet alle Dateien im Speicher des Browsers", () => {
  const sw = read("sw.js"), kept = JSON.parse(sw.match(/addAll\((\[[^\]]*\])\)/)[1]); for (const f of kept) assert.ok(fs.existsSync(path.join(root, f)), f);
  const page = read("index.html"); for (const f of [...[...page.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]), ...LANGS.map(l => page.match(/data-pakete="([^"]+)"/)[1].replace("*", l))]) assert.ok(kept.includes(f), f);
});

test("Verschickte Links zeigen Titel, Text und Bild, und jede Seite hat ein Symbol", () => {
  for (const name of ["launcher", ...APPS]) {
    const page = read(name === "launcher" ? "index.html" : `${name}/index.html`), tag = k => page.match(new RegExp(`<meta property="og:${k}" content="([^"]+)">`))?.[1], own = packs.launcher.de, short = name === "launcher" ? JSON.parse(read("launcher/de.webmanifest")).description : own.standards[name].text;
    assert.equal(tag("title"), name === "launcher" ? own.title : own.standards[name].title); assert.ok(tag("description").startsWith(short), `${name}: ${tag("description")}`); assert.equal(tag("image"), `https://therealcrysp.github.io/html-viewer/${name}/vorschau.jpg`);
    const jpg = fs.readFileSync(path.join(root, name, "vorschau.jpg")), at = jpg.findIndex((b, i) => b === 0xff && [0xc0, 0xc2].includes(jpg[i + 1]) && jpg.readUInt16BE(i + 5) === 630); assert.ok(at > 0 && jpg.readUInt16BE(at + 7) === 1200, `${name}: 1200 × 630`); assert.ok(jpg.length < 3e5, `${name}: ${jpg.length} Bytes`);
    const [icon] = page.match(/(?<=<link rel="apple-touch-icon" href=")[^"]+/), png = fs.readFileSync(path.join(root, name === "launcher" ? "" : name, icon)); assert.deepEqual([png.toString("latin1", 1, 4), png.readUInt32BE(16), png.readUInt32BE(20)], ["PNG", 180, 180], `${name}: iPhones brauchen ein Bild aus Punkten`);
  }
});

test("Launcher: lässt sich in jeder Sprache installieren und bleibt dabei dieselbe App", () => {
  const list = LANGS.map(l => JSON.parse(read(`launcher/${l}.webmanifest`))), plain = m => ({...m, name: "", short_name: "", description: "", lang: ""}); assert.deepEqual(plain(list[1]), plain(list[0]));
  for (const [i, m] of list.entries()) { assert.equal(m.lang, LANGS[i]); assert.equal(m.name, packs.launcher[LANGS[i]].title); assert.ok(m.description); assert.equal(m.display, "standalone"); for (const k of ["start_url", "scope"]) assert.equal(new URL(m[k], "https://x/html-viewer/launcher/de.webmanifest").href, "https://x/html-viewer/"); }
  for (const {src, sizes} of list[0].icons) { const b = fs.readFileSync(path.join(root, "launcher", src)); assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, sizes, src); } assert.deepEqual(list[0].icons.map(i => `${i.sizes} ${i.purpose || ""}`.trim()), ["192x192", "512x512", "512x512 maskable"]);
});
