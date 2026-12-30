"use strict";
/* ---------- Bilder aus Blättern ----------
   Die Bilder eines Spiels liegen als PNG in tiles/, viele in einem Blatt mit gleich großen Zellen. Welche Zelle was ist, steht in tiles/liste.js (TILES). Die Seite nennt jedes Blatt in einem <link data-tiles>:
   So lädt der Browser es sofort, und der App-Launcher setzt es dort fertig ein. werkzeuge/kacheln.js zeichnet Blätter neu, das ist nur für neue Bilder nötig. */
const sheets = Object.fromEntries([...document.querySelectorAll("link[data-tiles]")].map(l => [l.dataset.tiles, l.href])), SPOTS = {}, wideOf = rows => Math.max(...rows.map(r => Object.keys(r).length));
/* Wo jedes Bild liegt. at: dasselbe als Stil für das Element, das es zeigt */
for (const [sheet, {rows}] of Object.entries(TILES)) rows.forEach((r, y) => Object.keys(r).forEach((key, x) => { SPOTS[key] = {sheet, x, y, at: `--x:${x / Math.max(1, wideOf(rows) - 1) * 100}%;--y:${y / Math.max(1, rows.length - 1) * 100}%`}; }));
/* Zeigt ein Blatt in allen Elementen, die auf selector passen. as: "background" oder "-webkit-mask". Die Adresse steht je Blatt nur einmal im Stil, denn im Launcher enthält sie das ganze Bild. */
const addStyle = text => document.head.append(make("style", "", text));
function laySheet(sheet, selector, as = "background", {rows} = TILES[sheet]) {
  addStyle(`${selector}{${as}-image:url("${sheets[sheet]}");${as}-repeat:no-repeat;${as}-size:${wideOf(rows) * 100}% ${rows.length * 100}%;${as}-position:var(--x) var(--y)}`);
}
/* Ein Bild als Quelltext. Rund um jedes Bild ist 1/32 der Zelle frei, damit am Rand nichts aus der Nachbarzelle durchscheint. scale gleicht das aus. */
const cut = key => `<svg class="cut ${SPOTS[key].sheet}" style="${SPOTS[key].at}" viewBox="0 0 40 40" aria-hidden="true"></svg>`; addStyle(".cut{scale:1.06667}");
/* Ein quadratisches Bild als Teil einer größeren Zeichnung, links oben bei x, y. Das Bild liegt in einem <symbol>, das nur seine Zelle zeigt. So schneidet es auch dann sauber aus, wenn die Seite SVG-Elementen overflow: visible gibt. */
function inset(key, x, y, size) {
  const {sheet, x: column, y: row} = SPOTS[key], {rows, cell: [side]} = TILES[sheet], id = `sheet-${sheet}`, rim = side / 32;
  if (!$(id)) document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><image id="${id}" href="${sheets[sheet]}" width="${wideOf(rows) * side}" height="${rows.length * side}" preserveAspectRatio="none"/></defs></svg>`);
  if (!$(`tile-${key}`)) document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><symbol id="tile-${key}" viewBox="${column * side + rim} ${row * side + rim} ${side - 2 * rim} ${side - 2 * rim}"><use href="#${id}"/></symbol></defs></svg>`);
  return `<use href="#tile-${key}" x="${x}" y="${y}" width="${size}" height="${size}"/>`;
}
/* Ein quadratisches Bild auf eine Leinwand malen. Fehlt sein Blatt, bleibt die Stelle leer: drawImage würde sonst einen Fehler werfen, und der Flug über die Karte bliebe stehen. */
const pics = Object.fromEntries(Object.entries(sheets).map(([sheet, src]) => [sheet, Object.assign(new Image(), {src})]));
function drawTile(p, key, x, y, w, h) {
  const {sheet, x: column, y: row} = SPOTS[key], [side] = TILES[sheet].cell, rim = side / 32; if (!pics[sheet].naturalWidth) return;
  p.drawImage(pics[sheet], column * side + rim, row * side + rim, side - 2 * rim, side - 2 * rim, x, y, w, h);
}
/* Die Seite (html.wait, siehe sprache.js) erscheint erst, wenn alle Blätter bereit sind, damit nirgends eine leere Stelle aufblitzt. Fehlt eines oder dauert es zu lange, geht es ohne weiter. */
Promise.race([Promise.allSettled(Object.values(pics).map(i => i.decode())), new Promise(done => setTimeout(done, 4000))]).then(() => document.documentElement.classList.remove("wait"));
