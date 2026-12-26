"use strict";
/* ---------- QR-Code ----------
   qr(text) macht aus einem Link von höchstens 104 Zeichen das Muster eines QR-Codes. Heraus kommen die Zeilen, 1 heißt dunkel.
   GRADES: Fehlerschutz M in den Größen 1 bis 6, je Größe die Zahl der Blöcke, dann Daten und Prüfbytes je Block. */
const GRADES = [[1, 16, 10], [1, 28, 16], [1, 44, 26], [2, 32, 18], [2, 43, 24], [4, 27, 16]];
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], grade = GRADES.findIndex(([n, data]) => n * data >= bytes.length + 2), [n, data, check] = GRADES[grade], size = 21 + 4 * grade;
  /* Daten: Kennung, Länge, Text und Füllbytes, verschoben um ein halbes Byte */
  const halves = [4, ...[bytes.length, ...bytes].flatMap(b => [b >> 4, b & 15]), 0], words = []; for (let i = 0; i < halves.length; i += 2) words.push(halves[i] << 4 | halves[i + 1]);
  for (let i = 0; words.length < n * data; i++) words.push(i % 2 ? 17 : 236);
  /* Prüfbytes nach Reed und Solomon */
  const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); }
  const times = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0; let poly = [1]; for (let i = 0; i < check; i++) poly = [...poly, 0].map((c, k) => c ^ times(poly[k - 1] || 0, EXP[i]));
  const blocks = Array.from({length: n}, (_, b) => words.slice(b * data, (b + 1) * data)), proofs = blocks.map(b => { const r = [...b, ...Array(check).fill(0)]; for (let i = 0; i < data; i++) { const f = r[i]; poly.forEach((c, k) => { r[i + k] ^= times(c, f); }); } return r.slice(data); });
  const stream = [blocks, proofs].flatMap(list => list[0].flatMap((_, i) => list.map(b => b[i])));
  /* Feste Muster: drei Ecken, Taktlinien und das kleine Quadrat unten rechts */
  const fixed = Array.from({length: size}, () => Array(size)), put = (x, y, on) => { if (fixed[y] && x >= 0 && x < size) fixed[y][x] = +on; }, square = (cx, cy, r, gaps) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) put(cx + dx, cy + dy, !gaps.includes(Math.max(Math.abs(dx), Math.abs(dy)))); };
  for (let i = 8; i < size - 8; i++) { put(i, 6, i % 2 === 0); put(6, i, i % 2 === 0); }
  square(3, 3, 4, [2, 4]); square(size - 4, 3, 4, [2, 4]); square(3, size - 4, 4, [2, 4]); if (grade) square(size - 7, size - 7, 2, [1]);
  const format = mask => { let r = mask; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 1335; const bits = (mask << 10 | r) ^ 21522, bit = i => bits >> i & 1;
    for (let i = 0; i < 15; i++) { put(...i < 6 ? [8, i] : i < 8 ? [8, i + 1] : i < 9 ? [7, 8] : [14 - i, 8], bit(i)); put(...i < 8 ? [size - 1 - i, 8] : [8, size - 15 + i], bit(i)); } put(8, size - 8, 1); };
  format(0);
  /* Der Weg der Daten: in Doppelspalten von rechts unten hinauf und wieder hinunter */
  const way = []; for (let right = size - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let i = 0; i < size; i++) for (const x of [right, right - 1]) { const y = right + 1 & 2 ? i : size - 1 - i; if (fixed[y][x] === undefined) way.push([x, y]); } }
  const drawn = MASKS.map((mask, m) => { format(m); const rows = fixed.map(r => [...r]); way.forEach(([x, y], i) => { rows[y][x] = (stream[i >> 3] >> 7 - i % 8 & 1) ^ !mask(x, y); }); return rows; });
  /* Die Maske mit dem ruhigsten Bild: wenige lange Streifen, wenige volle Quadrate, nichts, was wie eine Ecke aussieht */
  const cost = rows => { let sum = 0, dark = 0; const lines = [...rows, ...rows.map((_, x) => rows.map(r => r[x]))].map(l => l.join(""));
    for (const l of lines) { for (const run of l.match(/0{5,}|1{5,}/g) || []) sum += run.length - 2; sum += 40 * (l.match(/(?=0000 ?1011101|1011101 ?0000)/g) || []).length; }
    rows.forEach((r, y) => r.forEach((v, x) => { dark += v; if (x && y && r[x - 1] === v && rows[y - 1][x] === v && rows[y - 1][x - 1] === v) sum += 3; })); return sum + 10 * Math.floor(Math.abs(dark / size / size * 20 - 10)); };
  return drawn.map(rows => [cost(rows), rows]).reduce((a, b) => b[0] < a[0] ? b : a)[1];
}
