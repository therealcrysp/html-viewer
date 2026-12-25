"use strict";
/* ---------- Baupläne lesen ----------
   Ein Bauplan ist ein Bild aus Zeichen, eine Zeile je Reihe, dazwischen Leerzeichen. _ ist ein Loch, . ein normales Feld, alles andere erklärt bauplaene.js des Spiels.
   mirror spiegelt links und rechts, flip oben und unten. Dabei wird aus dem Eingang eines Wurmlochs (Ziffer) sein Ausgang (Buchstabe). */
function readMap(text, mirror = false, flip = false) {
  let rows = text.trim().split("\n").map(row => row.trim().split(/\s+/)); const size = rows.length, turn = l => /[1-4]/.test(l) ? "ABCD"[l - 1] : /[ABCD]/.test(l) ? String("ABCD".indexOf(l) + 1) : l;
  if (rows.some(row => row.length !== size)) throw Error("Der Bauplan ist nicht quadratisch");
  if (mirror) rows = rows.map(row => [...row].reverse()); if (flip) rows = rows.reverse().map(row => row.map(turn));
  const signs = rows.flat(); return {size, signs, at: sign => signs.flatMap((l, c) => l === sign ? [c] : [])};
}
/* Gleich große Teile einer Form: Felder, die waagerecht oder senkrecht zusammenhängen, mit slant auch schräg. on(r, c) sagt, was dazugehört. */
function partsOf(size, on, slant = false) {
  const left = new Set(), parts = []; for (let c = 0; c < size * size; c++) if (on(c / size | 0, c % size)) left.add(c);
  for (const start of left) { const part = new Set([start]); left.delete(start); for (const c of part) for (let dr = -1; dr < 2; dr++) for (let dc = -1; dc < 2; dc++) { const r = (c / size | 0) + dr, k = c % size + dc, x = r * size + k; if ((slant || !dr || !dc) && k >= 0 && k < size && left.has(x)) { part.add(x); left.delete(x); } } parts.push([...part]); }
  return parts;
}
