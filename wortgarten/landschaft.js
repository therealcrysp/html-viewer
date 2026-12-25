"use strict";
/* ---------- Der Weg durch die Gärten ----------
   Jede Zeile der Karte ist ein Garten mit Beet, Motiv, Zaun und Tor, der Weg führt von Tor zu Tor. Alles ist aus Startzahl und Stufe ausgelost, gespeichert wird nichts.
   Gezeichnet wird in Punkten ab der linken oberen Ecke der Zeile: flach auf dem Boden (floor) oder stehend (up), im Flug richtet sich das Stehende auf. */
const sideOf = stage => { const dice = diceOf(way.base, stage, 311), off = Math.round(roll(dice) * 7); return stage % 2 ? 22 + off : 78 - off; }; // Ungerade Stufen liegen links, gerade rechts
const WAYS = {
  sand: d => line(d, "sand2 butt", 31) + line(d, "sand butt", 25) + line(d, "pebble", 3, ".1 21"), track: d => line(d, "sand2 butt", 29) + line(d, "sand butt", 24) + line(d, "lawn2 butt", 7),
  gravel: d => line(d, "stone2 butt", 30) + line(d, "gravel butt", 25.5) + line(d, "stone2", 2.4, ".1 11"), earth: d => line(d, "earth2 butt", 28) + line(d, "earth butt", 22.5) + line(d, "earth2", 4, ".1 31"),
  steps: d => line(d, "moss2 butt", 29) + line(d, "stone2", 23, ".1 30") + line(d, "stone", 19, ".1 30"), planks: d => line(d, "wood2 butt", 31) + line(d, "wood butt", 26, "6.6 1.7"), cobble: d => line(d, "stone2 butt", 31) + line(d, "stone butt", 26, "7 2") + line(d, "stone2 butt", 2)
};
/* Was außer Beet und Motiv in einer Gegend wächst. r: Maße der Zeile, siehe yardOf. floor liegt, up steht. F: Mitte der freien Fläche neben dem Weg. */
const swathe = (r, step, c = "mow") => { const lean = [0, 46, -46][(r.s % 3 + 3) % 3], d = []; for (let x = -60; x < r.W + 60; x += step * 2) d.push(`M${short(x + lean)} 0h${step}l${-lean} ${r.h}h${-step}z`); return shape(d.join(""), c); };
const patches = (r, n, c, size = 1) => row(n, () => oval(r.between(0, r.W), r.between(r.h * .1, r.h * .9), r.between(26, 52) * size, r.between(9, 17) * size, c)), daisies = (r, n, list) => row(n, i => flower(r.between(8, r.W - 8), r.between(r.h * .2, r.h * .96), r.between(1.3, 1.9), list[i % list.length], i));
const pebbles = (r, n) => row(n, i => { const x = r.between(6, r.W - 6), y = r.between(r.h * .2, r.h * .95); return oval(x, y, r.between(3, 6), r.between(2, 3.5), i % 2 ? "stone" : "stone2"); });
const cluster = (n, step, draw) => row(n, i => group((i - (n - 1) / 2) * step, i % 2 * 3, 1 - i % 3 * .12, draw(i)));
const rushes = n => cluster(n, 12, i => line("M0 3q-2-14 0-25M5 3q2-11 3-19M-5 3q-3-9-4-15", i % 2 ? "leaf" : "leaf2", 2.6) + line("M0-20v-7", "trunk", 4.6)), dunes = n => cluster(n, 13, () => line("M0 2q-3-11-8-14M1 2q0-12 1-18M2 2q3-9 9-12", "grass", 2)), ferns = n => cluster(n, 17, () => line("M0 3q-3-13-11-15M0 3q-1-15 1-20M0 3q4-13 12-14", "hedge3", 2.6));
/* Zu jeder Gegend drei Bilder, die sich abwechseln. Jedes gibt an, was am Boden liegt (floor) und was steht: [x, Fuß, Breite, Höhe, Zeichnung] */
const FIELDS = {
  farm: [r => ({up: [[r.F - 22, r.h * .8, 44, 34, bale3(1)], [r.F + 24, r.h * .9, 40, 30, bale3(.85)]]}),
    r => ({up: [[r.F, r.h * .86, 110, 40, bush(-32, 0, .8, tones(), 1) + bush(8, 3, .95, tones().slice(2), 4) + bush(40, 0, .7, tones().slice(1), 8)]]}),
    r => ({floor: row(4, i => { const y = r.h * (.68 + i * .08), a = r.W / 2 + r.side * 44, b = r.side > 0 ? r.W + 8 : -8; return line(`M${short(a)} ${short(y)}H${b}`, "soil", 9) + line(`M${short(a)} ${short(y - 4)}H${b}`, i % 2 ? "sprout" : "leaf", 7, ".1 15"); })})],
  orchard: [r => ({up: [[r.F - 32, r.h * .8, 52, 62, tree(0, 0, .95, DOTS)], [r.F + 30, r.h * .92, 52, 66, tree(0, 0, 1.05, DOTS.slice(1), "birch")]]}),
    r => ({up: [[r.F + 8, r.h * .88, 76, 40, bale3(1) + group(28, 2, .7, bale3(1))], [r.F - 44, r.h * .84, 52, 62, tree(0, 0, .95, DOTS.slice(2))]]}),
    r => ({up: [[r.F - 6, r.h * .93, 60, 74, tree(0, 0, 1.2, DOTS)], [r.F + 46, r.h * .82, 40, 30, bush(0, 0, .8, tones(), 2)]]})],
  lake: [r => { const e = r.side > 0 ? r.W + 6 : -6, d = -r.side, deep = r.W * .36; return {floor: `<g transform="translate(${short(e)} ${short(r.h * .8)}) scale(${d} 1)">${oval(0, 0, deep + 9, r.h * .185, "sand")}${oval(0, 1, deep, r.h * .15, "water")}${line(`M8-8h26M20 7h34M${short(deep * .5)}-3h22`, "water2", 2.2)}${oval(deep * .55, 9, 9, 3.4, "sprout")}${flower(deep * .55, 6, 2, "#fff", 5)}</g>`, up: [[e + d * deep * .86, r.h * .73, 84, 36, rushes(6)]]}; },
    r => ({up: [[r.F - 30, r.h * .88, 60, 66, tree(0, 0, 1.12, DOTS, "willow")], [r.F + 30, r.h * .84, 70, 34, rushes(4)]]}),
    r => ({floor: oval(r.F, r.h * .82, 56, r.h * .1, "sand") + oval(r.F, r.h * .82, 50, r.h * .078, "water") + line(`M${short(r.F - 28)} ${short(r.h * .8)}h20M${short(r.F + 4)} ${short(r.h * .84)}h24`, "water2", 2.2), up: [[r.F + 46, r.h * .84, 60, 36, rushes(4)]]})],
  lavender: [r => ({floor: row(5, i => { const y = r.h * (.64 + i * .075), a = r.W / 2 + r.side * (34 + i * 3), b = r.side > 0 ? r.W + 14 : -14, d = `M${short(a)} ${short(y)}Q${short((a + b) / 2)} ${short(y - 7)} ${b} ${short(y)}`; return line(d, "leaf2", 8) + grown(i * 2, line(d, "lilac", 7, ".1 7.5") + line(d, "lilac2", 3, ".1 7.5")); })}),
    r => ({floor: row(6, i => { const x = r.F + (i - 2.5) * 19, d = `M${short(x)} ${short(r.h * .66)}L${short(x + (i - 2.5) * 5)} ${short(r.h * .95)}`; return line(d, "leaf2", 8) + grown(i * 2, line(d, "lilac", 7, ".1 7.5") + line(d, "lilac2", 3, ".1 7.5")); })}),
    r => ({up: [[r.F - 36, r.h * .82, 34, 70, tree(0, 0, 1, [], "cypress")], [r.F + 2, r.h * .92, 38, 80, tree(0, 0, 1.15, [], "cypress")], [r.F + 42, r.h * .82, 34, 66, tree(0, 0, .92, [], "cypress")]]})],
  forest: [r => ({up: [[r.F - 34, r.h * .78, 46, 64, tree(0, 0, 1, DOTS.slice(0, 4), "fir")], [r.F + 4, r.h * .9, 52, 76, tree(0, 0, 1.2, DOTS, "fir")], [r.F + 40, r.h * .8, 44, 58, tree(0, 0, .92, DOTS.slice(2), "fir")]]}),
    r => ({up: [[r.F, r.h * .86, 110, 40, group(0, 0, .62, MOTIFS.mushroom()) + group(46, 2, .9, ferns(1)) + group(-46, 2, .9, ferns(1))]]}),
    r => ({up: [[r.F - 28, r.h * .84, 66, 74, tree(0, 0, 1.2, DOTS)], [r.F + 30, r.h * .9, 78, 34, ferns(4)]]})],
  vineyard: [r => ({floor: row(4, i => { const y = r.h * (.66 + i * .09), a = r.W / 2 + r.side * (36 + i * 3), b = r.side > 0 ? r.W + 14 : -14; return line(`M${short(a)} ${short(y)}H${b}`, "soil", 5) + line(`M${short(a)} ${short(y - 5)}H${b}`, "vines", 9) + line(`M${short(a)} ${short(y - 8)}H${b}`, "sprout", 4, ".1 9") + grown(i * 3, line(`M${short(a + r.side * 6)} ${short(y - 3)}H${b}`, "grape", 4.4, ".1 17")); })}),
    r => ({up: [[r.F - 34, r.h * .84, 34, 72, tree(0, 0, 1.05, [], "cypress")], [r.F + 14, r.h * .9, 90, 46, group(0, 0, .72, shape("M-13-20h26q5 10 0 20h-26q-5-10 0-20z", "wood") + line("M-14-15h28M-14-5h28", "iron", 2.2)) + bush(34, 0, .8, ["#7a45b0", "#9b6bd0"], 3)]]}),
    r => ({floor: row(6, i => { const x = r.F + (i - 2.5) * 21, d = `M${short(x)} ${short(r.h * .67)}L${short(x + (i - 2.5) * 5)} ${short(r.h * .96)}`; return line(d, "vines", 10) + line(d, "sprout", 4, ".1 9") + grown(i * 2, line(d, "grape", 4.4, ".1 17")); })})],
  alps: [r => ({floor: pebbles(r, 7), up: [[r.F + 6, r.h * .88, 104, 46, group(0, 0, .85, MOTIFS.rock())]]}),
    r => ({floor: pebbles(r, 4), up: [[r.F - 30, r.h * .82, 48, 64, tree(0, 0, 1.05, DOTS, "fir")], [r.F + 6, r.h * .92, 50, 72, tree(0, 0, 1.2, DOTS.slice(1), "fir")], [r.F + 44, r.h * .84, 40, 24, group(0, 0, .8, shape("M-20 0l6-16 12-6 13 7 6 15z", "stone2") + shape("M-10 0l4-13 9-5 8 6 3 12z", "stone"))]]}),
    r => ({floor: pebbles(r, 5), up: [[r.F, r.h * .88, 104, 40, group(0, 0, .8, MOTIFS.sheep())]]})],
  japan: [r => ({floor: oval(r.F, r.h * .82, 62, r.h * .13, "stone2") + oval(r.F, r.h * .82, 59, r.h * .13 - 3, "wall") + [.78, .56, .34].map(k => `<ellipse cx="${short(r.F)}" cy="${short(r.h * .82)}" rx="${short(59 * k)}" ry="${short((r.h * .13 - 3) * k)}" class="l sand2" stroke-width="1.500"/>`).join(""), up: [[r.F, r.h * .83, 60, 34, shape("M-16 2q1-19 9-22 11 1 14 22-12 4-23 0z", "stone2") + shape("M-14 1q2-15 7-17 6 1 8 17-8 3-15 0z", "stone") + shape("M9 3q2-10 8-10t8 10q-8 3-16 0z", "stone2") + shape("M-11-17q5-5 10 0-5 3-10 0z", "moss")]]}),
    r => ({up: [[r.F - 24, r.h * .87, 64, 62, tree(0, 0, 1.15, DOTS.slice(0, 3), "maple")], [r.F + 34, r.h * .9, 60, 62, row(6, i => line(`M${i * 7 - 18} 0q${i - 3} -28 ${i * 2 - 5} -${44 + i % 3 * 6}`, "bamboo2", 3) + oval(i * 9 - 22, -50 - i % 3 * 5, 8, 3.4, "young") + oval(i * 9 - 26, -38 - i % 2 * 7, 7, 3, "leaf"))]]}),
    r => ({up: [[r.F + 24, r.h * .88, 40, 44, shape("M-8 0h16l-3-7h-10zM-4-7h8v-12h-8zM-10-19h20v-3h-20zM-14-32q14-10 28 0l-4 3h-20z", "stone2") + slab(-6, -29, 12, 8, "stone") + slab(-3, -28, 6, 6, "lantern")], [r.F - 30, r.h * .84, 60, 60, tree(0, 0, 1.05, [], "pine")]]})],
  coast: [r => { const e = r.side > 0 ? r.W + 6 : -6, d = -r.side, deep = r.W * .34; return {floor: `<g transform="translate(${short(e)} ${short(r.h * .82)}) scale(${d} 1)">${oval(0, 0, deep + 12, r.h * .19, "sand3")}${oval(0, 1, deep + 4, r.h * .165, "water3")}${oval(0, 2, deep, r.h * .145, "sea")}${line("M10-9q9-5 18 0t18 0M16 8q9-5 18 0t18 0", "water2", 2.2)}</g>` + starfish(r.W / 2 + r.side * 50, r.h * .92), up: [[r.W / 2 + r.side * 50, r.h * .73, 60, 28, dunes(4)]]}; },
    r => ({floor: starfish(r.F + 34, r.h * .92), up: [[r.F - 28, r.h * .82, 60, 64, tree(0, 0, 1.1, [], "pine")], [r.F + 26, r.h * .84, 70, 30, dunes(5)]]}),
    r => ({up: [[r.F - 6, r.h * .9, 96, 40, group(-22, 0, .9, shape("M-24 0l6-16 14-7 14 8 7 15z", "stone2") + shape("M-12 0l4-13 10-5 9 6 3 12z", "stone")) + group(26, 1, 1, dunes(3))]]})],
  palace: [r => ({floor: oval(r.F, r.h * .82, 64, r.h * .135, "gravel") + [[55, .105, 6], [26, .05, 5]].map(([a, b, w]) => `<ellipse cx="${short(r.F)}" cy="${short(r.h * .82)}" rx="${a}" ry="${short(r.h * b)}" class="l box" stroke-width="${w}"/>`).join("") + row(10, i => { const a = i * .628; return flower(r.F + Math.cos(a) * 40, r.h * .82 + Math.sin(a) * r.h * .078, 2.2, tones()[i % 5], i); }), up: [[r.F, r.h * .83, 40, 50, tree(0, 0, .95, [], "cone")]]}),
    r => ({floor: slab(r.F - 58, r.h * .86, 116, 12, "gravel", 5), up: [[r.F, r.h * .89, 120, 52, tree(-44, 0, .95, [], "globe") + tree(0, 0, 1, [], "cone") + tree(44, 0, .95, [], "globe")]]}),
    r => ({floor: [[-32, 0], [32, 0]].map(([x]) => `<rect x="${short(r.F + x - 26)}" y="${short(r.h * .72)}" width="52" height="${short(r.h * .2)}" rx="5" class="l box" stroke-width="6"/>` + row(8, i => flower(r.F + x + (i % 4 - 1.5) * 11, r.h * (.785 + (i >> 2) * .07), 2.4, tones()[(i + (x > 0)) % 5], i))).join("")})]
};
/* Was in jeder Zeile einer Gegend am Boden liegt */
const GROUNDS = {
  farm: r => swathe(r, 30), orchard: r => patches(r, 5, "mow") + daisies(r, 12, ["#fff", tones()[1]]), lake: r => patches(r, 4, "mow"), lavender: r => patches(r, 3, "mow"), vineyard: r => patches(r, 4, "mow"), alps: r => patches(r, 4, "mow") + daisies(r, 9, ["#fff", tones()[3], "#ffd23f"]), japan: r => patches(r, 5, "moss", .9),
  forest: r => patches(r, 5, "moss2", .95) + patches(r, 3, "mow"), coast: r => row(6, i => line(`M${short(r.between(0, r.W * .7))} ${short(r.h * (.16 + i * .14))}q14-6 28 0t28 0`, "sand2", 1.8)), palace: r => swathe(r, 22) + swathe({...r, s: r.s % 3 ? 0 : 1}, 22)
};
const starfish = (x, y) => `<path d="M${short(x)} ${short(y - 6)}l2 4.500 5 .500-3.700 3.300 1.200 4.900-4.500-2.600-4.500 2.600 1.200-4.900-3.700-3.300 5-.500z" fill="#ff9f5a" opacity=".85"/>`;
const bale3 = s => group(0, 0, s, oval(0, 1, 19, 4.5, "shade") + ball(0, -14, 15, "hive2") + ball(0, -14, 12.5, "hive") + '<path d="M0-14q3-4 5 0t-5 5-9-6 9-8 12 6-8 12-15 8" class="l hive2" stroke-width="1.800"/>' + oval(0, -27, 9, 2.6, "cap"));
/* Was steht, als Element der Karte */
const standing = ({x, y, w, tall, art, kind}) => `<svg class="up${kind ? ` ${kind}` : ""}" style="left:${short(x - w / 2)}px;top:${short(y - tall)}px;width:${short(w)}px;height:${short(tall + 8)}px;transform-origin:50% ${short(tall)}px" viewBox="${short(-w / 2)} ${short(-tall)} ${short(w)} ${short(tall + 8)}">${art}</svg>`;
/* Die Pflanzen im Beet, vertrocknet (dry) und in Blüte (fresh) */
function plantList(stage, land) {
  const dice = diceOf(way.base, stage, 4711), between = (a, b) => +(a + roll(dice) * (b - a)).toFixed(1), {big, small} = PLANTS[theme()], some = mingle(dice, small), flip = roll(dice) < .5 ? -1 : 1, kind = land.trees[stage % land.trees.length], tall = kind === "round" || winter() && !BARE.has(kind) ? big[0] : [bare, group(0, 0, .74, TREES[kind]())]; let i = 0;
  const put = ([dry, fresh], x, y, size) => ({x: short(flip * x), y, art: `<g transform="scale(${size})"><g class="dry">${dry}</g><g class="fresh" style="--i:${i++}">${fresh}</g></g>`});
  return [put(tall, between(-30, -20), -9, between(.95, 1.2)), roll(dice) < .55 ? put(tall, between(20, 30), -10, between(.6, .85)) : put(some[3], between(16, 28), -9, 1.1), put(some[0], between(-4, 6), -7, 1.15), put(some[1], between(-40, -30), -1, 1), put(some[2], between(28, 38), -2, 1.1)];
}
const plantsOf = (stage, land) => plantList(stage, land).map(p => `<g transform="translate(${p.x} ${p.y})">${p.art}</g>`).join("");
/* Der Plan für eine Zeile der Karte: der Garten der Stufe s. Unter der ersten steht das Haus, darunter ist nur noch Wiese.
   Mit aloft kommt dazu, was nur im Flug zu sehen ist: Zaun und Bäume weit neben der Karte und die Schilder als Zeichnung. Was die Angaben bedeuten, steht in flug.js. */
function plotOf(s, aloft = false) {
  const {W, h} = chart, land = landOf(s), n = spotIn(s), dice = diceOf(way.base, s, 815), between = (a, b) => a + roll(dice) * (b - a), spot = GAME.spot(s), bed = W * spot / 100, side = bed < W / 2 ? 1 : -1, F = W / 2 + side * W * .26, small = Math.max(.6, Math.min(1.12, h / 196));
  const out = W * (spot + GAME.spot(s + 1)) / 200, into = W * (spot + GAME.spot(s - 1)) / 200, mid = h / 2;
  /* Der Weg vom Beet zum Tor in Richtung d (-1 nach oben) und ein Stück weiter bis in die Nachbarzeile, damit er am Zaun nicht abreißt */
  const leg = (from, to, y, d) => [[from, y], [from, y + d * .275 * h], [from + (to - from) * .5, y + d * .39 * h], [to, y + d * h / 2]], spell = p => `C${p.slice(1).flat().map(short).join(" ")}`, part = (p, t) => { const cut = (a, b) => a.map((v, i) => v + (b[i] - v) * t), [a, b, c] = [cut(p[0], p[1]), cut(p[1], p[2]), cut(p[2], p[3])], [e, f] = [cut(a, b), cut(b, c)]; return [p[0], a, e, cut(e, f)]; };
  const half = (x, d) => `M${short(bed)} ${short(mid)}${spell(leg(bed, x, mid, d))}${spell(part(leg(W * GAME.spot(s - d) / 100, x, mid + d * h, -d).reverse(), .34))}`;
  const fence = land.fences[(s >> 0) % land.fences.length] || land.fences[0], brook = fence === "brook", port = gate(brook ? "bridge" : land.gates[n % land.gates.length], s), r = {W, h, s, n, bed, side, F, small, between}, field = FIELDS[land.key][n % 3](r), garden = s > 0;
  const lane = WAYS[land.way]((garden ? half(out, -1) + half(into, 1) : s ? "" : half(out, -1)));
  const lawn = `lawn${(s % 3 + 3) % 3 + 1}`, up = [], put = (x, y, w, tall, art, more) => up.push({x, y, w, tall, art, ...more}); let floor = slab(-1, 0, W + 2, h + 2, lawn) + GROUNDS[land.key](r) + (garden && field.floor || "") + (brook ? border("brook", W, -2, W + 2) : "") + lane + (brook ? group(out, 0, 1, port) : "");
  if (garden) floor += oval(bed, mid + 3, 62, 29, "sand2") + oval(bed, mid + 1, 60, 27, "sand") + `<ellipse cx="${short(bed)}" cy="${short(mid - 1)}" rx="50" ry="20" class="l butt kerb" stroke-width="6" stroke-dasharray="9 2.500"/>` + oval(bed, mid - 3, 45, 16, "soil") + oval(bed, mid - 3, 45, 16, "sward");
  floor += row(10, i => { const x = i % 2 ? between(8, W - 8) : bed + between(-78, 78), y = i % 2 ? between(h * .3, h * .95) : mid + between(33, 52) * small; return flower(x, y, between(1.8, 2.6), tones()[i % 5], i); });
  /* Was steht, von hinten nach vorn. Weiter draußen läuft der Zaun bis zum Bildrand weiter. */
  if (!brook) { put(W / 2, 4, W * 1.8, 36, group(-W / 2, -4, 1, border(fence, W, -.4 * W, 1.4 * W)), {key: `${land.key} ${fence}`}); put(out, 5, 96, 64, group(0, -5, 1, port)); if (aloft) for (const x of [-1.6, 2.6]) put(W * x, 4, W * 2.4, 36, group(-W * x, -4, 1, border(fence, W, W * (x - 1.2), W * (x + 1.2), false)), {coarse: 3, key: `${land.key} ${fence} fern`}); }
  const trunk = i => land.trees[(s + i + 9) % land.trees.length]; [between(3, 15), W - between(3, 15)].forEach((x, i) => put(x, between(h * .12, h * .2) + 6, 62, 76, tree(0, 0, between(.85, 1.1) * small, DOTS.slice(i, i + 4), trunk(i)), {kind: "far"}));
  if (garden) { const last = n === REGION - 1, m = small * (last ? 1.42 : 1.12); put(F, h * (last ? .62 : .52), 136 * m, 92 * m, group(0, 0, m, drawMotif(motifOf(s))), {kind: "motif"}); }
  else if (!s) { put(bed, h * .62, 120, 90, group(0, 0, 1.25 * small, HOUSE), {kind: "motif"}); put(F, h * .5, 60, 70, tree(0, 0, 1.1 * small, DOTS)); }
  if (garden) { for (const u of field.up || []) put(...u); if (!aloft) put(bed, mid - 3, 112, 66, plantsOf(s, land), {kind: "plants"}); else plantList(s, land).forEach((p, i) => put(bed + p.x, mid - 3 + p.y, 60, 64, p.art, {wait: i * 90})); }
  if (aloft) {
    [-.24, 1.24, -.72, 1.72, -1.3, 2.3, -1.95, 2.95].forEach((x, i) => { const k = i % 3; put(W * (x + between(-.08, .08)), h * between(.3, .9), 124, 78, tree(-28, 0, .95 + k * .1, [], trunk(k)) + tree(26, 1, 1.2 - k * .12, [], trunk(k + 1)), {coarse: 1.6, key: `${land.key} ${trunk(k)} ${k}`}); });
    if (garden) signArt(s, bed, mid + 7, put); if (garden && n === REGION - 1) boardArt(T.lands[landOf(s + 1).key], out, put);
  }
  return {land: land.key, open: s < way.stage, floor, up, bands: [[0, h + 1, lawn], ...brook ? [[-15, 26, "stone2"], [-12.5, 21, "water"]] : []], at: {bed, mid, out}};
}
/* Dieselbe Zeile als Elemente der Karte: der Boden und alles Stehende */
function yardOf(s) {
  const {W, h} = chart, {land, open, floor, up, at: {bed, mid, out}} = plotOf(s), [ground, e] = ["flat", "tall"].map(kind => { const e = make("div", `yard ${kind} paint${open ? " bloom still" : ""}`); e.dataset.yard = s; e.dataset.land = land; return e; });
  ground.innerHTML = `<svg class="floor" style="top:-18px;height:${h + 20}px" viewBox="0 -18 ${W} ${h + 20}">${floor}</svg>`; e.innerHTML = up.map(standing).join("");
  if (s > 0) e.append(signOf(s, bed, mid + 7)); if (s > 0 && spotIn(s) === REGION - 1) { const post = make("b", "up board", T.lands[landOf(s + 1).key]); post.style.left = `${short(out)}px`; post.style.top = "-37px"; e.append(post); }
  return [ground, e];
}
GAME.yard = yardOf; GAME.plot = s => plotOf(s, true); GAME.spot = s => sideOf(s);
/* Das Schild mit der Stufe am Beet. Gesperrte tragen ein Schloss, schwere eine Gewitterwolke, Rätsel ein Fragezeichen. */
function signOf(s, x, y) {
  const e = make("b", `up sign${s === way.stage ? " now" : s > way.stage ? " shut" : ""}`, num(s)); e.style.cssText = `left:${short(x)}px;top:${short(y)}px`;
  if (s >= way.stage) { const rank = hardOf(s); if (rank) { e.classList.add(`hard${rank}`); e.insertAdjacentHTML("beforeend", `<span class="storm">${ICON["!"]}</span>`); } if (s > way.stage) e.insertAdjacentHTML("beforeend", LOCK); } return e;
}

/* Beide Schilder noch einmal als Zeichnung für den Flug. x, y: Mitte und Oberkante */
function signArt(s, x, y, put) {
  const now = s === way.stage, shut = s > way.stage, rank = now || shut ? hardOf(s) : 0, tall = now ? 42 : 32, size = now ? 23 : 17, w = Math.max(now ? 44 : 32, 16 + textWidth(num(s), size)), storm = ([top, bottom], key) => `fade ${top} ${bottom} ${PAINTS[key].join(" ")}`, face = now ? "#ffd75e" : ["", "#ffb765", "#ff8f80"][rank], box = (h, extra, y = 0, more = 0) => `<rect x="${short(-w / 2 - more)}" y="${y - tall - more}" width="${short(w + 2 * more)}" height="${h + 2 * more}" rx="${(now ? 13 : 10) + more}" ${extra}/>`;
  put(x, y + tall, w + 30, tall + 68, `${[.5, 1.5, 2.5].map(more => box(tall, 'fill="#0b142412"', 2, more)).join("")}${box(tall, face ? `fill="${face}"` : 'class="brick"')}${box(tall, 'fill="#24386b33"')}${box(tall - 3, face ? `fill="${face}"` : 'class="brick"')}${box(tall - 3, `fill="fade ${-tall} ${short(-tall * .48)} #ffffff73 #ffffff00"`)}<text x="0" y="${short(-tall / 2 - 2.9 + size * .36)}" font-size="${size}" fill="#14233a">${num(s)}</text>`
    + (shut ? `<g transform="translate(${short(w / 2 + .5)} -3.5)"><circle r="10.5" class="panel"/><g transform="translate(-6.5 -6.5) scale(.54)"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3" class="l print" stroke-width="2.8"/></g></g>` : "") + (shut && rank ? `<g transform="translate(-17 ${-tall - 66}) scale(.85)">${ICON["!"].replace(/<\/?svg[^>]*>/g, "").replace("url(#paint-cloud)", storm([.8, 26.5], "cloud")).replaceAll("url(#paint-gold)", storm([13.8, 39.7], "gold"))}</g>` : ""));
}
function boardArt(text, x, put) {
  const w = textWidth(text, 15) + 31, rim = y => `<rect x="${short(-w / 2 + y)}" y="${-47 + y}" width="${short(w - 2 * y)}" height="${short(31.5 - 2 * y)}" rx="${9 - y}" fill="${y ? "#f3dcae" : "#94683f"}"/>`;
  put(x, 10, w + 8, 52, `${[-.36, .36].map(k => `<rect x="${short(w * k - 2.5)}" y="-17" width="5" height="17" rx="2" fill="#94683f"/>`).join("")}${rim(0)}${rim(2.5)}<text x="0" y="-26.5" font-size="15" fill="#4a2f14">${text}</text>`);
}

/* ---------- Die Tafel unter der Karte: der nächste Garten ---------- */
function drawPlan() {
  const s = way.stage, box = $("plan"), rank = hardOf(s), ready = plans.has(s), plan = ready && planNow(), running = way.game, still = running ? running.still : plan?.still; $("rank").querySelector("b").textContent = num(s); $("rank").querySelector("small").textContent = T.lands[landOf(s).key]; $("rank").style.setProperty("--part", (spotIn(s) + 1) / REGION);
  const goals = running ? running.goals : plan ? plan.goals : [], fuel = running ? running.fuel : plan?.fuel, tag = rank ? T.hard[rank] : still ? T.riddle : ""; box.className = rank ? `hard${rank}` : "";
  const about = make("div", "about"), what = make("p", ""), chips = make("div", "chips"); about.append(make("h2", "", gardenOf(s)), what); if (tag) what.append(make("em", "", tag)); if (fuel) what.append(make("span", "", `${still ? T.wordsN(fuel) : T.dropsN(fuel)}${running ? ` ${T.left}` : ""}`));
  box.innerHTML = running || plan ? mini(running ? {...running, size: Math.sqrt(running.cells.length)} : plan) : '<svg class="mini" viewBox="0 0 8 8"></svg>'; chips.innerHTML = goals.map(g => `<span>${goalArt(g)}${LIST.has(g.type) ? "" : num(g.need - (running ? Math.min(g.need, g.have) : 0)) }</span>`).join(""); chips.setAttribute("aria-label", sentence(goals.map(g => ({...g, have: 0})))); box.append(about, chips);
  if (!running && !plan) { what.append("\u00a0"); chips.textContent = T.sowing; } const go = button(running ? T.next : T.go, "", meet); go.id = "level-go"; go.disabled = !running && !plan; box.append(go);
  const name = about.firstChild, room = name.clientWidth / name.scrollWidth; if (room < 1) name.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(name).fontSize) * room * 10) / 10}px`; // Lange Namen schrumpfen, bis sie neben den Knopf passen
}

/* ---------- Den Weg zeigen ---------- */
let walking = 0; // Zählt mit, damit nur der letzte Aufbau weiterläuft
function drawPath() { document.body.dataset.land = landOf(way.stage).key; drawPlan(); drawVista(); drawScene(); drawMap(); }
function drawMap() { drawChart(way.stage); const rover = $("rover"); rover.style.left = `${GAME.spot(way.stage)}%`; rover.style.top = `${chart.foot}px`; $("onward").lastChild.data = T.stageN(way.stage); }
/* Ist das Level fertig gebaut, steht mehr auf der Tafel. Wird sie dadurch höher, rückt die Karte nach. */
function fitMap() { if (chart.flight || $("path").hidden) return; const {foot, h} = chart; chartSize(); if (chart.foot === foot && chart.h === h) return; drawMap(); if (!calm.matches) $("hill").animate({translate: [`0 ${foot - chart.foot}px`, "0 0"]}, {duration: 240, easing: "ease-out"}); }
async function showPath(won, how) {
  const own = ++walking, gone = () => own !== walking || $("path").hidden; storeWay(); view("path", won ? true : how); drawPath(); if (!won || calm.matches) { await pause(360); return sow(); }
  /* Geschafft: Es geht über die blühenden Gärten bis zum neuen, den gießt die Wolke, und er blüht auf. Nach dem zehnten Garten einer Gegend führt der Flug über alle zehn. */
  const whole = spotIn(won) === REGION - 1, from = Math.max(won > 1 ? 1 : 0, won - (whole ? REGION - 1 : 4)) - .55;
  await fly({from, bud: won, pass: ringing(), stops: [{at: won, ms: 500 + 330 * (won - from), stay: 520, act: flight => { if (!gone()) return bloom(flight, won, whole); }}]}); if (gone()) return;
  $("rank").animate([{transform: "none"}, {transform: "scale(1.12)"}, {transform: "none"}], {duration: 420, easing: "ease-out"}); fitMap(); return sow();
}
/* An jedem Garten, über den es geht, ein Ton und ein paar Funken */
const ringing = () => { let n = 0; return s => { chime(5 + n++ % 8); if (chart.flight) glitz(chart.flight.seat(s), 7, 0); }; };
async function bloom(flight, stage, whole) {
  const rover = $("rover"); rover.classList.add("rain"); await pause(420); flight.open(); [0, 2, 4, 5, 7].forEach((n, i) => chime(5 + n, .1 + i * .09)); glitz(flight.seat(stage), 30); if (whole) { banner(T.landDone(T.lands[landOf(stage).key]), T.landNext(T.lands[landOf(stage + 1).key]), REGION); sound.win(); } await pause(whole ? 2900 : 760); rover.classList.remove("rain");
}
/* Ansage im Flug: Für jeden der n Gärten geht eine Blüte auf. */
function banner(title, note, n) {
  $("path").querySelector(".banner")?.remove(); const e = make("div", "banner bloom"), w = n * 21.8; e.setAttribute("role", "status"); e.innerHTML = `<svg class="paint" viewBox="0 0 220 24" aria-hidden="true">${row(n, i => flower(110 - w / 2 + 10.9 + i * 21.8, 12, 4.4, tones()[i % 5], i))}</svg>`;
  e.append(make("b", "", title), make("small", "", note)); $("path").append(e);
  e.animate([{opacity: 0, transform: "translateY(-16px) scale(.9)"}, {opacity: 1, transform: "none", offset: .1}, {opacity: 1, transform: "none", offset: .88}, {opacity: 0, transform: "translateY(-8px)"}], {duration: 3600, easing: "ease-out"}).onfinish = () => e.remove();
}
/* Ein Tipp auf einen Garten sagt, wie er heißt. Blüht er schon, wippen die Blumen. */
$("road").addEventListener("click", e => {
  if (chart.flight || performance.now() - chart.landed < 400) return; const s = Math.round(chart.stage + (chart.foot - e.clientY + $("hill").getBoundingClientRect().top) / chart.h), yard = yards.get(s)?.[1]; if (!yard || s < 1) return;
  document.querySelector(".nameplate")?.remove(); const name = make("div", "nameplate", gardenOf(s)); name.style.cssText = `left:${GAME.spot(s)}%;top:${Math.round(chart.h / 2 - 62)}px`; yard.append(name); name.animate([{opacity: 0, transform: "translateY(8px) scale(.8)"}, {opacity: 1, transform: "none", offset: .08}, {opacity: 1, transform: "none", offset: .85}, {opacity: 0}], {duration: 2200, easing: "ease-out"}).onfinish = () => name.remove();
  if (s >= way.stage) return sound.pick(2); sound.pick(4 + s % 5); if (calm.matches) return; const plants = yard.querySelector(".plants"); glitz(plants, 12, 0); plants.animate([0, 5, -4, 2, 0].map(a => ({transform: `rotate(${a}deg)`})), {duration: 620, easing: "ease-out"});
});
/* Funken auf dem Weg, gemessen in Einheiten von 42 Punkten ab der linken oberen Ecke der Karte */
function glitz(at, n, glow = 2.200) { const a = $("hill").getBoundingClientRect(), b = at.getBoundingClientRect?.() || at, x = (b.left + b.width / 2 - a.left) / 42, y = (b.top + b.height / 3 - a.top) / 42; if (glow) bit("glow", x, y, "#ffe27a", {size: glow, life: 600}); spray(x, y, n, tones(), {speed: 5, size: .1, life: 1000, kinds: ["dot", "twinkle", "strip"]}); }
$("path-back").onclick = () => { walking++; chart.flight?.skip(); clearBits(); $("error").hidden = true; step = null; showHome(); scrollTo(0, 0); };
