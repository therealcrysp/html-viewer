"use strict";
/* ---------- Der Flug über die Karte ----------
   Die Landschaft ist im Flug ein einziges Bild (#film), die Perspektive rechnet die Grafikeinheit. Jede Zeile wird dafür einmal gemalt, der Boden und alles Stehende, danach bewegt sich nur noch die Kamera.
   Was vorn auftaucht, wird unterwegs gemalt, was hinter dem Auge liegt, weggeworfen. So bleibt der Speicher klein, egal wie weit es geht.
   Das Spiel liefert GAME.plot(stufe), alles in Punkten ab der linken oberen Ecke der Zeile: floor ist die Zeichnung des Bodens, bands sind einfarbige Streifen links und rechts davon als [oben, Höhe, Klasse],
   up ist, was steht, als {x, y, w, tall, art}, der Fuß bei x und y. coarse: steht weit weg und darf so viel gröber sein, wait: wächst beim Aufblühen so viele Millisekunden später,
   key: Dieselbe Zeichnung kommt in vielen Zeilen vor und wird nur einmal gemalt, lift: schwebt so viele Punkte über dem Boden, base: hier schneidet es den Boden, wenn der Fuß darunter hängt, only: gibt es nur im Flug und verschwindet bei der Landung.
   open sagt, ob die Zeile schon blüht, over und under, wie weit ihr Boden oben und unten übersteht, faint, dass er im Flug links und rechts ausläuft. */
const PITCH = 60, DEEP = 420, SKYLINE = .235, AHEAD = 8, BEHIND = 2.6, LOW = 14; // Neigung im Flug in Grad, Abstand des Auges in Punkten, Höhe des Horizonts als Teil des Bildschirms, so viele Zeilen reicht die Landschaft voraus und zurück, so viele Punkte unter dem Fuß hat ein Schatten Platz
const SCENE = `attribute vec2 p; uniform vec4 box, cut, lens, view; uniform float base; varying vec2 uv;
  void main() {
    vec2 m = box.xy + p * box.zw; float y = mix(m.y, base, lens.w), deep = 1. - y * lens.x / lens.z, high = view.z + y * lens.y + m.y - y - view.w;
    uv = mix(cut.xy, cut.zw, p); gl_Position = vec4(m.x / view.x, (view.y - view.w) / view.y * deep - high / view.y, 0., deep);
  }`, LIGHT = "precision highp float; varying vec2 uv; uniform sampler2D sheet; uniform vec4 tint; uniform float side; void main() { gl_FragColor = texture2D(sheet, uv) * tint * mix(1., smoothstep(0., .2, uv.x) * (1. - smoothstep(.8, 1., uv.x)), side); }";
let studio = null; // Die Grafikeinheit, eingerichtet beim ersten Flug
function openStudio() {
  if (studio) return studio; const film = $("film"), how = {antialias: false, depth: false}, gl = film.getContext("webgl2", how) || film.getContext("webgl", how); if (!gl) return null;
  const program = gl.createProgram(); for (const [kind, code] of [[gl.VERTEX_SHADER, SCENE], [gl.FRAGMENT_SHADER, LIGHT]]) { const part = gl.createShader(kind); gl.shaderSource(part, code); gl.compileShader(part); gl.attachShader(program, part); }
  gl.bindAttribLocation(program, 0, "p"); gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null; gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const small = "texStorage2D" in gl, slant = gl.getExtension("EXT_texture_filter_anisotropic"), dot = document.createElement("canvas"); dot.width = dot.height = 1; const pen = dot.getContext("2d"), sizes = new Map(); pen.fillStyle = "#fff"; pen.fillRect(0, 0, 1, 1);
  /* Lädt ein Bild hoch, mit kleineren Fassungen für die Ferne, damit dort nichts flimmert */
  const picture = image => {
    const t = gl.createTexture(), T2 = gl.TEXTURE_2D; gl.bindTexture(T2, t); gl.texImage2D(T2, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T2, side, gl.CLAMP_TO_EDGE);
    if (small) gl.generateMipmap(T2); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, small ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (slant) gl.texParameteri(T2, slant.TEXTURE_MAX_ANISOTROPY_EXT, 8); sizes.set(t, image.width * image.height * 5.4); return t;
  }, drop = t => { gl.deleteTexture(t); sizes.delete(t); };
  film.addEventListener("webglcontextlost", () => { studio = null; chart.flight?.skip(); film.hidden = true; film.replaceWith(film.cloneNode()); }, {once: true}); // Nimmt das Gerät dem Bild den Speicher weg, geht es ohne Flug weiter
  studio = {gl, picture, drop, sizes, sheet: document.createElement("canvas"), at: Object.fromEntries(["box", "cut", "lens", "view", "base", "tint", "side"].map(n => [n, gl.getUniformLocation(program, n)]))}; studio.plain = picture(dot); return studio;
}
/* Malt den Boden einer Zeile. hide: siehe paintOn, fine: Bildpunkte je Punkt */
function paintFloor(plot, tones, hide, fine) {
  const {W, h} = chart, {over = 18, under = 2} = plot, high = h + over + under, {sheet, picture} = studio, p = sheet.getContext("2d", {willReadFrequently: true}); sheet.width = Math.round(W * fine); sheet.height = Math.round(high * fine);
  p.setTransform(sheet.width / W, 0, 0, sheet.height / high, 0, over * sheet.height / high); paintOn(p, plot.floor, tones, hide); return picture(sheet);
}
/* Malt eine Reihe von Zeichnungen dicht gepackt auf ein Blatt. Jede bekommt t, das Blatt, und cut, ihren Ausschnitt darin. */
function paintSheet(list, tones, hide, fine) {
  if (!list.length) return null; const {sheet, picture} = studio, p = sheet.getContext("2d", {willReadFrequently: true}), up = list.map(u => { const q = fine / (u.coarse || 1); return {...u, q, wide: Math.ceil(u.w * q) + 8, high: Math.ceil((u.tall + LOW) * q) + 8}; }).sort((a, b) => b.high - a.high), wide = Math.max(list.length > 1 ? 1024 : 1, ...up.map(u => u.wide)); let x = 0, y = 0, line = 0;
  for (const u of up) { if (x + u.wide > wide) { x = 0; y += line; line = 0; } u.left = x; u.top = y; x += u.wide; line = Math.max(line, u.high); } sheet.width = wide; sheet.height = y + line;
  for (const u of up) {
    p.save(); p.beginPath(); p.rect(u.left + 1, u.top + 1, u.wide - 2, u.high - 2); p.clip(); p.translate(u.left + 4 + u.w * u.q / 2, u.top + 4 + u.tall * u.q); p.scale(u.q, u.q); paintOn(p, u.art, tones, hide); p.restore();
    u.cut = [(u.left + 4) / wide, (u.top + 4) / sheet.height, (u.left + 4 + u.w * u.q) / wide, (u.top + 4 + (u.tall + LOW) * u.q) / sheet.height];
  }
  const t = picture(sheet); for (const u of up) u.t = t; return {t, up};
}
/* Wo der Weg zwischen zwei Halten gerade verläuft: links, Mitte am Tor, rechts */
const wayAt = s => { const a = Math.floor(s), t = s - a, u = t * t * (3 - 2 * t); return chart.W * (GAME.spot(a) + (GAME.spot(a + 1) - GAME.spot(a)) * u) / 100; };
const soft = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, coast = t => t < .1 ? t * t / .145 : t < .55 ? (t - .05) / .725 : 1 - (1 - t) ** 2 / .6525, blend = (a, b, t) => a + (b - a) * t, part = t => Math.max(0, Math.min(1, t)); // Weich anfahren und ankommen
const spring = t => t >= 1 ? 1 : t <= 0 ? 0 : 1 - Math.cos(t * 7.5) * Math.exp(-4.2 * t) * (1 - t * t); // Schießt etwas über und kommt zur Ruhe
/* from: Stufe, über der er beginnt. stops: {at, ms, stay, act}: bis dorthin in ms Millisekunden, dann stay Millisekunden verweilen, act läuft bei der Ankunft. bud: Diese Zeile ist noch nicht aufgeblüht, flight.open() lässt sie aufblühen.
   Danach landet er in der Karte bei der Stufe home. Antippen beendet ihn sofort. pass(stufe) meldet jeden Halt, über den es geht. Gibt zurück, ob bis zum Ende geflogen wurde. */
async function fly({from, stops, home = chart.stage, pass = () => {}, land = 950, bud = null}) {
  chart.flight?.skip(); const road = $("road"), rover = $("rover"), box = $("path"), {foot, H, W, h} = chart, rest = (chart.stage - home) * h, settle = () => { road.scrollTop = (chart.stage - home) * chart.h; chart.landed = performance.now(); fillChart(); }; // rest: So weit ist die Karte nach der Landung verschoben
  const room = openStudio(); if (!room) { settle(); return false; }
  const {gl, at, drop} = room, film = $("film"), dots = Math.min(2, devicePixelRatio || 1), fine = Math.min(dots, 4000 / (W * 1.8)), eye = H * SKYLINE + DEEP / Math.tan(PITCH * Math.PI / 180), rows = new Map(), stamps = new Map(), paints = {}, spot = {s: from, tilt: 1}, last = Math.max(...stops.map(s => s.at), home); let over = false, wake, move = null, clock = 0, then = 0, opened = -1, shown = false; const cut = new Promise(done => { wake = done; });
  const swing = s => (wayAt(s) - W / 2) * .55, seat = GAME.spot(chart.stage) * W / 100, air = H * -.012, inksFor = key => paints[key] ||= (() => { const e = make("div", "paint"); e.dataset.land = key; e.hidden = true; box.append(e); return Object.assign(inksOf(e), {box: e}); })();
  const flight = chart.flight = {
    skip: () => { if (!over) { over = true; wake(); } }, open: () => { opened = clock; }, get fresh() { return opened < 0 ? 0 : part((clock - opened) / 900); },
    /* Wo das Beet der Stufe s gerade auf dem Bildschirm liegt */
    seat: s => { const [sin, cos] = lean(), y = (spot.s - s) * h, deep = Math.max(.1, 1 - y * sin / DEEP); return {left: W / 2 + (wayAt(s) - W / 2 - swing(spot.s) * spot.tilt) / deep, top: eye + (foot + y * cos - eye) / deep, width: 0, height: 0}; }
  };
  const lean = () => { const a = PITCH * spot.tilt * Math.PI / 180; return [Math.sin(a), Math.cos(a)]; };
  const bare = new Set(["grown", "fresh", "sward"]), ripe = new Set(["dry"]);
  /* Der erste Schritt für eine Zeile ist ihr Boden, der zweite alles, was darauf steht */
  const plough = s => { const plot = GAME.plot(s), tones = inksFor(plot.land)([plot.floor, ...plot.up.map(u => u.art), ...plot.bands.map(b => `class="${b[2]}"`)].join("")), fit = s > last + 2 ? fine * .6 : fine; rows.set(s, {s, plot, tones, fit, born: shown ? clock : -999, looks: (s === bud ? [false, true] : [plot.open]).map(open => ({open, floor: paintFloor(plot, tones, open ? ripe : bare, fit), up: []}))}); };
  const plant = r => {
    for (const v of r.looks) {
      const hide = v.open ? ripe : bare, stamp = u => { const key = u.key + v.open; if (!stamps.has(key)) stamps.set(key, paintSheet([{...u, x: 0, y: 0}], r.tones, hide, fine).up[0]); const {t, cut} = stamps.get(key); return {...u, t, cut}; }, own = paintSheet(r.plot.up.filter(u => !u.key), r.tones, hide, r.fit);
      v.t = own?.t; v.up = [...own?.up || [], ...r.plot.up.filter(u => u.key).map(stamp)].sort((a, b) => a.y - b.y);
    } r.done = true;
  };
  /* Malt, was fehlt, die nächsten Zeilen zuerst und nur, solange dieses Bild noch Zeit hat, am Anfang etwas länger. Räumt weg, was hinter dem Auge liegt. */
  const forget = r => { for (const v of r.looks) { drop(v.floor); if (v.t) drop(v.t); } rows.delete(r.s); };
  const stock = () => {
    const end = performance.now() + (clock < 500 ? 9 : 4), free = () => performance.now() < end; for (const r of [...rows.values()]) if (r.s < Math.min(spot.s, home) - BEHIND) forget(r); else if (!r.done && free()) plant(r);
    for (let s = Math.floor(spot.s - 1.7); s <= Math.min(last + AHEAD, spot.s + AHEAD) && free(); s++) if (!rows.has(s)) { plough(s); if (free()) plant(rows.get(s)); }
  };
  /* Eine Fläche: x, y, Breite und Höhe auf der Karte, base: die Linie, auf der sie steht */
  const put = (cutout, x, y, w, high, a, base = 0) => { gl.uniform4f(at.box, x, y, w, high); gl.uniform4f(at.cut, ...cutout); gl.uniform1f(at.base, base); gl.uniform4f(at.tint, a, a, a, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }, WHOLE = [0, 0, 1, 1];
  const draw = () => {
    const [sin, cos] = lean(), mx = W / 2 + swing(spot.s) * spot.tilt, my = middleOf(spot.s), order = [...rows.values()].sort((a, b) => b.s - a.s), grown = flight.fresh, topOf = r => Math.round(middleOf(r.s) - h / 2) - my, seen = r => part((clock - r.born) / 260) * part((spot.s + AHEAD - r.s) / 1.6); // Ganz hinten und frisch gemalt ist eine Zeile noch durchsichtig
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(at.view, W / 2, H / 2, foot, eye); gl.uniform4f(at.lens, sin, cos, DEEP, 0); gl.uniform1f(at.side, 0);
    for (const r of order) {
      const top = topOf(r), a = seen(r); if (1 - (top - 20) * sin / DEEP < .02) continue; gl.bindTexture(gl.TEXTURE_2D, room.plain);
      for (const [y, high, name] of r.plot.bands) { const [red, green, blue, thick] = r.tones.get(name).match(/[\d.]+/g).map(Number), k = a * thick / 255; for (const x of [-4.2 * W, W]) { gl.uniform4f(at.box, x - mx, top + y, 4.2 * W, high); gl.uniform4f(at.cut, 0, 0, 1, 1); gl.uniform4f(at.tint, red * k, green * k, blue * k, a * thick); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
      r.looks.forEach((v, i) => { const see = i ? grown : 1; if (!see) return; gl.bindTexture(gl.TEXTURE_2D, v.floor); const {over = 18, under = 2, faint} = r.plot; if (faint) gl.uniform1f(at.side, spot.tilt); put(WHOLE, -mx, top - over, W, h + over + under, a * see); });
    }
    gl.uniform4f(at.lens, sin, cos, DEEP, 1); gl.uniform1f(at.side, 0); let bound = null;
    for (const r of order) {
      const top = topOf(r), a = seen(r), two = r.looks.length > 1;
      r.looks.forEach((v, i) => {
        if (i && !grown) return;
        for (const u of v.up) {
          const foot = u.base ?? u.y, y = top + foot, deep = 1 - y * sin / DEEP, near = spot.tilt < 1 ? 1 : part((deep - .1) / .16); if (near <= 0 || deep <= .05) continue; let see = a * near * (u.only ? spot.tilt : 1), size = 1; if (!see) continue;
          if (two && opened >= 0) { const t = clock - opened - (u.wait || 0); if (u.wait === undefined) see *= i ? part(t / 500) : 1; else if (i) size = spring(t / 700); else see *= 1 - part(t / 260); if (!see || !size) continue; }
          const wide = u.w * size, x = u.x - wide / 2 - mx; if (x / deep > W / 2 || (x + wide) / deep < -W / 2) continue; if (bound !== u.t) gl.bindTexture(gl.TEXTURE_2D, bound = u.t); put(u.cut, x, y + u.y - foot - (u.lift || 0) - u.tall * size, wide, (u.tall + LOW) * size, see, y);
        }
      });
    }
    const x = blend(rest ? seat : wayAt(spot.s), wayAt(spot.s) - swing(spot.s), spot.tilt) - seat, turn = (wayAt(spot.s + .06) - wayAt(spot.s - .06)) / W * 136 * spot.tilt; // Die Figur folgt dem Weg ganz, die Kamera nur ein Stück
    rover.style.transform = `translate3d(${x.toFixed(2)}px,${(blend(-rest, air, spot.tilt) + Math.sin(clock / 260) * 4 * spot.tilt).toFixed(2)}px,0) scale(${blend(1, 1.32, spot.tilt).toFixed(3)}) rotate(${turn.toFixed(2)}deg)`;
  };
  const beat = now => {
    if (over) return; const dt = Math.max(0, Math.min(50, now - then)); then = now; clock += dt; stock();
    if (!shown && rows.get(Math.floor(from) + 3)?.done) { shown = true; film.style.opacity = ""; film.animate({opacity: [0, 1]}, {duration: 300, easing: "ease-out"}); } // Los geht es, sobald die vorderen Zeilen gemalt sind
    if (shown && move) { const m = move; m.t = Math.min(1, m.t + dt / m.ms); spot.s = blend(m.a, m.b, m.ease(m.t)); spot.tilt = m.tilt(m.t); while (m.next <= spot.s && m.next < m.b) pass(m.next++); if (m.t === 1) { move = null; m.done(); } }
    draw(); requestAnimationFrame(beat);
  };
  const go = (b, ms, ease, tilt = () => 1, quiet = false) => Promise.race([cut, new Promise(done => { move = {a: spot.s, b, ms, ease, tilt, t: 0, next: quiet ? Infinity : Math.ceil(spot.s + .01), done}; })]);
  film.width = Math.round(W * dots); film.height = Math.round(H * dots); film.hidden = false; film.style.opacity = 0; box.classList.add("aloft"); $("onward").hidden = true; road.scrollTop = 0; box.addEventListener("pointerdown", flight.skip, {once: true});
  draw(); then = performance.now(); requestAnimationFrame(beat);
  for (const stop of stops) { if (over) break; await go(stop.at, stop.ms, coast); if (!over && stop.act) await Promise.race([stop.act(flight), cut]); if (!over && stop.stay) await Promise.race([pause(stop.stay), cut]); }
  const whole = !over; if (whole) { box.classList.add("landing"); await go(home, land, soft, t => 1 - soft(Math.min(1, t * 1.06)), true); }
  over = true; [...rows.values()].forEach(forget); for (const {t} of stamps.values()) drop(t); for (const p of Object.values(paints)) p.box.remove(); room.sheet.width = room.sheet.height = 1; if (chart.flight !== flight) return false; // Ein neuer Flug hat schon begonnen
  chart.flight = null; settle(); rover.style.transform = ""; box.classList.remove("aloft", "landing"); box.removeEventListener("pointerdown", flight.skip);
  /* Die Karte liegt jetzt genau dort, wo das letzte Bild sie zeigt. Wurde abgebrochen, blendet sie darüber ein. */
  await (whole ? pause(160) : Promise.all(PLANES.map(id => $(id).animate({opacity: [0, 1]}, {duration: 240, easing: "ease-out"}).finished.catch(() => {})))); if (!chart.flight) { film.hidden = true; film.width = film.height = 1; } return whole;
}
