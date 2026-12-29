"use strict";
/* Wählt die Sprache und lädt ihre Pakete. Jede Sprache hat eigene Dateien mit denselben Schlüsseln, sie füllen T.
   Der App-Launcher setzt die gewählte Sprache samt Paketen schon ein (data-sprache). Direkt geöffnet gilt die Sprache der Einladung, auch nach dem Neuladen, dann, was dort zuletzt gewählt wurde, sonst die Sprache des Geräts.
   data-pakete: vor dem Aufbau der Seite, data-spaeter: erst auf Abruf mit later(). Der Stern steht für die Sprache. data-sprachen: die Sprachen eines Spiels, das es nicht in allen gibt. */
const packs = document.currentScript.dataset, LANGS = packs.sprachen?.split(" ") || ["de", "ru"], T = {};
const LANG = packs.sprache || (() => { const key = "html-viewer-sprache"; let l = /^#\d{4}-[\da-f]{6}-(\w\w)\b/.exec(location.hash)?.[1]; try { if (l) sessionStorage.setItem(key, l); l = sessionStorage.getItem(key) || localStorage.getItem(key); } catch (e) {} return LANGS.includes(l) ? l : LANGS.includes("ru") && /^ru\b/i.test(navigator.language) ? "ru" : "de"; })();
document.documentElement.lang = LANG;
const tiled = document.querySelector("link[data-tiles]"); if (tiled || !packs.sprache) document.documentElement.classList.add("wait"); // tiled: Die Seite wartet auch auf ihre Bildblätter, siehe kacheln.js
if (!packs.sprache) { for (const p of packs.pakete.split(" ")) document.write(`<script src="${p.replace("*", LANG)}"><\/script>`); }
/* async = false: Sie laden gleichzeitig, laufen aber der Reihe nach */
const later = () => packs.sprache ? Promise.resolve() : Promise.all(packs.spaeter.split(" ").map(p => new Promise((done, failed) => { const s = document.createElement("script"); s.async = false; s.src = p.replace("*", LANG); s.onload = done; s.onerror = failed; document.head.append(s); })));

/* Lange Texte stehen in den Paketen auf mehreren Zeilen. Hier wird daraus einer am Stück, eine leere Zeile bleibt als Absatz. */
const paragraph = (lines, ...values) => lines.map((l, i) => l.replace(/\s*\n\s*/g, m => /\n\s*\n/.test(m) ? "\n\n" : " ") + (i < values.length ? values[i] : "")).join("").trim();

/* Zahlen und Mehrzahl. Deutsch hat zwei Formen, Russisch drei: 1 слово, 2 слова, 5 слов. */
const LOCALE = {de: "de-DE", ru: "ru-RU"}[LANG], kindOf = new Intl.PluralRules(LANG), num = n => n.toLocaleString(LOCALE);
const word = (n, forms) => forms[Math.min(forms.length - 1, {one: 0, few: 1}[kindOf.select(n)] ?? 2)], many = (n, forms) => `${num(n)} ${word(n, forms)}`, listed = list => [...list].join(", ").replace(/, ([^,]*)$/, ` ${T.and} $1`);
/* Russische Eigenschaftswörter richten sich nach dem Hauptwort. In den Paketen steht die männliche Form: "Липовый" und "усадьба" wird "Липовая усадьба". */
function agree(quality, noun) {
  const ends = /(?:[оеи]н|[жчсз])ий$/.test(quality) ? ["ья", "ье"] : /[^гкх]ий$/.test(quality) ? ["яя", "ее"] : ["ая", "ое"], end = /[аяь]$/.test(noun) ? ends[0] : /[ое]$/.test(noun) ? ends[1] : "";
  return `${end ? quality.replace(/[ыои]й$/, end) : quality} ${noun}`;
}

/* Setzt die Texte in die Seite ein. {{schlüssel}} steht im HTML als Text oder in einem Attribut. Texte kommen nur aus den Sprachpaketen, deshalb dürfen sie selbst HTML enthalten. */
function fillTexts(root = document.body) {
  const put = t => t.replace(/\{\{(\w+)\}\}/g, (_, k) => T[k]), walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), open = [];
  while (walk.nextNode()) if (walk.currentNode.data.includes("{{") && walk.currentNode.parentNode.localName !== "script") open.push(walk.currentNode);
  for (const n of open) { const t = put(n.data); if (/[<&]/.test(t)) { const box = document.createElement("template"); box.innerHTML = t; n.replaceWith(box.content); } else n.data = t; }
  for (const e of root.querySelectorAll('[aria-label*="{{"]')) e.setAttribute("aria-label", put(e.getAttribute("aria-label")));
  document.title = T.title; if (!tiled) document.documentElement.classList.remove("wait");
}
