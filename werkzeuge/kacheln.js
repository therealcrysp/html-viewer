/* Macht aus den Zeichnungen in werkzeuge/<App>.js die Bildblätter in <App>/tiles/, aufgeteilt nach <App>/tiles/liste.js.
   node werkzeuge/kacheln.js sternreise               legt nur Blätter an, die es noch nicht gibt. Vorhandene, vielleicht bearbeitete PNGs bleiben unberührt
   node werkzeuge/kacheln.js sternreise comet bomb    zeichnet genau diese Zellen neu, alle anderen Zellen bleiben, wie sie im PNG sind. Auch für neue Bilder: erst in liste.js eintragen, dann so ergänzen
   Ein ganzes Blatt neu: die PNG-Datei löschen und ohne Zellen aufrufen.
   Rundum bleibt ein Rand von 1/32 der Zelle frei, das Spiel zeigt jede Zelle um diesen Rand größer (scale 16/15, siehe gemeinsam/kacheln.js).
   Nur zum Neuzeichnen nötig, zum Bearbeiten der PNGs nicht. Braucht Playwright mit Chromium. */
const {chromium} = require("playwright"), fs = require("node:fs"), path = require("node:path"), root = path.join(__dirname, "..");
const [app, ...wanted] = process.argv.slice(2), read = f => fs.readFileSync(path.join(root, f), "utf8"), file = sheet => path.join(root, app, "tiles", `${sheet}.png`);

(async () => {
  const browser = await chromium.launch({args: ["--force-color-profile=srgb"]});
  try {
    const page = await browser.newPage(), problems = []; page.on("pageerror", e => problems.push(e.message));
    await page.setContent("<!doctype html><style>html,body{margin:0;background:none}.cell{position:absolute;overflow:hidden}.cell>div{position:absolute;inset:3.125%}.cell svg{display:block;width:100%;height:100%;overflow:visible}</style><div id=sheet></div>");
    await page.addScriptTag({content: `${read("gemeinsam/zeichnen.js")};${read(`${app}/tiles/liste.js`)};${read(`werkzeuge/${app}.js`)};window.TILES = TILES; window.ART = ART; document.head.insertAdjacentHTML("beforeend", \`<style>\${STYLE}</style>\`);`});
    if (problems.length) throw new Error(problems.join("\n"));
    const sheets = await page.evaluate(() => Object.entries(TILES).map(([name, {cell: [w, h], rows}]) => ({name, w, h, columns: Math.max(...rows.map(r => Object.keys(r).length)), rows: rows.length, cells: rows.flatMap((r, y) => Object.keys(r).map((key, x) => ({key, x, y}))), tinted: Object.keys(ART[name]).some(k => ART[name][k].includes("var(--p)"))})));
    const missing = wanted.filter(k => !sheets.some(s => s.cells.some(c => c.key === k))); if (missing.length) throw new Error(`Steht nicht in liste.js: ${missing.join(", ")}`);
    for (const s of sheets) {
      const names = s.tinted ? [s.name, `${s.name}-farbe`] : [s.name], there = names.filter(n => fs.existsSync(file(n))), fresh = there.length < names.length, cells = fresh ? s.cells : s.cells.filter(c => wanted.includes(c.key));
      if (!cells.length || fresh && there.length) { console.log(`bleibt: ${there.join(", ")}`); if (fresh) console.log(`  ${names.find(n => !there.includes(n))} fehlt. Beide gehören zusammen, zum Neuzeichnen beide löschen`); continue; }
      const size = {width: s.columns * s.w, height: s.rows * s.h}, shoot = async p => {
        await page.setViewportSize(size);
        await page.evaluate(([s, cells, p]) => { const box = document.getElementById("sheet"); box.style.setProperty("--p", p); box.innerHTML = cells.map(c => { const art = ART[s.name][c.key]; if (!art) throw new Error(`Keine Zeichnung für ${c.key}`); return `<div class="cell" style="left:${c.x * s.w}px;top:${c.y * s.h}px;width:${s.w}px;height:${s.h}px"><div>${art}</div></div>`; }).join(""); }, [s, cells, p]);
        return `data:image/png;base64,${(await page.screenshot({omitBackground: true})).toString("base64")}`;
      };
      /* Die Farbe des Spielers gibt es erst im Spiel. Einmal in Schwarz und einmal in Weiß gezeichnet, ergibt der Unterschied, wie viel von ihr an jedem Punkt zu sehen ist. */
      const shots = s.tinted ? [await shoot("#000"), await shoot("#fff")] : [await shoot("")], old = there.map(n => `data:image/png;base64,${fs.readFileSync(file(n)).toString("base64")}`);
      const made = await page.evaluate(async ([s, cells, size, shots, old]) => {
        const load = async src => { const i = new Image(); i.src = src; await i.decode(); return i; }, sheet = () => { const c = Object.assign(document.createElement("canvas"), size); return c.getContext("2d", {willReadFrequently: true}); };
        const pens = await Promise.all((s.tinted ? [0, 1] : [0]).map(async i => { const p = sheet(); if (old[i]) p.drawImage(await load(old[i]), 0, 0); return p; }));
        const pixels = await Promise.all(shots.map(async src => { const p = sheet(); p.drawImage(await load(src), 0, 0); return p.getImageData(0, 0, size.width, size.height); }));
        let results = pixels;
        if (s.tinted) {
          const [black, white] = pixels.map(p => p.data), art = new ImageData(size.width, size.height), dye = new ImageData(size.width, size.height);
          for (let i = 0; i < black.length; i += 4) {
            const a = black[i + 3] / 255, seen = Math.min(a, Math.max(0, (white[i] + white[i + 1] + white[i + 2] - black[i] - black[i + 1] - black[i + 2]) / 765 * a)), over = a - seen; // over: Deckkraft des Bilds, das über der Farbe liegt
            for (let k = 0; k < 3; k++) { art.data[i + k] = over > .002 ? Math.round(black[i + k] * a / over) : 0; dye.data[i + k] = 255; } art.data[i + 3] = Math.round(over * 255); dye.data[i + 3] = over < 1 ? Math.round(seen / (1 - over) * 255) : 0;
          }
          results = [art, dye];
        }
        return pens.map((p, i) => { for (const c of cells) p.putImageData(results[i], 0, 0, c.x * s.w, c.y * s.h, s.w, s.h); return p.canvas.toDataURL("image/png").split(",")[1]; });
      }, [s, cells, size, shots, old]);
      fs.mkdirSync(path.dirname(file(s.name)), {recursive: true}); names.forEach((n, i) => fs.writeFileSync(file(n), Buffer.from(made[i], "base64")));
      console.log(`${fresh ? "neu" : "geändert"}: ${names.join(", ")} (${size.width} × ${size.height}${fresh ? "" : `, Zellen ${cells.map(c => c.key).join(", ")}`})`);
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
