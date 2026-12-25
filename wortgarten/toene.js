"use strict";
/* ---------- Töne ----------
   Alles wird im Gerät erzeugt. „ambient“ lässt laufende Musik weiterspielen und bleibt still, wenn das iPhone stumm geschaltet ist. */
const SOUNDS = "wortregen-toene"; let ear = null, out = null, hiss = null, loud = true; try { loud = localStorage.getItem(SOUNDS) !== "aus"; } catch (e) {}
function listen() {
  if (!loud) return; const Ear = window.AudioContext || window.webkitAudioContext; if (!Ear) return;
  try { if (!ear) { if (navigator.audioSession) navigator.audioSession.type = "ambient"; ear = new Ear(); voices = 0; out = ear.createGain(); out.gain.value = .5; const soft = ear.createDynamicsCompressor(); out.connect(soft); soft.connect(ear.destination); hiss = ear.createBuffer(1, ear.sampleRate, ear.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ear.state !== "running" && !document.hidden) ear.resume().catch(() => {}); } catch (e) { ear = null; }
}
for (const type of ["pointerdown", "pointerup", "keydown"]) addEventListener(type, listen, true);
document.addEventListener("visibilitychange", () => { if (ear) (document.hidden ? ear.suspend() : ear.resume()).catch(() => {}); });
let voices = 0; const CHOIR = 44; // So viele Stimmen klingen höchstens gleichzeitig, mehr wäre nur Lärm und kostet Rechenzeit
const hears = () => loud && ear?.state === "running" && voices < CHOIR, sings = e => { voices++; e.onended = () => voices--; };
function tone(freq, {at = 0, long = .22, volume = .22, type = "sine", to = freq} = {}) {
  if (!hears()) return; const t = ear.currentTime + at, o = ear.createOscillator(), g = ear.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + long); o.connect(g); g.connect(out); sings(o); o.start(t); o.stop(t + long + .02);
}
function rush(from, to, {at = 0, long = .3, volume = .25, type = "bandpass"} = {}) {
  if (!hears()) return; const t = ear.currentTime + at, n = ear.createBufferSource(), f = ear.createBiquadFilter(), g = ear.createGain(); n.buffer = hiss; f.type = type; f.Q.value = 1; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.0008, t + long); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random() * .5); sings(n); n.stop(t + long + .02);
}
/* Fünftonleiter: Jeder weitere Buchstabe klingt eine Stufe höher, falsche Töne gibt es so nicht. */
const note = n => 330 * 2 ** ((Math.floor(n / 5) * 12 + [0, 2, 4, 7, 9][(n % 5 + 5) % 5]) / 12);
const chime = (n, at = 0, volume = .16) => { tone(note(n), {at, long: .34, volume}); tone(note(n) * 2, {at, long: .16, volume: volume * .35}); };
const sound = {
  seek: () => [0, 4, 7, 9, 12].forEach((n, i) => tone(note(n + 3), {at: i * .07, long: .16, volume: .1, type: "triangle"})),
  pick: n => { tone(note(n) * .97, {to: note(n), long: .2, volume: .2, type: "triangle"}); tone(note(n) * 2, {long: .1, volume: .06}); }, back: n => tone(note(n), {to: note(n) * .8, long: .12, volume: .1, type: "triangle"}), ready: () => { tone(note(14), {long: .3, volume: .07}); tone(note(16), {at: .05, long: .35, volume: .07}); },
  no: () => tone(190, {to: 130, long: .16, volume: .13, type: "triangle"}), pop: (n, at = 0) => { tone(note(n), {at, long: .16, volume: .15}); rush(1800, 700, {at, long: .06, volume: .07}); }, praise: n => { for (let i = 0; i < n; i++) chime(5 + i * 2 % 13, i * .07, .15); },
  bomb: () => { tone(150, {to: 38, long: .5, volume: .5}); rush(1200, 90, {long: .45, volume: .4, type: "lowpass"}); }, rocket: () => rush(500, 3600, {long: .5, volume: .2}), storm: () => { rush(3000, 120, {long: .8, volume: .35, type: "lowpass"}); tone(90, {to: 40, long: .7, volume: .35}); },
  ice: gone => { rush(gone ? 5200 : 3600, 2400, {long: gone ? .22 : .1, volume: .16, type: "highpass"}); tone(gone ? 2100 : 1500, {to: gone ? 2800 : 1300, long: .14, volume: .06}); }, thaw: () => { rush(5200, 2600, {long: .12, volume: .12}); tone(note(17), {to: note(14), long: .14, volume: .06}); }, freeze: () => { rush(2400, 6000, {long: .22, volume: .09}); tone(note(14), {to: note(18), long: .22, volume: .05}); }, soak: () => { tone(note(9), {to: note(13), long: .1, volume: .12}); rush(900, 2200, {at: .03, long: .12, volume: .07}); },
  root: gone => { rush(gone ? 700 : 1100, 260, {long: gone ? .26 : .12, volume: .3, type: "lowpass"}); tone(gone ? 150 : 210, {to: 80, long: .16, volume: .22, type: "triangle"}); }, gnome: gone => { sound.ice(gone); [0, 2].forEach((n, i) => tone(note(11 - n), {at: .05 + i * .08, to: note(9 - n), long: .09, volume: .1, type: "triangle"})); }, hop: () => { tone(note(5), {to: note(10), long: .16, volume: .12, type: "triangle"}); tone(note(4), {at: .36, long: .1, volume: .12, type: "triangle"}); },
  bud: gone => { if (gone) [0, 2, 4, 7].forEach((n, i) => chime(8 + n, i * .06, .12)); else { tone(note(7), {to: note(11), long: .2, volume: .13, type: "triangle"}); chime(12, .1, .07); } }, buzz: () => [0, .08, .16].forEach((at, i) => tone(205 + i * 22, {at, to: 240 + i * 22, long: .1, volume: .035, type: "sawtooth"})),
  munch: () => [0, .09, .18].forEach(at => rush(1500, 700, {at, long: .05, volume: .16})), flit: () => [9, 11, 12, 14].forEach((n, i) => chime(n, i * .06, .09)), weed: () => rush(700, 1900, {long: .16, volume: .16}), drop: n => tone(note(10 + n), {to: note(12 + n), long: .14, volume: .17}),
  coin: () => { tone(1865, {long: .08, volume: .09}); tone(2490, {at: .06, long: .3, volume: .1}); }, buy: () => { sound.coin(); [7, 9, 12].forEach((n, i) => chime(n, .1 + i * .07, .13)); }, arm: () => tone(note(6), {to: note(9), long: .1, volume: .12, type: "triangle"}),
  put: () => { rush(3200, 500, {long: .16, volume: .1}); tone(210, {at: .16, to: 70, long: .2, volume: .34}); chime(8, .2, .12); chime(11, .27, .12); }, last: () => { rush(180, 3200, {long: .7, volume: .16}); tone(110, {to: 440, long: .7, volume: .12, type: "triangle"}); }, count: last => tone(last ? 880 : 440, {long: last ? .5 : .14, volume: .16, type: "triangle"}),
  win: () => [0, 2, 4, 5, 7, 9, 10].forEach((n, i) => chime(5 + n, i * .1, .19)), lose: () => [4, 3, 1, 0].forEach((n, i) => tone(note(n), {at: i * .18, long: .4, volume: .14, type: "triangle"}))
};
