"use strict";
/* ---------- Zeichnungen als Bilder ----------
   Auf der Karte stellt der Browser die Zeichnungen selbst dar. Für den Flug braucht es sie als fertige Bilder, sofort und in genau der Größe, die nötig ist.
   paintOn versteht so viel SVG, wie die Zeichnungen benutzen: Pfade, Kreise, Ellipsen, Rechtecke, Gruppen, Text und <image href="Name">, ein Bild aus den Blättern (siehe kacheln.js). */
const TAG = /<(\/?)([a-z]+)([^>]*?)\/?>([^<]*)/g, ATTRIBUTE = /([a-z-]+)="([^"]*)"/g;
const fadeOf = (p, [, top, bottom, ...colors]) => { const g = p.createLinearGradient(0, top, 0, bottom); colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c)); return g; };
function turnBy(p, transform) {
  for (const [, how, list] of transform.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a, b, c] = list.trim().split(/[ ,]+/).map(Number);
    if (how === "translate") p.translate(a, b || 0); else if (how === "scale") p.scale(a, b ?? a); else if (how === "rotate") { p.translate(b || 0, c || 0); p.rotate(a * Math.PI / 180); p.translate(-b || 0, -c || 0); }
  }
}
const ruler = document.createElement("canvas").getContext("2d"), textWidth = (text, size) => { ruler.font = `900 ${size}px ${getComputedStyle(document.body).fontFamily}`; return ruler.measureText(text).width; };
/* Füllt die Form tag um den Punkt x, y mit den Halbmessern rx und ry mit einem Verlauf aus dem Dokument, "url(#name)". Wie in SVG rechnet er in Teilen der Form. */
function fillShaded(p, name, tag, x, y, rx, ry) {
  const e = $(name.slice(5, -1)), at = (key, start) => +(e.getAttribute(key) ?? start), g = e.tagName === "radialGradient" ? p.createRadialGradient(at("cx", .5), at("cy", .5), 0, at("cx", .5), at("cy", .5), at("r", .5)) : p.createLinearGradient(at("x1", 0), at("y1", 0), at("x2", 1), at("y2", 0));
  for (const s of e.children) { const n = parseInt(s.getAttribute("stop-color").slice(1).replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3"), 16); g.addColorStop(+(s.getAttribute("offset") || 0), `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${s.getAttribute("stop-opacity") ?? 1})`); }
  p.save(); p.translate(x - rx, y - ry); p.scale(2 * rx, 2 * ry); p.fillStyle = g; p.beginPath(); if (tag === "rect") p.rect(0, 0, 1, 1); else p.arc(.5, .5, .5, 0, 2 * Math.PI); p.fill(); p.restore();
}
/* inks: Farbe je Klasse, siehe inksOf. hide: Klassen, die wegbleiben. Eine Füllung "fade 0 20 #fff #000" verläuft von der Höhe 0 bis zur Höhe 20 von Weiß nach Schwarz. Beschneiden lassen sich Gruppen auf einen Kreis, der als clipPath im Dokument steht. */
function paintOn(p, art, inks, hide = new Set()) {
  const outer = []; let now = {fill: "#000", stroke: "none", wide: 1, alpha: 1, off: false};
  for (const [, end, tag, rest, text] of art.matchAll(TAG)) {
    if (end) { if (tag === "g") { now = outer.pop(); p.restore(); } continue; }
    const a = {}; for (const [, name, value] of rest.matchAll(ATTRIBUTE)) a[name] = value; const names = a.class ? a.class.split(" ") : [], off = now.off || names.some(n => hide.has(n)), alpha = now.alpha * (a.opacity ?? 1), wide = +(a["stroke-width"] ?? now.wide);
    if (tag === "g") { outer.push(now); p.save(); now = {fill: a.fill || now.fill, stroke: a.stroke || now.stroke, wide, alpha, off}; if (!off && a.transform) turnBy(p, a.transform); if (!off && a["clip-path"]) { const c = $(a["clip-path"].slice(5, -1)).firstElementChild, at = key => +(c.getAttribute(key) || 0); p.beginPath(); p.arc(at("cx"), at("cy"), at("r"), 0, 2 * Math.PI); p.clip(); } continue; }
    if (off) continue; const ink = names.map(n => inks.get(n)).find(Boolean), thin = names.includes("l"), fill = a.fill || (thin ? "none" : ink || now.fill), stroke = thin ? ink : a.stroke || now.stroke, at = name => +(a[name] || 0), d = new Path2D(a.d || ""), shaded = fill.startsWith("url");
    if (a.transform) { p.save(); turnBy(p, a.transform); } p.globalAlpha = alpha; if (!shaded) p.fillStyle = fill.startsWith("fade") ? fadeOf(p, fill.split(" ")) : fill;
    if (tag === "text") { p.font = `900 ${a["font-size"]}px ${getComputedStyle(document.body).fontFamily}`; p.textAlign = "center"; p.fillText(text, at("x"), at("y")); }
    else if (tag === "image") drawTile(p, a.href, at("x"), at("y"), at("width"), at("height"));
    else {
      if (tag === "circle") d.arc(at("cx"), at("cy"), at("r"), 0, 2 * Math.PI); else if (tag === "ellipse") d.ellipse(at("cx"), at("cy"), at("rx"), at("ry"), 0, 0, 2 * Math.PI); else if (tag === "rect") d.roundRect(at("x"), at("y"), at("width"), at("height"), at("rx"));
      if (shaded) { const r = at("r"), rx = tag === "rect" ? at("width") / 2 : r || at("rx"), ry = tag === "rect" ? at("height") / 2 : r || at("ry"); fillShaded(p, fill, tag, tag === "rect" ? at("x") + rx : at("cx"), tag === "rect" ? at("y") + ry : at("cy"), rx, ry); }
      else if (fill !== "none") p.fill(d);
      if (stroke !== "none") { p.globalAlpha = alpha * (a["stroke-opacity"] ?? 1); p.strokeStyle = stroke; p.lineWidth = wide; p.setLineDash((a["stroke-dasharray"] || "").split(" ").filter(Boolean).map(Number)); p.lineCap = thin && !names.includes("butt") ? "round" : a["stroke-linecap"] || "butt"; p.lineJoin = thin ? "round" : a["stroke-linejoin"] || "miter"; p.stroke(d); }
    }
    if (a.transform) p.restore();
  }
}
/* Die Farben der Klassen, so wie der Browser sie in der Umgebung box gerade zeigt. Was eine Zeichnung braucht, wird auf einmal nachgeschlagen. Klassen ohne eigene Farbe (--c) sind leer. */
function inksOf(box) {
  const known = new Map(), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); box.append(svg);
  return art => {
    const names = [...new Set([...art.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(" ")))].filter(n => !known.has(n)), marks = names.map(n => { const e = svg.appendChild(document.createElementNS(svg.namespaceURI, "path")); e.setAttribute("class", n); return getComputedStyle(e); });
    names.forEach((n, i) => { const [r, g, b, a = 1] = marks[i].fill.match(/[\d.]+(e-?\d+)?/g)?.map(Number) || [], much = marks[i].fill.startsWith("color(") ? 255 : 1; known.set(n, marks[i].getPropertyValue("--c") && b !== undefined ? `rgba(${Math.round(r * much)},${Math.round(g * much)},${Math.round(b * much)},${a})` : ""); });
    svg.replaceChildren(); return known;
  };
}
