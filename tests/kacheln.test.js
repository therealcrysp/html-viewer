/* Prüft die Bildblätter: node --test tests/kacheln.test.js. Jedes PNG passt genau auf das Raster aus tiles/liste.js, und jede Seite nennt jedes ihrer Blätter. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), {read} = require("./laden.js"), root = path.join(__dirname, "..");
for (const app of fs.readdirSync(root).filter(d => fs.existsSync(path.join(root, d, "tiles/liste.js")))) test(`${app}: Alle Blätter passen auf ihr Raster`, () => {
  const TILES = new Function(`${read(`${app}/tiles/liste.js`)}; return TILES`)(), files = fs.readdirSync(path.join(root, app, "tiles")).filter(f => f.endsWith(".png")).map(f => f.slice(0, -4)), keys = [];
  assert.deepEqual([...read(`${app}/index.html`).matchAll(/href="tiles\/([^"]+)\.png" data-tiles="([^"]+)"/g)].map(m => { assert.equal(m[1], m[2]); return m[1]; }).sort(), files.sort(), "Die Seite nennt genau die Blätter, die es gibt");
  for (const sheet in TILES) assert.ok(files.includes(sheet), `${sheet}.png fehlt`);
  for (const file of files) {
    const {cell: [w, h], rows} = TILES[file.replace(/-farbe$/, "")], png = fs.readFileSync(path.join(root, app, "tiles", `${file}.png`)), columns = Math.max(...rows.map(r => Object.keys(r).length)); if (file in TILES) keys.push(...rows.flatMap(r => Object.keys(r)));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [columns * w, rows.length * h], `${file}.png: ${columns} × ${rows.length} Zellen zu ${w} × ${h}`); assert.ok([3, 4, 6].includes(png[25]), `${file}.png hat keinen durchsichtigen Hintergrund`);
  }
  assert.equal(new Set(keys).size, keys.length, "Kein Name kommt doppelt vor"); assert.ok(keys.every(k => /^[a-z]\w*$/i.test(k)), "Namen aus Ziffern gerieten durcheinander");
});
