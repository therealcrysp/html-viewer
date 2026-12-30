/* Rechnet die Strategie des Beraters von Würfeln und schreibt sie gepackt nach wuerfeln/strategie.js.
   node werkzeuge/wuerfeln.js                       dauert unter 2 Minuten
   Nur nötig, wenn sich in wuerfeln/regeln.js Punkte oder Bonus ändern. Braucht nur Node. */
const fs = require("node:fs"), path = require("node:path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const {Advice} = new Function(`${read("wuerfeln/regeln.js")};\n${read("wuerfeln/berater.js")}; return {Advice}`)();

(async () => {
  const V = new Float64Array(8192 * 64), began = Date.now();
  /* Rückwärts: Jeder Eintrag führt zu einer höheren mask, die steht dann schon fest */
  for (let mask = 8190; mask >= 0; mask--)
    for (const u of Advice.reach(mask & 63)) V[mask * 64 + u] = Advice.levels(V, mask, u).start;
  if (Math.abs(V[0] - 245.87) > .01) throw new Error(`Start ${V[0]} statt 245.87`);
  const text = await Advice.pack(V);
  fs.writeFileSync(path.join(root, "wuerfeln/strategie.js"), `"use strict";
/* Die beste Strategie von Würfeln als gepackte Tabelle für berater.js.
   Erzeugt von werkzeuge/wuerfeln.js, nicht von Hand ändern, neu erzeugen bei geänderten Regeln. */
const STRATEGY = "${text}";
`);
  console.log(`Start ${V[0].toFixed(4)}, ${Math.round(text.length / 1024)} KB, ${((Date.now() - began) / 1000).toFixed(1)} s`);
})().catch(e => { console.error(e); process.exitCode = 1; });
