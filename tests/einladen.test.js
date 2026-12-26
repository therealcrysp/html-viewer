/* QR-Code der Einladung ohne Browser prüfen: node --test tests/einladen.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), {read} = require("./laden.js");
const box = vm.createContext({TextEncoder}); vm.runInContext(`${read("gemeinsam/qr.js")}\n;globalThis.qr = qr; globalThis.GRADES = GRADES;`, box); const {qr, GRADES} = box;

/* Liest ein Muster so, wie es eine Kamera tut: Maske abnehmen, dem Weg folgen, die Blöcke entflechten, die Prüfbytes nachrechnen. Eigenständig, damit sich kein Fehler aus qr.js wiederholt. */
function scan(rows) {
  const size = rows.length, at = (x, y) => +rows[y][x], grade = (size - 21) / 4, [n, data, check] = GRADES[grade];
  const finder = (cx, cy) => { for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) assert.equal(at(cx + x, cy + y), +(Math.max(Math.abs(x), Math.abs(y)) !== 2), "Ecke"); }; finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  for (let i = 8; i < size - 8; i++) { assert.equal(at(i, 6), 1 - i % 2, "Taktlinie"); assert.equal(at(6, i), 1 - i % 2, "Taktlinie"); } assert.equal(at(8, size - 8), 1, "Der eine Punkt, der immer dunkel ist");
  const near = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]], far = near.map((_, i) => i < 8 ? [size - 1 - i, 8] : [8, size - 15 + i]), bits = list => list.reduce((sum, [x, y], i) => sum | at(x, y) << i, 0);
  assert.equal(bits(near), bits(far), "Beide Angaben zum Format sind gleich"); const format = bits(near) ^ 0b101010000010010, mask = format >> 10 & 7; assert.equal(format >> 13, 0, "Fehlerschutz M"); let rest = format; for (let i = 14; i > 9; i--) if (rest >> i & 1) rest ^= 0b10100110111 << i - 10; assert.equal(rest, 0, "Prüfbits des Formats");
  const flip = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0][mask];
  const taken = (x, y) => x < 9 && y < 9 || x > size - 9 && y < 9 || x < 9 && y > size - 9 || x === 6 || y === 6 || grade > 0 && Math.max(Math.abs(x - size + 7), Math.abs(y - size + 7)) < 3;
  const stream = []; for (let col = size - 1, up = true; col > 0; col -= 2, up = !up) { if (col === 6) col--; for (let i = 0; i < size; i++) for (const x of [col, col - 1]) { const y = up ? size - 1 - i : i; if (!taken(x, y)) stream.push(at(x, y) ^ flip(x, y)); } }
  const bytes = Array.from({length: n * (data + check)}, (_, i) => stream.slice(i * 8, i * 8 + 8).reduce((a, b) => a * 2 + b, 0)), blocks = Array.from({length: n}, (_, b) => [...Array(data).keys()].map(i => bytes[i * n + b]).concat([...Array(check).keys()].map(i => bytes[n * data + i * n + b])));
  const times = (a, b) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a = a & 128 ? a << 1 ^ 0x11d : a << 1; } return r; };
  for (const b of blocks) for (let i = 0, root = 1; i < check; i++, root = times(root, 2)) assert.equal(b.reduce((sum, v) => times(sum, root) ^ v, 0), 0, "Prüfbytes gehen auf");
  const all = blocks.flatMap(b => b.slice(0, data)), half = all.flatMap(b => [b >> 4, b & 15]); assert.equal(half[0], 4, "Kennung für Text"); const length = half[1] * 16 + half[2];
  return new TextDecoder().decode(Uint8Array.from({length}, (_, i) => half[3 + i * 2] * 16 + half[4 + i * 2]));
}
const link = (game, code, more = "") => `https://therealcrysp.github.io/html-viewer/${game}/#${code}-0a1b2c${more}`;

test("Jeder Link einer Einladung lässt sich lesen", () => {
  for (let i = 0; i < 200; i++) for (const text of [link("blitzbirne", String(i * 47 % 10000).padStart(4, "0")), link("wortgarten", String(9999 - i), "-ru")]) assert.equal(scan(qr(text)), text);
});
test("Alle Größen passen, vom einzelnen Zeichen bis zu 104", () => {
  const sizes = new Set(); for (let n = 1; n <= 104; n++) { const text = Array.from({length: n}, (_, i) => String.fromCharCode(33 + (i * 31 + n * 7) % 90)).join(""), rows = qr(text); sizes.add(rows.length); assert.equal(scan(rows), text); }
  assert.deepEqual([...sizes], [21, 25, 29, 33, 37, 41]); assert.equal(scan(qr("Привет, Öl")), "Привет, Öl");
});
