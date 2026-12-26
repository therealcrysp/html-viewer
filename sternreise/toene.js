"use strict";
/* ---------- Töne ----------
   Alles wird im Gerät erzeugt. „ambient“ lässt laufende Musik weiterspielen und bleibt still, wenn das iPhone stumm geschaltet ist. */
const SOUNDS = "steinrennen-toene"; let ear = null, out = null, hiss = null, loud = true; try { loud = localStorage.getItem(SOUNDS) !== "aus"; } catch (e) {}
function listen() {
  if (!loud) return; const Ear = window.AudioContext || window.webkitAudioContext; if (!Ear) return;
  try { if (!ear) { if (navigator.audioSession) navigator.audioSession.type = "ambient"; ear = new Ear(); voices = 0; out = ear.createGain(); out.gain.value = .45; const soft = ear.createDynamicsCompressor(); out.connect(soft); soft.connect(ear.destination); hiss = ear.createBuffer(1, ear.sampleRate, ear.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ear.state !== "running" && !document.hidden) ear.resume().catch(() => {}); } catch (e) { ear = null; }
}
for (const type of ["pointerdown", "pointerup", "keydown"]) addEventListener(type, listen, true);
document.addEventListener("visibilitychange", () => { if (ear) (document.hidden ? ear.suspend() : ear.resume()).catch(() => {}); });
let voices = 0; const CHOIR = 44; // So viele Stimmen klingen höchstens gleichzeitig, mehr wäre nur Lärm und kostet Rechenzeit
const hears = () => loud && ear?.state === "running" && voices < CHOIR, sings = e => { voices++; e.onended = () => voices--; };
function tone(freq, {at = 0, long = .22, volume = .2, type = "sine", to = freq} = {}) {
  if (!hears()) return; const t = ear.currentTime + at, o = ear.createOscillator(), g = ear.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + long); o.connect(g); g.connect(out); sings(o); o.start(t); o.stop(t + long + .02);
}
function rush(from, to, {at = 0, long = .3, volume = .25, type = "bandpass"} = {}) {
  if (!hears()) return; const t = ear.currentTime + at, n = ear.createBufferSource(), f = ear.createBiquadFilter(), g = ear.createGain(); n.buffer = hiss; f.type = type; f.Q.value = 1; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.0008, t + long); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random() * .5); sings(n); n.stop(t + long + .02);
}
/* Fünftonleiter in Moll: Jede Runde der Kette klingt eine Stufe höher, falsche Töne gibt es so nicht. */
const note = n => 220 * 2 ** ((Math.floor(n / 5) * 12 + [0, 3, 5, 7, 10][(n % 5 + 5) % 5]) / 12), chime = (n, at = 0, volume = .15) => { tone(note(n), {at, long: .36, volume, type: "triangle"}); tone(note(n) * 2, {at, long: .2, volume: volume * .4}); };
const sound = {
  pick: () => tone(note(8), {to: note(9), long: .09, volume: .1}), swap: () => { rush(700, 2200, {long: .12, volume: .09}); tone(note(5), {to: note(7), long: .12, volume: .08}); }, no: () => { tone(170, {to: 120, long: .1, volume: .13, type: "triangle"}); tone(150, {at: .11, to: 105, long: .13, volume: .13, type: "triangle"}); },
  pop: (n, size) => { for (let i = 0; i < Math.min(5, size); i++) tone(note(2 + n * 2 + i), {at: i * .032, long: .2, volume: .13}); rush(2400, 900, {at: .05, long: .08, volume: .08}); }, land: () => tone(120, {to: 78, long: .07, volume: .1}),
  made: () => [5, 7, 9, 12].forEach((n, i) => chime(n, .14 + i * .05, .11)), long: n => { for (let i = 0; i < Math.min(9, n); i++) tone(note(10 + i), {at: i * .05, long: .12, volume: .07}); },
  bomb: big => { tone(big ? 120 : 150, {to: 34, long: big ? .8 : .5, volume: .5}); rush(1300, 80, {long: big ? .8 : .45, volume: .4, type: "lowpass"}); }, rocket: () => { rush(450, 4200, {long: .5, volume: .2}); tone(180, {to: 620, long: .4, volume: .07, type: "triangle"}); },
  laser: () => { tone(1900, {to: 210, long: .32, volume: .07, type: "sawtooth"}); tone(1500, {to: 160, long: .38, volume: .13}); }, nova: () => { [5, 8, 10, 13].forEach(n => tone(note(n), {long: .7, volume: .09, type: "triangle"})); tone(110, {to: 40, long: .7, volume: .4}); rush(600, 5000, {long: .6, volume: .16}); },
  comet: () => { tone(note(5), {to: note(14), long: .42, volume: .12}); rush(1500, 5200, {long: .4, volume: .06}); }, pulsar: () => { [0, .15].forEach((at, i) => tone(110 + 28 * i, {at, to: 78 + 20 * i, long: .36, volume: .32})); [10, 12, 14].forEach((n, i) => tone(note(n), {at: .13 + i * .09, long: .6, volume: .055, type: "triangle"})); },
  block: gone => { rush(gone ? 900 : 1500, gone ? 140 : 500, {long: gone ? .24 : .09, volume: .24, type: "lowpass"}); tone(gone ? 130 : 210, {to: gone ? 60 : 160, long: .12, volume: .17, type: "triangle"}); }, slime: () => { tone(320, {to: 95, long: .17, volume: .16}); tone(190, {at: .07, to: 420, long: .09, volume: .07}); },
  thaw: () => { rush(5200, 2600, {long: .12, volume: .12}); tone(note(17), {to: note(14), long: .14, volume: .06}); }, freeze: () => { rush(2400, 6000, {long: .22, volume: .09}); tone(note(14), {to: note(18), long: .22, volume: .05}); }, imp: () => { tone(note(10), {to: note(13), long: .08, volume: .1, type: "triangle"}); tone(note(12), {at: .09, to: note(9), long: .12, volume: .1, type: "triangle"}); },
  shield: () => { rush(4200, 180, {long: .5, volume: .2}); tone(620, {to: 70, long: .5, volume: .13, type: "sawtooth"}); }, magma: () => { rush(500, 120, {long: .38, volume: .3, type: "lowpass"}); tone(95, {to: 48, long: .34, volume: .26}); }, warp: () => tone(note(4), {to: note(12), long: .2, volume: .07}), dust: n => { for (let i = 0; i < Math.min(5, n); i++) chime(12 + i, i * .045, .06); },
  pod: () => [7, 10, 12, 15].forEach((n, i) => chime(n, i * .08, .14)), fuel: () => tone(note(9), {to: note(12), long: .16, volume: .14}), goal: () => [10, 12, 14].forEach((n, i) => chime(n, i * .06, .13)), coin: () => { tone(1865, {long: .08, volume: .09}); tone(2490, {at: .06, long: .3, volume: .1}); },
  buy: () => { sound.coin(); [7, 10, 12].forEach((n, i) => chime(n, .1 + i * .07, .13)); }, arm: () => tone(note(7), {to: note(10), long: .1, volume: .11, type: "triangle"}), gift: n => { rush(2600, 700, {long: .1, volume: .07}); chime(6 + n % 10, .02, .11); }, put: () => { rush(3200, 500, {long: .16, volume: .1}); tone(210, {at: .16, to: 70, long: .2, volume: .34}); chime(9, .2, .12); chime(12, .27, .12); },
  cheer: n => { for (let i = 0; i < 4; i++) chime(5 + n + i * 2, i * .06, .12); }, last: () => { rush(180, 3200, {long: .7, volume: .16}); tone(110, {to: 440, long: .7, volume: .12, type: "triangle"}); }, win: () => [0, 3, 5, 8, 10, 13, 15].forEach((n, i) => chime(5 + n, i * .1, .17)), lose: () => [7, 5, 3, 0].forEach((n, i) => tone(note(n), {at: i * .19, long: .42, volume: .15, type: "triangle"})),
  count: last => tone(last ? 880 : 440, {long: last ? .5 : .14, volume: .16, type: "triangle"}), pass: n => chime(5 + n % 10, 0, .11), fly: () => { rush(300, 2600, {long: 1.1, volume: .16}); tone(note(3), {to: note(11), long: 1.05, volume: .08, type: "triangle"}); }
};
let clinked = 0; const clink = () => { const now = performance.now(); if (now - clinked > 60) { clinked = now; sound.coin(); } };
