"use strict";
/* ---------- Bilder ----------
   Tiere, Essen und Dinge liegen als PNG in tiles/, viele in einem Blatt. Welche Zelle was ist, steht in tiles/liste.js, wie die Blätter in die Seite kommen, in gemeinsam/kacheln.js.
   Aus Code sind nur noch Hintergründe und was sich beim Spielen verformt oder seine Farbe wechselt, im selben Stil: dicke dunkle Umrisse, satte Flächen. Ein Bild ist 100 × 100 groß, wenn nichts anderes dabeisteht. */
const INK = "#2a1745", LINE = `stroke="${INK}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"`;
const blob = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${LINE}${more}/>`, disc = (x, y, rx, fill, ry = rx, more = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${LINE}${more}/>`;
const flat = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more}/>`, dot = (x, y, r, fill = INK, ry = r, more = "") => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${fill}"${more}/>`, inked = (d, width = 3.6) => nib(d, INK, width);

/* Ein Bild aus den Blättern als Teil einer Zeichnung: Es füllt das Quadrat ab x, y mit der Seite size, Umrisse dürfen 4 % darüber hinausragen. Die drei Zahlen sind dieselben, mit denen werkzeuge/blitzbirne.js es in die Zelle gelegt hat. */
const tile = (key, x = 0, y = 0, size = 100) => { const [a, b, s] = [x - size * .04, y - size * .04, size * 1.08].map(n => +n.toFixed(3)); return `<use href="#tile-${key}" x="${a}" y="${b}" width="${s}" height="${s}"/>`; }, tileArt = key => sym(tile(key), 100);
/* Legt alle Blätter einmal unsichtbar in die Seite, jede Zelle als <symbol>. sheets sind die Adressen aus gemeinsam/kacheln.js. */
function layTiles() {
  const rows = Object.entries(sheets).map(([name, src]) => { const own = name.replace(/-farbe$/, ""), end = name.slice(own.length), {cell: [side], rows} = TILES[own], rim = side / 32; return `<image id="sheet-${name}" href="${src}" width="${wideOf(rows) * side}" height="${rows.length * side}"/>${rows.flatMap((r, y) => Object.keys(r).map((key, x) => `<symbol id="tile-${key}${end}" viewBox="${x * side + rim} ${y * side + rim} ${side - 2 * rim} ${side - 2 * rim}"><use href="#sheet-${name}"/></symbol>`)).join("")}`; });
  document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${rows.join("")}</defs></svg>`);
}

/* Köpfe von vorn: Mitte und Halbmesser des linken Auges, das rechte liegt gespiegelt. f: {dx, dy, shut} für die Augen (dx, dy: wohin sie schauen, −1 bis 1), open für den Mund */
const EYES = {pig: [34, 44, 8], cow: [36, 43, 8], cat: [33, 52, 8.5], dog: [36, 44, 8], frog: [28, 28, 10.5], sheep: [41.5, 53, 7], hen: [33, 47, 8.5], bear: [34, 46, 8], fox: [34, 50, 8], mouse: [37.5, 51, 8.5], elephant: [37, 42, 8], rabbit: [36, 56, 8.5]};
const head = (kind, {dx = 0, dy = 0, shut, open} = {}) => {
  const [left, y, r] = EYES[kind], part = (end, x, y) => tile(kind + end, x - 11.25, y - 11.25, 22.5); // So groß ist der Ausschnitt in augen.png
  return tile(`${kind}Head`) + [left, 100 - left].map(x => shut ? part("EyeShut", x, y) : part("Eye", x, y) + part("Pupil", x + dx * r * .4, y + dy * r * .4)).join("") + tile(open ? `${kind}MouthOpen` : `${kind}Mouth`);
};
const KINDS = Object.keys(EYES), headArt = (kind, look) => sym(head(kind, look), 100);

/* Ganze Tiere von der Seite, sie laufen nach rechts: Bei NECKS liegt der Kopf von vorn auf dem Körper, dort ab x, y und so groß. Wie viele Beine sie haben, steht in LEGS. */
const NECKS = {...Object.fromEntries(["pig", "cow", "cat", "dog", "elephant"].map(k => [k, [48, 2, .52]])), sheep: [46, 0, .54], hen: [46, 6, .46]};
const LEGS = {pig: 4, cow: 4, cat: 4, dog: 4, elephant: 4, sheep: 4, hen: 2, spider: 8, ant: 6, snake: 0, fish: 0, stool: 3};
const beast = kind => { const [x, y, scale] = NECKS[kind] || []; return tile(`${kind}Body`) + (scale ? `<g transform="translate(${x} ${y}) scale(${scale})">${head(kind, {dx: .5})}</g>` : ""); }, beastArt = kind => sym(beast(kind), 100);

/* Essen und anderer Kram */
const FOOD = ["apple", "banana", "cheese", "ice", "pizza", "donut", "berry", "egg", "toast", "cherry", "melon", "carrot"], STUFF = ["shoe", "brick", "bulb", "key", "hammer", "cactus", "duck", "clock", "soap", "umbrella"];
