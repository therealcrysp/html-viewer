"use strict";
/* ---------- Geräusche ----------
   Sprachnachrichten, die ganz im Gerät entstehen: Karten mit Geräuschen und das Gebrabbel hinter manchen Fragen. Jede wird beim ersten Mal ausgerechnet und dann behalten.
   d ist die fertige Welle, at und long sind Sekunden. t läuft in jedem Klang von 0 bis 1, so beschreiben kleine Funktionen, wie sich Höhe, Vokal und Lautstärke verändern.
   sing: eine Stimme. Ein Puls wie von Stimmbändern läuft durch drei Filter, die wie ein Mund auf einen Vokal eingestellt sind. hiss: Rauschen, note: ein Ton. */
const Noises = (() => {
  const RATE = 22050, made = new Map(), {sin, PI, min, max, exp, cos, sqrt, floor, abs} = Math, wild = () => Math.random() * 2 - 1, arc = t => sin(PI * t), soft = t => min(1, t * 14, (1 - t) * 6), blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const A = [760, 1250, 2550], AE = [640, 1750, 2600], E = [450, 1950, 2650], I = [300, 2300, 3050], O = [460, 820, 2450], U = [330, 760, 2350], OE = [430, 1000, 2300], M = [260, 950, 2300];
  /* Lässt nur Töne um freq herum durch, width ist die Breite */
  const ring = width => { const r = exp(-PI * width / RATE); let a = 0, b = 0; return (x, freq) => { const w = 2 * PI * freq / RATE, y = (1 - r) * sqrt(1 + r * r - 2 * r * cos(2 * w)) * x + 2 * r * cos(w) * a - r * r * b; b = a; a = y; return y; }; };
  function each(d, at, long, make) { const from = floor(at * RATE), n = floor(long * RATE); for (let i = 0; i < n && from + i < d.length; i++) d[from + i] += make(i / n); }
  function sing(d, at, long, {pitch, vowel = () => A, rough = 0, breath = .05, volume = 1, wide = 1, shape = soft}) {
    const mouth = [90, 120, 170].map(w => ring(w * wide)); let phase = 0, jitter = 1;
    each(d, at, long, t => { phase += pitch(t) * jitter / RATE; if (phase >= 1) { phase %= 1; jitter = max(.3, 1 + rough * wild()); } const x = (phase < .5 ? sin(2 * PI * phase) ** 2 : 0) - .25 + breath * wild(), v = vowel(t); return 3 * volume * shape(t) * (mouth[0](x, v[0]) + .7 * mouth[1](x, v[1]) + .4 * mouth[2](x, v[2])); });
  }
  function hiss(d, at, long, {freq, width = 400, volume = 1, shape = arc}) { const f = ring(width); each(d, at, long, t => 2.4 * volume * shape(t) * f(wild(), freq(t))); }
  function note(d, at, long, {freq, kind = "sine", volume = .4, shape = soft}) { let p = 0; each(d, at, long, t => { p = (p + freq(t) / RATE) % 1; return volume * shape(t) * (kind === "sine" ? sin(2 * PI * p) : kind === "saw" ? 2 * p - 1 : p < .5 ? 1 : -1); }); }
  const fade = t => exp(-6 * t) * min(1, t * 60);

  /* Länge in Sekunden und wie es klingt. Die Namen sind dieselben wie bei sounds in karten/de.js. */
  const LIST = {
    snore: [2.9, d => { for (const at of [0, 1.500]) { const flutter = t => arc(t) ** .6 * (.25 + .75 * abs(sin(PI * 23 * t))); sing(d, at, .95, {pitch: t => 44 + 20 * t, vowel: t => blend(O, A, t * .6), rough: .3, breath: .9, wide: 2, shape: flutter}); hiss(d, at, .95, {freq: t => 420 + 500 * t, width: 300, volume: .6, shape: flutter}); hiss(d, at + 1, .38, {freq: t => 1700 - 700 * t, width: 260, volume: .22}); } }],
    burp: [1.500, d => sing(d, .02, 1.400, {pitch: t => 98 - 34 * t + 7 * sin(38 * t), vowel: t => blend(OE, A, arc(min(1, t * 1.200))), rough: .42, breath: .35, wide: 1.600, volume: 1.300, shape: t => min(1, t * 20, (1 - t) * 3)})],
    fart: [1.700, d => { sing(d, .02, 1.350, {pitch: t => 104 - 44 * t + 20 * sin(17 * t) + 8 * sin(61 * t), vowel: () => [310, 680, 1350], rough: .32, breath: .25, wide: 3.500, volume: 1.500, shape: t => min(1, t * 25, (1 - t) * 4) * (sin(47 * t + 3 * sin(9 * t)) > -.72 ? 1 : .2)}); sing(d, 1.340, .22, {pitch: t => 190 + 260 * t, vowel: () => [420, 900, 1500], rough: .1, wide: 3, volume: .6, shape: arc}); }],
    evil: [2.7, d => { sing(d, 0, .3, {pitch: t => 105 + 20 * t, vowel: t => blend(M, U, t), volume: .9}); [.36, .66, .95, 1.230].forEach((at, i) => { hiss(d, at, .07, {freq: () => 1400, width: 900, volume: .35}); sing(d, at + .05, .2, {pitch: t => 168 - i * 12 - 30 * t, rough: .05, breath: .12}); }); hiss(d, 1.520, .08, {freq: () => 1400, width: 900, volume: .4}); sing(d, 1.580, 1.050, {pitch: t => 142 - 62 * t + 5 * sin(40 * t), vowel: t => blend(A, O, t * t), rough: .09, breath: .12, volume: 1.200}); }],
    goat: [2.200, d => { for (const [at, long, high] of [[0, .8, 1], [1, 1.150, .92]]) { const shake = t => sin(2 * PI * 9 * t * long); sing(d, at, long, {pitch: t => high * (430 - 70 * t) * (1 + .09 * shake(t)), vowel: t => blend(M, AE, min(1, t * 7)), rough: .05, wide: 1.300, volume: 1.200, shape: t => soft(t) * (.62 + .38 * shake(t))}); } }],
    fax: [2.600, d => { note(d, 0, .42, {freq: () => 1100}); note(d, .5, .42, {freq: () => 2100, volume: .35}); let tone = 1650, left = 0; note(d, 1, 1.500, {freq: () => { if (--left < 0) { tone = [980, 1180, 1650, 1850, 2400][floor(Math.random() * 5)]; left = 90 + Math.random() * 160; } return tone; }, kind: "square", volume: .2}); hiss(d, 1, 1.500, {freq: () => 2300, width: 1400, volume: .4, shape: soft}); }],
    crickets: [2.700, d => { for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) for (const [f, v] of [[4250, .32], [4700, .14]]) note(d, i * .45 + k * .055, .04, {freq: () => f, volume: v, shape: arc}); }],
    trombone: [2.900, d => { [[0, .42, 311], [.48, .42, 294], [.96, .42, 277], [1.440, 1.350, 262]].forEach(([at, long, f], i) => { const horn = ring(420), low = ring(260); let p = 0; each(d, at, long, t => { p = (p + f * (1 + (i === 3 ? .022 * sin(2 * PI * 5.500 * t * long) - .05 * t : -.02 * t)) / RATE) % 1; const x = 2 * p - 1, w = i === 3 ? .5 + .5 * sin(2 * PI * 2.800 * t * long - 1.500) : arc(t); return 1.150 * soft(t) * (horn(x, 480 + 900 * w) + .8 * low(x, 330)); }); }); }],
    bell: [2.100, d => { for (const [at, n] of [[0, 12], [.68, 12], [1.360, 15]]) for (let i = 0; i < n; i++) for (const [f, v] of [[1380, .2], [2260, .16], [3490, .1]]) note(d, at + i * .038, .2, {freq: () => f, volume: v, shape: fade}); }],
    baby: [2.700, d => { for (const [at, long] of [[0, 1.050], [1.300, 1.300]]) { hiss(d, max(0, at - .16), .16, {freq: t => 1400 + 900 * t, width: 700, volume: .18}); sing(d, at, long, {pitch: t => 390 + 230 * arc(min(1, t * 1.100)) + 16 * sin(2 * PI * 6.500 * t * long), vowel: t => blend(AE, A, arc(t)), rough: .05, wide: 1.600, volume: 1.300, shape: t => min(1, t * 9, (1 - t) * 4)}); } }],
    hen: [2.300, d => { [0, .27, .52, .74].forEach((at, i) => sing(d, at, .12, {pitch: t => 430 + 260 * arc(t) + i * 14, vowel: () => AE, rough: .12, wide: 1.500, shape: arc})); sing(d, 1.050, .75, {pitch: t => t < .25 ? 480 + 1500 * t : 855 - 420 * (t - .25), vowel: t => blend(AE, A, t), rough: .08, wide: 1.500, volume: 1.300}); sing(d, 1.920, .13, {pitch: t => 430 + 200 * arc(t), vowel: () => AE, rough: .12, wide: 1.500, shape: arc}); }],
    sneeze: [2, d => { for (const [at, long, up] of [[0, .3, 0], [.45, .5, 300]]) { hiss(d, at, long, {freq: t => 900 + up + 1100 * t, width: 700, volume: .5, shape: t => t ** 1.500 * min(1, (1 - t) * 12)}); sing(d, at, long, {pitch: t => 190 + up * .3 + 90 * t, breath: .5, volume: .35, shape: t => t * min(1, (1 - t) * 10)}); } hiss(d, 1.120, .2, {freq: t => 4300 - 900 * t, width: 2600, volume: 2.300, shape: t => min(1, t * 20, (1 - t) * 3)}); sing(d, 1.240, .42, {pitch: t => 360 - 190 * t, vowel: t => blend(I, E, t), breath: .2, volume: 1.300, shape: t => min(1, t * 20, (1 - t) * 2.500)}); hiss(d, 1.250, .6, {freq: t => 2600 - 1300 * t, width: 1800, volume: .5, shape: t => (1 - t) ** 2}); }],
    horn: [2.500, d => { const honk = (at, long, ...f) => f.forEach(f => { note(d, at, long, {freq: () => f, kind: "square", volume: .13, shape: t => min(1, t * long * 90, (1 - t) * long * 60)}); note(d, at, long, {freq: () => f * 1.006, kind: "saw", volume: .12, shape: t => min(1, t * long * 90, (1 - t) * long * 60)}); }); honk(0, .16, 415, 523); honk(.24, .16, 415, 523); honk(.48, .75, 415, 523); honk(.95, .5, 330, 392); honk(1.550, .85, 330, 392); honk(1.750, .2, 466, 587); honk(2.020, .4, 466, 587); }],
    kettle: [3, d => { hiss(d, 0, 2.900, {freq: t => 500 + 1600 * t, width: 900, volume: .5, shape: t => min(1, t * 1.600, (1 - t) * 7)}); for (const [k, v] of [[1, .34], [1.500, .1]]) note(d, .7, 2.200, {freq: t => k * (1450 + 1050 * min(1, t * 1.500) + 26 * sin(2 * PI * 11 * t * 2.200)), volume: v, shape: t => min(1, t * 1.700) ** 2 * min(1, (1 - t) * 9)}); }],
    chew: [2.700, d => { for (let i = 0; i < 7; i++) { const at = i * .37 + Math.random() * .05; hiss(d, at, .05, {freq: t => 700 + 2100 * t, width: 420, volume: 1.500}); hiss(d, at + .1, .085, {freq: t => 1900 - 1100 * t, width: 380, volume: 1.300}); hiss(d, at + .13, .1, {freq: () => 3300, width: 1500, volume: .22}); } sing(d, .5, .5, {pitch: t => 128 + 34 * arc(t), vowel: () => M, volume: .6, shape: arc}); sing(d, 1.700, .7, {pitch: t => 150 - 40 * t, vowel: () => M, volume: .6, shape: arc}); }],
    drill: [2.800, d => { for (const [at, long] of [[0, .85], [1.050, 1.650]]) { const spin = t => min(1, t * long * 5) * min(1, .35 + (1 - t) * long * 3), body = t => min(1, t * long * 14, (1 - t) * long * 10); note(d, at, long, {freq: t => 150 * spin(t) + 5 * sin(60 * t), kind: "saw", volume: .3, shape: body}); note(d, at, long, {freq: t => 604 * spin(t), kind: "square", volume: .09, shape: body}); hiss(d, at, long, {freq: t => 2100 + 700 * spin(t), width: 1700, volume: .75, shape: t => body(t) * (.45 + .55 * (sin(2 * PI * 34 * t * long) > 0))}); } }]
  };
  /* Unverständliches Gebrabbel. Dieselbe Startzahl klingt immer gleich: tief oder hoch, hastig oder gemütlich. */
  function babble(seed) {
    const r = mill(seed), base = 105 + 150 * r(), quick = .8 + .5 * r(), n = 9 + floor(r() * 5), d = new Float32Array(floor(RATE * 3.400)), all = [A, E, I, O, U, AE, OE]; let at = .05;
    for (let i = 0; i < n; i++) { const long = (.12 + .13 * r()) * quick, last = i === n - 1, from = all[floor(r() * 7)], to = all[floor(r() * 7)], lift = 1 + .28 * sin(i * 1.150 + r() * 2); if (r() < .45) { hiss(d, at, .06, {freq: () => 2600 + 1800 * r(), width: 1500, volume: .5}); at += .05; } sing(d, at, long * (last ? 1.700 : 1), {pitch: t => base * lift * (last ? 1 + .35 * t : 1 - .08 * t), vowel: t => blend(from, to, t), rough: .02, breath: .06}); at += long * .9 + (r() < .2 ? .14 : .015); }
    return d.slice(0, min(d.length, floor((at + .35) * RATE)));
  }
  /* Die fertige Welle, so laut wie alle anderen und mit weichem Anfang und Ende. key: Name aus LIST oder eine Startzahl für Gebrabbel */
  function waveOf(key) {
    if (made.has(key)) return made.get(key); let d; if (typeof key === "number") d = babble(key); else { d = new Float32Array(floor(RATE * LIST[key][0])); LIST[key][1](d); }
    let top = 0; for (const v of d) top = max(top, abs(v)); const n = d.length, k = .86 / (top || 1); for (let i = 0; i < n; i++) d[i] *= k * min(1, i / 60, (n - i) / 400); made.set(key, d); return d;
  }
  let playing = null;
  const hush = () => { try { playing?.stop(); } catch (e) {} playing = null; };
  /* Spielt ab und ergibt die Länge in Sekunden, auch wenn der Ton aus ist. */
  function play(key) {
    const d = waveOf(key); hush(); if (hears()) { const b = ear.createBuffer(1, d.length, RATE), s = ear.createBufferSource(), g = ear.createGain(); b.copyToChannel(d, 0); s.buffer = b; g.gain.value = .85; s.connect(g); g.connect(out); sings(s); s.start(); playing = s; }
    return d.length / RATE;
  }
  const lengthOf = key => typeof key === "number" ? waveOf(key).length / RATE : LIST[key][0];
  return {play, hush, waveOf, lengthOf, RATE, KEYS: Object.keys(LIST)};
})();
